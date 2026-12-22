-- 22/12/2026 — o trabalho do Flexi passa a contar tempo de máquina e a informar o material que a OS baixa.
--
-- MATERIAL: o Flexi NÃO tem baixa própria. A OS baixa estoque uma vez só, por baixar_estoque_os; aqui só se devolve a
-- metragem medida, para a janela "Baixar estoque" abrir com ela. Uma porta só: não há como baixar duas vezes.
-- TEMPO: vira um apontamento já encerrado, com a duração ESTIMADA (área ÷ velocidade da máquina). Não entra se a OS
-- já tem apontamento de gente nessa máquina, nem duas vezes pelo mesmo trabalho.
-- PASSADO: só vale trabalho impresso E importado depois desta migração. O que já estava importado não gera nada, e
-- reimportar um print antigo também não.
--
-- Desfazer: DROP TRIGGER tg_rip_vinculo_desfaz_tempo ON public.rip_job_vinculos; DROP das cinco funções abaixo;
--           ALTER TABLE public.apontamentos_producao DROP COLUMN rip_job_id, DROP COLUMN rip_custo_id;
--           DROP TABLE public.rip_efeitos.

CREATE TABLE IF NOT EXISTS public.rip_efeitos (
  unica boolean PRIMARY KEY DEFAULT true CHECK (unica),
  desde timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.rip_efeitos DEFAULT VALUES ON CONFLICT DO NOTHING;
ALTER TABLE public.rip_efeitos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rip_efeitos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.rip_efeitos TO service_role;

ALTER TABLE public.apontamentos_producao
  ADD COLUMN IF NOT EXISTS rip_job_id uuid REFERENCES public.rip_jobs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS rip_custo_id uuid REFERENCES public.custos_operacionais_os(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS apontamentos_um_por_trabalho_do_flexi
  ON public.apontamentos_producao (rip_job_id) WHERE rip_job_id IS NOT NULL;

-- O trabalho vale para material e tempo? `motivo` vazio = vale.
CREATE OR REPLACE FUNCTION public._rip_situacao(p_job uuid)
 RETURNS TABLE(os_id uuid, orcamento_item_id uuid, motivo text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT coalesce(o.os_id, v.os_id), v.orcamento_item_id,
         CASE
           WHEN v.estado IS DISTINCT FROM 'confirmado' THEN 'sem_orcamento_confirmado'
           WHEN j.impresso_em < e.desde OR j.created_at < e.desde THEN 'anterior'
           -- O pai do aninhamento tem a área da chapa; quem conta são os filhos.
           WHEN EXISTS (SELECT 1 FROM public.rip_jobs f WHERE f.maquina_id = j.maquina_id AND f.pai_chave = j.chave_externa) THEN 'pai_de_aninhamento'
           WHEN NOT (j.status_flexi = 'concluido'
                     OR (j.aninhado AND EXISTS (SELECT 1 FROM public.rip_jobs p WHERE p.maquina_id = j.maquina_id
                                                  AND p.chave_externa = j.pai_chave AND p.status_flexi = 'concluido'))) THEN 'nao_concluido'
           WHEN coalesce(o.os_id, v.os_id) IS NULL THEN 'sem_os'
         END
    FROM public.rip_jobs j
    CROSS JOIN public.rip_efeitos e
    LEFT JOIN public.rip_job_vinculos v ON v.rip_job_id = j.id
    LEFT JOIN public.orcamentos o ON o.id = v.orcamento_id
   WHERE j.id = p_job
$function$;

-- Conta o tempo de um trabalho confirmado. Não dá erro quando não cabe: devolve o motivo, para a tela explicar.
CREATE OR REPLACE FUNCTION public.rip_contar_tempo(p_usuario uuid, p_rip_job_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  j public.rip_jobs%ROWTYPE; mq public.maquinas%ROWTYPE; s record; v_os record;
  v_vel numeric; v_horas numeric; v_ap uuid; v_custo uuid;
BEGIN
  IF p_usuario IS NULL
     OR NOT (public.has_permission(p_usuario, 'producao.finish') OR public.has_permission(p_usuario, 'estoque.exit')) THEN
    RAISE EXCEPTION 'Seu perfil não conta tempo de trabalho do Flexi.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO j FROM public.rip_jobs WHERE id = p_rip_job_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Job não encontrado.' USING ERRCODE = '22023'; END IF;
  SELECT * INTO s FROM public._rip_situacao(p_rip_job_id);
  IF s.motivo IS NOT NULL THEN RETURN jsonb_build_object('contado', false, 'motivo', s.motivo); END IF;

  SELECT o.id, o.numero, o.status INTO v_os FROM public.ordens_servico o WHERE o.id = s.os_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('contado', false, 'motivo', 'sem_os'); END IF;
  IF EXISTS (SELECT 1 FROM public.apontamentos_producao a WHERE a.rip_job_id = j.id) THEN
    RETURN jsonb_build_object('contado', false, 'motivo', 'ja_contado', 'os_numero', v_os.numero);
  END IF;
  IF public.os_esta_encerrada(v_os.status) THEN
    RETURN jsonb_build_object('contado', false, 'motivo', 'os_encerrada', 'os_numero', v_os.numero);
  END IF;
  IF EXISTS (SELECT 1 FROM public.apontamentos_producao a
              WHERE a.os_id = v_os.id AND a.maquina_id = j.maquina_id AND a.rip_job_id IS NULL) THEN
    RETURN jsonb_build_object('contado', false, 'motivo', 'ja_apontado', 'os_numero', v_os.numero);
  END IF;
  SELECT * INTO mq FROM public.maquinas WHERE id = j.maquina_id;
  v_vel := coalesce(nullif(mq.velocidade_calculo_m2_h, 0), nullif(mq.velocidade_m2_h, 0));
  IF v_vel IS NULL THEN RETURN jsonb_build_object('contado', false, 'motivo', 'sem_velocidade'); END IF;
  v_horas := round(j.area_m2 / v_vel, 4);

  -- Mesmo custo de máquina que fechar_apontamento_interno lança: horas × custo/hora.
  IF coalesce(mq.custo_hora, 0) > 0 THEN
    INSERT INTO public.custos_operacionais_os (os_id, categoria, origem, quantidade, valor_unitario, usuario_id, data)
    VALUES (v_os.id, 'maquina', 'apontamento', v_horas, mq.custo_hora, p_usuario, j.impresso_em) RETURNING id INTO v_custo;
  END IF;
  -- operador_id vazio: quem importa o print não é, necessariamente, quem imprimiu.
  INSERT INTO public.apontamentos_producao (os_id, maquina_id, etapa, setor, quantidade, iniciado_em, finalizado_em, observacoes, rip_job_id, rip_custo_id)
  VALUES (v_os.id, j.maquina_id, 'Impressão', mq.setor, j.copias, j.impresso_em - v_horas * interval '1 hour', j.impresso_em,
          'Tempo estimado pelo trabalho do Flexi: ' || replace(round(j.area_m2, 2)::text, '.', ',') || ' m² a '
            || replace(trim_scale(v_vel)::text, '.', ',') || ' m²/h.', j.id, v_custo)
  RETURNING id INTO v_ap;
  INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, tipo, titulo, dados_posteriores, usuario_id)
  VALUES ('apontamentos_producao', v_ap, v_os.id, 'tempo_do_flexi', 'Tempo de máquina contado pelo Flexi',
          jsonb_build_object('rip_job_id', j.id, 'minutos', round(v_horas * 60)), p_usuario);
  RETURN jsonb_build_object('contado', true, 'os_numero', v_os.numero, 'minutos', round(v_horas * 60));
END $function$;

-- Vínculo desfeito ou trocado de orçamento: o tempo estimado sai junto. Reage ao número do orçamento, não às chaves,
-- porque editar o orçamento zera orcamento_item_id sem que ninguém tenha mudado de ideia.
CREATE OR REPLACE FUNCTION public.tg_rip_vinculo_desfaz_tempo()
 RETURNS trigger
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE a public.apontamentos_producao%ROWTYPE; v_os record; v_quem uuid;
BEGIN
  IF OLD.estado <> 'confirmado' THEN RETURN NULL; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.estado = 'confirmado' AND NEW.orcamento_numero IS NOT DISTINCT FROM OLD.orcamento_numero THEN RETURN NULL; END IF;
    v_quem := NEW.decidido_por;
  END IF;
  SELECT * INTO a FROM public.apontamentos_producao WHERE rip_job_id = OLD.rip_job_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT o.numero, o.status INTO v_os FROM public.ordens_servico o WHERE o.id = a.os_id;
  IF public.os_esta_encerrada(v_os.status) THEN
    RAISE EXCEPTION 'A OS nº % já foi encerrada com o tempo deste trabalho: o orçamento dele não muda mais.', v_os.numero;
  END IF;
  DELETE FROM public.apontamentos_producao WHERE id = a.id;
  DELETE FROM public.custos_operacionais_os WHERE id = a.rip_custo_id;
  -- A reserva da agenda que este tempo encerrou volta a valer, se o horário dela não foi dado a outra OS.
  BEGIN
    UPDATE public.maquinas_agenda g SET status = 'agendado', inicio_real = NULL, fim_real = NULL, minutos_reais = NULL
     WHERE g.id = a.agenda_id AND g.status = 'concluido'
       AND NOT EXISTS (SELECT 1 FROM public.apontamentos_producao x WHERE x.agenda_id = g.id);
  EXCEPTION WHEN exclusion_violation THEN NULL;
  END;
  IF a.os_id IS NOT NULL THEN
    INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, tipo, titulo, dados_anteriores, usuario_id)
    VALUES ('apontamentos_producao', a.id, a.os_id, 'tempo_do_flexi_desfeito', 'Tempo de máquina do Flexi desfeito', to_jsonb(a), v_quem);
  END IF;
  RETURN NULL;
END $function$;
DROP TRIGGER IF EXISTS tg_rip_vinculo_desfaz_tempo ON public.rip_job_vinculos;
CREATE TRIGGER tg_rip_vinculo_desfaz_tempo AFTER UPDATE OR DELETE ON public.rip_job_vinculos
  FOR EACH ROW EXECUTE FUNCTION public.tg_rip_vinculo_desfaz_tempo();

-- A metragem que o Flexi mediu para cada material de bobina da OS. `completo`: saiu pelo menos a quantidade pedida.
CREATE OR REPLACE FUNCTION public.flexi_medido_da_os(p_os_id uuid)
 RETURNS TABLE(material_id uuid, medido numeric, previsto_dos_itens numeric, trabalhos integer, completo boolean)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public.require_permission('estoque.exit');
  RETURN QUERY
  WITH por_item AS (
    SELECT i.id AS item_id, i.quantidade AS pedida, sum(j.area_m2) AS area, sum(j.copias) AS copias, count(*)::int AS n
      FROM public.itens_os i
      JOIN public.rip_job_vinculos v ON v.orcamento_item_id = i.orcamento_item_id
      JOIN public.rip_jobs j ON j.id = v.rip_job_id
      CROSS JOIN LATERAL public._rip_situacao(j.id) s
     WHERE i.os_id = p_os_id AND s.motivo IS NULL AND s.os_id = p_os_id
     GROUP BY i.id, i.quantidade
  )
  SELECT p.material_id, round(sum(pi.area), 4), round(sum(p.quantidade), 4), sum(pi.n)::int, bool_and(pi.copias >= pi.pedida)
    FROM por_item pi
    JOIN public.os_materiais_previstos p ON p.os_id = p_os_id AND p.os_item_id = pi.item_id
    JOIN public.materiais m ON m.id = p.material_id
   WHERE m.largura_bobina_m IS NOT NULL AND lower(replace(p.unidade, '²', '2')) = 'm2'
   GROUP BY p.material_id;
END $function$;

-- O que a tela do Flexi mostra ao lado de cada trabalho confirmado. Sem preço, custo ou cliente.
CREATE OR REPLACE FUNCTION public.flexi_situacao_dos_jobs(p_ids uuid[])
 RETURNS TABLE(rip_job_id uuid, os_id uuid, os_numero integer, os_encerrada boolean, estoque_baixado boolean, minutos integer, motivo text)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT (public.has_permission(v_uid, 'producao.finish') OR public.has_permission(v_uid, 'estoque.exit')) THEN
    RAISE EXCEPTION 'Seu perfil não confere trabalhos do Flexi.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  SELECT v.rip_job_id, o.id, o.numero, public.os_esta_encerrada(o.status), o.estoque_baixado,
         round(extract(epoch FROM (a.finalizado_em - a.iniciado_em)) / 60)::int, s.motivo
    FROM public.rip_job_vinculos v
    CROSS JOIN LATERAL public._rip_situacao(v.rip_job_id) s
    LEFT JOIN public.ordens_servico o ON o.id = s.os_id
    LEFT JOIN public.apontamentos_producao a ON a.rip_job_id = v.rip_job_id
   WHERE v.rip_job_id = ANY (p_ids[1:300]) AND v.estado = 'confirmado';
END $function$;

REVOKE ALL ON FUNCTION public._rip_situacao(uuid), public.rip_contar_tempo(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_rip_vinculo_desfaz_tempo() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._rip_situacao(uuid), public.rip_contar_tempo(uuid, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.flexi_medido_da_os(uuid), public.flexi_situacao_dos_jobs(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.flexi_medido_da_os(uuid), public.flexi_situacao_dos_jobs(uuid[]) TO authenticated, service_role;

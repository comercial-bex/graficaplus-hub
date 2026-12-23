-- Segunda parte das ligações do diagnóstico de 23/12/2026. Nenhum registro antigo muda e nada é posto em fila agora.
--   1. Quem trabalhou na OS (apontamento dele) pode dar baixa no material DELA, enquanto ela está aberta.
--   2. fila_das_maquinas: o trabalho que falta em cada máquina e o primeiro dia livre, para quem define o prazo.
--   3. O lembrete das 9h, que já existe, passa a dizer: OS paga esperando a validação, responsável inativo e extrato parado.

-- ---------------------------------------------------------------- 1. baixa por quem trabalhou na OS
-- A permissão geral de estoque continua como está: o operador não ganha estoque.exit, só esta OS.
CREATE OR REPLACE FUNCTION public.pode_baixar_material_da_os(p_os_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT public.has_permission(auth.uid(), 'estoque.exit')
      OR (public.has_permission(auth.uid(), 'producao.finish')
          AND EXISTS (SELECT 1 FROM public.ordens_servico o WHERE o.id = p_os_id AND NOT public.os_esta_encerrada(o.status))
          AND EXISTS (SELECT 1 FROM public.apontamentos_producao a WHERE a.os_id = p_os_id AND a.operador_id = auth.uid()))
$$;
REVOKE ALL ON FUNCTION public.pode_baixar_material_da_os(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pode_baixar_material_da_os(uuid) TO authenticated, service_role;

-- Só material e quantidade: a tabela da previsão tem custo, e o operador não vê custo.
CREATE OR REPLACE FUNCTION public.material_previsto_para_baixa(p_os_id uuid)
RETURNS TABLE (material_id uuid, os_item_id uuid, quantidade numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT COALESCE(public.pode_baixar_material_da_os(p_os_id), false) THEN
    RAISE EXCEPTION 'A baixa do material é de quem trabalhou nesta OS ou do estoque.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT p.material_id, p.os_item_id, p.quantidade FROM public.os_materiais_previstos p WHERE p.os_id = p_os_id;
END $$;
REVOKE ALL ON FUNCTION public.material_previsto_para_baixa(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.material_previsto_para_baixa(uuid) TO authenticated, service_role;

-- baixar_estoque_os tem 150 linhas e só muda a porta de entrada: a troca é feita sobre o texto vivo e para se ele mudou.
DO $troca$
DECLARE v text; v_novo text;
  c_porta constant text := E'  v_uid := public.require_permission(''estoque.exit'');\n';
  c_trava constant text := E'  if not found then raise exception ''OS não encontrada''; end if;\n';
BEGIN
  v := pg_get_functiondef('public.baixar_estoque_os(uuid,jsonb)'::regprocedure);
  IF position('pode_baixar_material_da_os' IN v) > 0 THEN RETURN; END IF;
  IF length(v) - length(replace(v, c_porta, '')) <> length(c_porta) OR length(v) - length(replace(v, c_trava, '')) <> length(c_trava) THEN
    RAISE EXCEPTION 'baixar_estoque_os mudou: confira antes de trocar a permissão.';
  END IF;
  v_novo := replace(v, c_porta,
    E'  v_uid := auth.uid();\n  if v_uid is null or not public.pode_baixar_material_da_os(p_os_id) then\n    v_uid := public.require_permission(''estoque.exit'');\n  end if;\n');
  -- Quem não tem estoque.reserve não consegue reservar pela tela: a reserva do que chegou depois é feita aqui.
  v_novo := replace(v_novo, c_trava, c_trava ||
    E'  if not public.has_permission(v_uid, ''estoque.exit'') then\n    -- a OS pode ter sido encerrada enquanto esperava a trava\n    if not public.pode_baixar_material_da_os(p_os_id) then raise exception ''Esta OS já foi encerrada. Fale com o gestor.''; end if;\n    if not exists (select 1 from public.movimentacoes_estoque m where m.os_id = p_os_id and m.tipo=''saida'' and m.origem=''baixa_os'') then\n      perform public.reservar_materiais_os_interno(p_os_id, v_uid);\n    end if;\n  end if;\n');
  EXECUTE v_novo;
END $troca$;

-- ---------------------------------------------------------------- 2. fila das máquinas
-- Conta o que AINDA FALTA fazer, também o que ficou para trás na agenda: reserva vencida de OS aberta é trabalho a fazer.
-- Um dia de máquina é horas_produtivas_mensais / 20, a mesma conta da tela Capacidade.
-- Manutenção começada segura a máquina até alguém encerrar, mesmo depois do fim previsto.
DROP FUNCTION IF EXISTS public.fila_das_maquinas();
CREATE FUNCTION public.fila_das_maquinas()
RETURNS TABLE (maquina_id uuid, maquina text, horas_na_fila numeric, os_na_fila integer, livre_em date, em_manutencao boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado à fila das máquinas.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
  WITH fila AS (
    SELECT a.maquina_id AS m, count(DISTINCT a.os_id)::int AS n,
           bool_or(a.manutencao_id IS NOT NULL AND a.status = 'em_producao') AS man,
           sum(GREATEST(COALESCE(NULLIF(a.minutos_previstos, 0),
               EXTRACT(epoch FROM (COALESCE(a.fim_previsto, a.fim) - COALESCE(a.inicio_previsto, a.inicio))) / 60), 0)) / 60.0 AS h
      FROM public.maquinas_agenda a
      LEFT JOIN public.ordens_servico o ON o.id = a.os_id
     WHERE a.status IN ('agendado', 'em_producao')
       -- A OS que já saiu da oficina (retirada, entrega) não ocupa mais a máquina, mesmo com a reserva esquecida.
       AND ((o.id IS NOT NULL AND public.etapa_da_os(o.status) NOT IN ('saida', 'fora_do_fluxo'))
         OR (a.os_id IS NULL AND (a.status = 'em_producao' OR COALESCE(a.fim_previsto, a.fim) > now())))
     GROUP BY a.maquina_id
  )
  SELECT mq.id, mq.nome::text, round(COALESCE(f.h, 0)::numeric, 1), COALESCE(f.n, 0),
         (SELECT d::date FROM generate_series(public.hoje_br()::timestamp, public.hoje_br()::timestamp + interval '400 days', interval '1 day') d
           WHERE extract(isodow FROM d) < 6
           OFFSET LEAST(floor(COALESCE(f.h, 0) / COALESCE(NULLIF(mq.horas_produtivas_mensais, 0) / 20.0, 8)), 250)::int LIMIT 1),
         COALESCE(f.man, false)
    FROM public.maquinas mq LEFT JOIN fila f ON f.m = mq.id
   WHERE mq.ativa
   ORDER BY 3 DESC, 2;
END $$;
REVOKE ALL ON FUNCTION public.fila_das_maquinas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fila_das_maquinas() TO authenticated, service_role;

-- ---------------------------------------------------------------- 3. o que faltava no lembrete das 9h
CREATE OR REPLACE FUNCTION public._lembrete_das_ligacoes(p_para text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_hoje date := public.hoje_br(); v_texto text; v_qtd int; v_total numeric; v_lista text; v_ate date;
BEGIN
  IF p_para = 'financeiro' THEN
    SELECT max(cm.data) INTO v_ate FROM public.caixa_movimentos cm WHERE cm.origem = 'extrato';
    IF v_ate IS NULL OR v_hoje - v_ate <= 7 THEN RETURN NULL; END IF;
    SELECT count(*), COALESCE(sum(p.valor), 0) INTO v_qtd, v_total FROM public.pagamentos p
     WHERE p.status = 'pago' AND p.data_pagamento > v_ate
       AND p.pagamento_estornado_id IS NULL AND NOT EXISTS (SELECT 1 FROM public.pagamentos x WHERE x.pagamento_estornado_id = p.id);
    RETURN format(E'Extrato do banco parado em %s, há %s.%s\nBaixe o extrato no banco e importe em Contas bancárias e extrato.',
      to_char(v_ate, 'DD/MM'), public._dias(v_hoje - v_ate),
      CASE WHEN v_qtd > 0 THEN format(' Depois disso, %s sem conferir com o banco, somando %s.',
        CASE WHEN v_qtd = 1 THEN '1 pagamento' ELSE v_qtd || ' pagamentos' END, public._reais(v_total)) ELSE '' END);
  END IF;

  SELECT count(*), string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8) INTO v_qtd, v_lista
    FROM (SELECT row_number() OVER (ORDER BY o.created_at, o.numero) AS ordem,
                 format('OS #%s · %s · pagou %s · entrou há %s', o.numero, COALESCE(NULLIF(btrim(c.nome), ''), 'sem cliente'), public._reais(pg.v),
                        public._dias(v_hoje - (o.created_at AT TIME ZONE 'America/Belem')::date)) AS linha
            FROM public.ordens_servico o
            LEFT JOIN public.clientes c ON c.id = o.cliente_id
            JOIN LATERAL (SELECT sum(p.valor) AS v FROM public.pagamentos p WHERE p.os_id = o.id AND p.status = 'pago'
                             AND p.pagamento_estornado_id IS NULL AND NOT EXISTS (SELECT 1 FROM public.pagamentos x WHERE x.pagamento_estornado_id = p.id)) pg ON pg.v > 0
           WHERE o.created_at < now() - interval '1 day' AND public.os_espera_validacao_do_gestor(o.id)) l;
  IF v_qtd > 0 THEN
    v_texto := format(E'Clientes que já pagaram e esperam a validação do gestor: %s.\n%s%s\nValide na OS para a produção poder começar. Se já foi entregue, encerre a OS.',
      v_qtd, v_lista, CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END);
  END IF;

  SELECT count(*), string_agg(format('OS #%s · %s', o.numero, split_part(btrim(u.nome), ' ', 1)), E'\n' ORDER BY o.numero) INTO v_qtd, v_lista
    FROM public.ordens_servico o JOIN public.usuarios u ON u.id = o.responsavel_id
   WHERE u.ativo IS FALSE AND NOT public.os_esta_encerrada(o.status);
  IF v_qtd > 0 THEN
    v_texto := concat_ws(E'\n\n', v_texto, format(E'OS abertas com responsável que não está mais na equipe: %s.\n%s\nEscolha outro responsável em cada uma.', v_qtd, v_lista));
  END IF;
  RETURN v_texto;
END $$;
REVOKE ALL ON FUNCTION public._lembrete_das_ligacoes(text) FROM PUBLIC, anon, authenticated;

DO $troca$
DECLARE v text; c_fim constant text := E'  -- Silêncio quando não há nada: nem "tudo certo" todo dia.\n';
BEGIN
  v := pg_get_functiondef('public.lembretes_da_equipe()'::regprocedure);
  IF position('_lembrete_das_ligacoes' IN v) > 0 THEN RETURN; END IF;
  IF length(v) - length(replace(v, c_fim, '')) <> length(c_fim) THEN
    RAISE EXCEPTION 'lembretes_da_equipe mudou: confira antes de acrescentar os avisos.';
  END IF;
  -- Sub-bloco com EXCEPTION próprio, como o 12: se falhar, o resto do lembrete sai igual.
  EXECUTE replace(v, c_fim, $novo$  -- 13. Ligações do diagnóstico de 23/12/2026: paga sem validação, responsável inativo e extrato parado.
  BEGIN
    v_lista := public._lembrete_das_ligacoes('financeiro');
    IF v_lista IS NOT NULL THEN v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), v_lista); v_nfin := v_nfin + 1; END IF;
    v_lista := public._lembrete_das_ligacoes('operacao');
    IF v_lista IS NOT NULL THEN v_op := concat_ws(E'\n\n', v_lista, nullif(v_op, '')); v_nop := v_nop + 1; END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'lembretes_da_equipe: o bloco das ligações falhou: %', SQLERRM;
  END;

$novo$ || c_fim);
END $troca$;

NOTIFY pgrst, 'reload schema';

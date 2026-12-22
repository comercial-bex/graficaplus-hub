-- 22/12/2026 — a trava "material obrigatório em falta" passa a ter quem a preencha (a ficha da OS marca material por
-- material) e a fazer a conta certa. A lista está vazia: nenhuma OS aberta passa a travar com esta migração, e nenhuma
-- lista é preenchida sozinha. Só trava a OS em que alguém marcar.
--
-- A conta antiga comparava o saldo total com o pedido: ignorava o que está reservado para outras OS e, depois da baixa
-- da própria OS, acusaria falta do material que ela mesma acabou de usar. Agora vale só para ENTRAR em produção.
--
-- Desfazer: trocar de volta o trecho do bloco DO, DROP TRIGGER tg_auditar_os_materiais_obrigatorios e
--           DROP FUNCTION public.os_materiais_obrigatorios_em_falta(uuid).

CREATE OR REPLACE FUNCTION public.os_materiais_obrigatorios_em_falta(p_os_id uuid)
 RETURNS TABLE(material_id uuid, material text, unidade text, falta numeric)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT m.id, m.nome, m.unidade, x.precisa - x.livre
    FROM public.os_materiais_obrigatorios omo
    JOIN public.materiais m ON m.id = omo.material_id
    CROSS JOIN LATERAL (SELECT
      -- A previsão de hoje vale mais que a quantidade do dia da marcação; o que já saiu para esta OS não falta.
      coalesce((SELECT sum(p.quantidade) FROM public.os_materiais_previstos p
                 WHERE p.os_id = omo.os_id AND p.material_id = omo.material_id), omo.quantidade)
      - coalesce((SELECT sum(CASE WHEN mv.tipo = 'saida' AND mv.origem = 'baixa_os' THEN mv.quantidade
                                  WHEN mv.tipo = 'entrada' AND mv.origem = 'estorno_os' THEN -mv.quantidade ELSE 0 END)
                    FROM public.movimentacoes_estoque mv
                   WHERE mv.os_id = omo.os_id AND mv.material_id = omo.material_id), 0) AS precisa,
      -- Livre no estoque mais o que já está separado para esta OS.
      coalesce((SELECT sum(greatest(l.quantidade - l.quantidade_reservada, 0)) FROM public.material_lotes l
                 WHERE l.material_id = omo.material_id AND coalesce(l.status, 'disponivel') <> 'descartado'), 0)
      + coalesce((SELECT sum(greatest(r.quantidade - r.quantidade_baixada, 0)) FROM public.estoque_reservas r
                   WHERE r.os_id = omo.os_id AND r.material_id = omo.material_id AND r.status IN ('reservada', 'parcial')), 0) AS livre
    ) x
   WHERE omo.os_id = p_os_id AND x.precisa - x.livre > 0.0001
$function$;
REVOKE ALL ON FUNCTION public.os_materiais_obrigatorios_em_falta(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.os_materiais_obrigatorios_em_falta(uuid) TO service_role;

-- Quem marcou e quem desmarcou fica no histórico.
DROP TRIGGER IF EXISTS tg_auditar_os_materiais_obrigatorios ON public.os_materiais_obrigatorios;
CREATE TRIGGER tg_auditar_os_materiais_obrigatorios AFTER INSERT OR UPDATE OR DELETE ON public.os_materiais_obrigatorios
  FOR EACH ROW EXECUTE FUNCTION public.tg_auditar();

-- Troca sobre o texto vivo: os PRs 539 e 540 mexem em outros trechos desta mesma função.
DO $m$
DECLARE v_def text; v_novo text;
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO STRICT v_def FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'os_bloqueios_para';
  IF position('os_materiais_obrigatorios_em_falta' in v_def) = 0 THEN
    v_novo := replace(v_def,
$a$    SELECT string_agg(m.nome || ' (falta ' || ROUND(omo.quantidade - m.estoque, 2) || ')', ', ') INTO v_faltando
    FROM public.os_materiais_obrigatorios omo JOIN public.materiais m ON m.id = omo.material_id
    WHERE omo.os_id = os_bloqueios_para.os_id AND m.estoque < omo.quantidade;
$a$,
$b$    -- Só para entrar em produção (22/12/2026): quem já produz, acaba ou sai não para por estoque.
    SELECT string_agg(f.material || ' (falta ' || replace(ROUND(f.falta, 2)::text, '.', ',') || ' ' || f.unidade || ')', ', ' ORDER BY f.material) INTO v_faltando
    FROM public.os_materiais_obrigatorios_em_falta(os_bloqueios_para.os_id) f
    WHERE public.etapa_da_os(v_os.status) NOT IN ('producao', 'acabamento', 'saida');
$b$);
    IF v_novo = v_def THEN RAISE EXCEPTION 'trecho não encontrado em os_bloqueios_para'; END IF;
    EXECUTE v_novo;
  END IF;
END $m$;

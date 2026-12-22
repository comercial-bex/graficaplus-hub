-- Desfaz a 20261222150000_os_so_do_conteudo_aprovado: a conversão volta a olhar só o total. Não mexe em nenhum dado.
-- Ensaiado por rodar.sh. Só rode a pedido do dono.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER IF EXISTS zzz_orcamento_os_so_do_conteudo_aprovado ON public.orcamentos;
DROP FUNCTION IF EXISTS public.tg_orcamento_os_so_do_conteudo_aprovado();
DO $m$
DECLARE
  v_def text := pg_get_functiondef('public.converter_orcamento_em_os(uuid, jsonb)'::regprocedure);
  v_de text := $de$  -- (a2) o conteúdo de hoje (total e itens) é o que o cliente aprovou? (22/12/2026)
  PERFORM public._orcamento_exigir_conteudo_aprovado(v_orc);
$de$;
  v_para text := $para$  -- (a2) o valor de hoje é o que o cliente aprovou? (22/10/2026)
  DECLARE v_aprov numeric;
  BEGIN
    SELECT v.valor_total INTO v_aprov FROM public.orcamento_versoes v WHERE v.id = v_orc.versao_aprovada_id;
    IF v_aprov IS NOT NULL AND v_aprov IS DISTINCT FROM v_orc.valor_total THEN
      RAISE EXCEPTION 'O orçamento mudou depois de aprovado: o cliente aprovou R$ % e hoje está R$ %. Volte o valor ou peça nova aprovação (marque como enviado e aprovado de novo) antes de converter.',
        to_char(v_aprov, 'FM999G999G990D00'), to_char(v_orc.valor_total, 'FM999G999G990D00')
        USING ERRCODE = 'P0001';
    END IF;
  END;
$para$;
BEGIN
  IF (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de) <> 1 THEN
    RAISE EXCEPTION 'converter_orcamento_em_os: o bloco (a2) novo não está como esperado; nada foi desfeito';
  END IF;
  EXECUTE replace(v_def, v_de, v_para);
END $m$;
DROP FUNCTION IF EXISTS public._orcamento_exigir_conteudo_aprovado(public.orcamentos);
COMMIT;

-- APLICADA no banco vivo em 23/12/2026.
-- Item que veio da calculadora e teve o custo trocado à mão guarda origem_calculo 'motor' com custo_origem 'manual'.
-- `desconto_avaliar` tratava esse custo digitado como custo completo, e um valor baixo liberava desconto demais.
-- Agora ele segue a regra dos outros custos digitados: só vale quando passa do custo de produção.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $m$
DECLARE d text; n text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname='desconto_avaliar' AND md5(prosrc)='d7b54e59453a5ea318d106e68dbd434f';
  IF d IS NULL THEN RAISE EXCEPTION 'desconto_avaliar mudou no banco.'; END IF;
  n := replace(d, $a$'catalogo_fornecedor', 'motor')
           OR r.custo_origem$a$, $b$'catalogo_fornecedor')
           OR (r.origem_calculo = 'motor' AND r.custo_origem IS DISTINCT FROM 'manual')
           OR r.custo_origem$b$);
  IF n = d THEN RAISE EXCEPTION 'trecho não encontrado em desconto_avaliar.'; END IF;
  EXECUTE n;
END $m$;
COMMIT;

-- =====================================================================================================
-- A OS SÓ NASCE DO CONTEÚDO QUE O CLIENTE APROVOU (22/12/2026)
--
-- APLICADA no banco vivo em 22/12/2026, a pedido do dono, direto pela consulta da Lovable (não está em drizzle/migrations).
-- Conferida depois: corpos com o md5 do ensaio, gatilho ligado, anon sem EXECUTE. Ensaiada em banco LOCAL (Postgres 16):
--   bash docs/ensaio-conversao-conteudo-aprovado/rodar.sh   (relatório: docs/ensaio-conversao-conteudo-aprovado.md)
--
-- O QUE ESTAVA ERRADO
--   converter_orcamento_em_os comparava só o TOTAL de hoje com o da versão aprovada (bloco a2, 22/10/2026). Trocar um
--   item, a quantidade ou a medida sem mudar o total passava, e a OS nascia de um conteúdo que o cliente nunca aprovou.
--   A tela até dizia "o valor é o mesmo, então esta mudança não impede de virar OS". A porta do 3D
--   (converter_orcamento_3d_em_os) e um UPDATE direto de orcamentos.os_id não conferiam nem o total.
--
-- O QUE ESTA MIGRAÇÃO FAZ (nada de versionamento novo: usa orcamento_versoes, orcamento_aprovacoes e a comparação que a
-- faixa "Mudou depois de aprovado" e pedir_nova_aprovacao_do_orcamento já usam, orcamento_retrato_diferencas)
--   1. _orcamento_exigir_conteudo_aprovado(orcamentos), interna, só lê: recusa quando não há versão aprovada com a sua
--      linha em orcamento_aprovacoes, quando o total mudou, ou quando os itens mudaram (item novo, tirado ou alterado).
--   2. converter_orcamento_em_os: o bloco (a2) passa a chamar essa função. O resto do corpo não muda uma vírgula, nem a
--      trava contra OS duplicada (FOR UPDATE e o retorno "idempotent" vêm antes da conferência).
--   3. Gatilho zzz_orcamento_os_so_do_conteudo_aprovado em orcamentos: a mesma conferência no momento em que os_id deixa
--      de ser nulo. Vale para qualquer porta (3D, UPDATE direto) e fecha a corrida com quem edita um item no meio da
--      conversão, porque roda DEPOIS de os itens terem sido copiados para a OS.
--
-- O QUE NÃO CONTA COMO MUDANÇA
--   Só a ordem das linhas; a arte do item (tem aprovação própria); custo; e os termos do cabeçalho (forma de pagamento,
--   prazo, validade, título), que a faixa continua avisando. A forma de pagamento é combinada, muitas vezes, depois da aprovação.
--
-- O QUE NÃO MUDA
--   Nenhuma linha é alterada: orçamento com OS nem passa pela conferência (o gatilho só olha os_id nulo virando preenchido).
--   Versão antiga que guardou só o total, sem itens, continua conferida só pelo total: não há itens guardados para comparar.
--   Orçamento 3D antigo (sem item) que nunca teve aprovação registrada segue pela porta do 3D como hoje.
--
-- MEDIDO NO BANCO VIVO EM 22/12/2026, SÓ COM SELECT: dos 12 orçamentos com aprovação e sem OS, 2 têm conteúdo diferente do
-- aprovado, e os 2 já eram recusados pelo total. Nenhum passa a ser recusado só por causa desta migração.
--
-- COMO DESFAZER: docs/ensaio-conversao-conteudo-aprovado/desfazer.sql (ensaiado: devolve o corpo de hoje, md5 conferido).
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $g$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.converter_orcamento_em_os(uuid, jsonb)', '8c20377f4b69424aa21e1d0251bec075'),
    ('public.converter_orcamento_3d_em_os(uuid)', '846c9dd95eb7405b7cfd3e8dce7f3ef5'),
    ('public.orcamento_retrato_diferencas(jsonb, jsonb)', '7d9a74f6a45f70b18557a3ceee18c8c9'),
    ('public.orcamento_itens_para_versao(uuid)', 'bd76241bbbb0151eb18f8ab9d72d03bb'),
    ('public.pedir_nova_aprovacao_do_orcamento(uuid, text)', '27ccb71d8ebbbfecd7d88dac32ad7805')) t(f, vivo)
  LOOP
    IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure(r.f)) IS DISTINCT FROM r.vivo THEN
      RAISE EXCEPTION '% não existe ou mudou desde a revisão (ou esta migração já rodou): refazer o ensaio', r.f;
    END IF;
  END LOOP;
  IF to_regclass('public.orcamento_aprovacoes') IS NULL THEN
    RAISE EXCEPTION 'falta a 20261216100000_aprovacoes_por_versao: aplicar antes';
  END IF;
END $g$;

-- 1. A regra, num lugar só -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._orcamento_exigir_conteudo_aprovado(p_orc public.orcamentos)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_versao public.orcamento_versoes%ROWTYPE;
  v_dif jsonb;
  v_partes text[] := ARRAY[]::text[];
  v_novos int;
  v_tirados int;
  v_mudados int;
BEGIN
  -- A versão apontada tem de ser deste orçamento E ter a sua linha no registro de aprovações: o ponteiro sozinho não prova.
  SELECT v.* INTO v_versao
    FROM public.orcamento_versoes v
    JOIN public.orcamento_aprovacoes a ON a.versao_id = v.id
   WHERE v.id = p_orc.versao_aprovada_id AND v.orcamento_id = p_orc.id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Este orçamento não tem uma aprovação do cliente registrada para o conteúdo de hoje. Registre a aprovação antes de converter em OS.'
      USING ERRCODE = 'P0001', DETAIL = 'sem_versao_aprovada';
  END IF;

  IF v_versao.valor_total IS DISTINCT FROM p_orc.valor_total THEN
    RAISE EXCEPTION 'O orçamento mudou depois de aprovado: o cliente aprovou R$ % e hoje está R$ %. Volte ao valor aprovado ou use "Pedir nova aprovação ao cliente" no orçamento; depois da nova aprovação, converta.',
      to_char(v_versao.valor_total, 'FM999G999G990D00'), to_char(p_orc.valor_total, 'FM999G999G990D00')
      USING ERRCODE = 'P0001', DETAIL = 'mudou_depois_de_aprovado';
  END IF;

  -- A mesma comparação da faixa "Mudou depois de aprovado" e do pedido de nova aprovação: o que é recusado aqui sempre
  -- pode pedir nova aprovação lá.
  v_dif := public.orcamento_retrato_diferencas(v_versao.snapshot, jsonb_build_object(
    'orcamento', public.jsonb_sem_custo(to_jsonb(p_orc) - 'token_publico' - 'aprovado_ip'),
    'itens', public.orcamento_itens_para_versao(p_orc.id)));
  v_novos := coalesce((v_dif->>'itens_novos')::int, 0);
  v_tirados := coalesce((v_dif->>'itens_tirados')::int, 0);
  -- Trocar só a ordem das linhas não muda o que foi aprovado.
  v_mudados := CASE WHEN jsonb_array_length(coalesce(v_dif->'campos', '[]'::jsonb) - 'ordem') > 0
                    THEN coalesce((v_dif->>'itens_mudados')::int, 0) ELSE 0 END;
  IF v_novos + v_tirados + v_mudados = 0 THEN
    RETURN;
  END IF;

  IF v_novos > 0 THEN v_partes := v_partes || (v_novos || CASE WHEN v_novos = 1 THEN ' item novo' ELSE ' itens novos' END); END IF;
  IF v_tirados > 0 THEN v_partes := v_partes || (v_tirados || CASE WHEN v_tirados = 1 THEN ' item tirado' ELSE ' itens tirados' END); END IF;
  IF v_mudados > 0 THEN v_partes := v_partes || (v_mudados || CASE WHEN v_mudados = 1 THEN ' item alterado' ELSE ' itens alterados' END); END IF;
  RAISE EXCEPTION 'Os itens deste orçamento mudaram depois da aprovação (%). O total é o mesmo, mas não é o que o cliente aprovou na versão %. Use "Pedir nova aprovação ao cliente" no orçamento; depois da nova aprovação, converta.',
    array_to_string(v_partes, ', '), v_versao.numero_versao
    USING ERRCODE = 'P0001', DETAIL = 'mudou_depois_de_aprovado';
END
$f$;
REVOKE ALL ON FUNCTION public._orcamento_exigir_conteudo_aprovado(public.orcamentos) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._orcamento_exigir_conteudo_aprovado(public.orcamentos) TO service_role;
COMMENT ON FUNCTION public._orcamento_exigir_conteudo_aprovado(public.orcamentos) IS
  'Interna, só lê: recusa quando o total ou os itens de hoje não são os da versão que o cliente aprovou. Chamada por converter_orcamento_em_os e pelo gatilho zzz_orcamento_os_so_do_conteudo_aprovado.';

-- 2. A conversão confere o conteúdo, não só o total (troca sobre a definição VIVA) -----------------------------
DO $m$
DECLARE
  v_def text := pg_get_functiondef('public.converter_orcamento_em_os(uuid, jsonb)'::regprocedure);
  v_de text := $de$  -- (a2) o valor de hoje é o que o cliente aprovou? (22/10/2026)
  DECLARE v_aprov numeric;
  BEGIN
    SELECT v.valor_total INTO v_aprov FROM public.orcamento_versoes v WHERE v.id = v_orc.versao_aprovada_id;
    IF v_aprov IS NOT NULL AND v_aprov IS DISTINCT FROM v_orc.valor_total THEN
      RAISE EXCEPTION 'O orçamento mudou depois de aprovado: o cliente aprovou R$ % e hoje está R$ %. Volte o valor ou peça nova aprovação (marque como enviado e aprovado de novo) antes de converter.',
        to_char(v_aprov, 'FM999G999G990D00'), to_char(v_orc.valor_total, 'FM999G999G990D00')
        USING ERRCODE = 'P0001';
    END IF;
  END;
$de$;
  v_para text := $para$  -- (a2) o conteúdo de hoje (total e itens) é o que o cliente aprovou? (22/12/2026)
  PERFORM public._orcamento_exigir_conteudo_aprovado(v_orc);
$para$;
  n integer;
BEGIN
  n := (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de);
  IF n <> 1 THEN
    RAISE EXCEPTION 'converter_orcamento_em_os: o bloco (a2) apareceu % vezes (esperado 1)', n;
  END IF;
  EXECUTE replace(v_def, v_de, v_para);
END $m$;

-- 3. A mesma regra para toda porta que liga uma OS ao orçamento ------------------------------------------------
CREATE OR REPLACE FUNCTION public.tg_orcamento_os_so_do_conteudo_aprovado()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
BEGIN
  -- O 3D antigo (sem item no orçamento) tem a porta própria e pode nunca ter passado pela aprovação daqui: fica como era.
  -- Se já houve aprovação registrada, vale a regra de todos.
  IF NEW.versao_aprovada_id IS NULL
     AND EXISTS (SELECT 1 FROM public.orcamentos_3d t WHERE t.orcamento_id = NEW.id AND NOT coalesce(t.embutido, false))
     AND NOT EXISTS (SELECT 1 FROM public.orcamento_aprovacoes a WHERE a.orcamento_id = NEW.id) THEN
    RETURN NEW;
  END IF;
  PERFORM public._orcamento_exigir_conteudo_aprovado(NEW);
  RETURN NEW;
END
$f$;
REVOKE ALL ON FUNCTION public.tg_orcamento_os_so_do_conteudo_aprovado() FROM PUBLIC, anon, authenticated;

-- "zzz": roda depois do gatilho de totais e do que registra a aprovação (zz_orcamento_congela_versao).
CREATE TRIGGER zzz_orcamento_os_so_do_conteudo_aprovado
  BEFORE UPDATE OF os_id ON public.orcamentos
  FOR EACH ROW
  WHEN (OLD.os_id IS NULL AND NEW.os_id IS NOT NULL)
  EXECUTE FUNCTION public.tg_orcamento_os_so_do_conteudo_aprovado();

-- 4. Conferências -----------------------------------------------------------------------------------------------
DO $v$
BEGIN
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.converter_orcamento_em_os(uuid, jsonb)'::regprocedure)
       IS DISTINCT FROM 'b1e6976cf4ac77965a94dd011a7f189a' THEN
    RAISE EXCEPTION 'converter_orcamento_em_os não ficou com o corpo do ensaio';
  END IF;
  IF has_function_privilege('anon', 'public._orcamento_exigir_conteudo_aprovado(public.orcamentos)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public._orcamento_exigir_conteudo_aprovado(public.orcamentos)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.tg_orcamento_os_so_do_conteudo_aprovado()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.tg_orcamento_os_so_do_conteudo_aprovado()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.converter_orcamento_em_os(uuid, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'função ficou executável por quem não devia';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.converter_orcamento_em_os(uuid, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated perdeu o EXECUTE de converter_orcamento_em_os';
  END IF;
END $v$;

COMMIT;

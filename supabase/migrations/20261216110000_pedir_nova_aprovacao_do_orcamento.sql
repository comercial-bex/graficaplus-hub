-- =====================================================================================================
-- PEDIR NOVA APROVAÇÃO DO ORÇAMENTO QUE MUDOU DEPOIS DE APROVADO (16/12/2026)
--
-- ENSAIADA em banco LOCAL (Postgres 16) montado com o texto vivo das funções, em 16/12/2026
-- (docs/ensaio-aprovacoes-por-versao-e-nova-aprovacao.md). APLICADA no banco vivo em 16/12/2026, a pedido do dono, direto
-- pela consulta da Lovable, depois da 20261216100000 (não passou pelo Drizzle: não está em drizzle/migrations). Conferida
-- depois: os 4 corpos com o md5 do ensaio, anon sem EXECUTE, a tabela de transições sem aprovado para enviado.
-- ORDEM OBRIGATÓRIA: depois da 20261216100000_aprovacoes_por_versao (esta confere que ela existe).
--
-- O QUE ESTAVA FALTANDO (lido no banco vivo em 16/12/2026)
--   A faixa "Mudou depois de aprovado" mandava pedir nova aprovação do cliente, mas nada fazia isso: a trava de
--   transição (20261117230000) não deixa aprovado voltar a enviado, aprovar_orcamento devolve "já aprovado" e o link
--   do cliente responde "ja_aprovado". Reenviar link, PDF ou WhatsApp só distribui o documento. O orçamento 217
--   ficou assim: o cliente aprovou R$ 404,38 (versão 2), hoje está em R$ 374,28, 5 envios e nenhuma versão 3.
--
-- O QUE ESTA MIGRAÇÃO FAZ
--   1. _orcamento_criar_versao(orcamentos, boolean, uuid), função interna NOVA: o INSERT da versão que já existia
--      dentro de orcamento_congelar_versao, tirado de lá sem mudar uma vírgula do que grava.
--   2. orcamento_congelar_versao (md5 vivo f1c960fb85d980cd2e91f08b6a378177): o ramo "conteúdo mudou" passa a
--      chamar a função acima. Mesma comparação, mesmo resultado: o envio, a renovação e a aprovação não mudam.
--   3. tg_orcamento_transicao_de_status (md5 vivo 6fd2641403555597c23577822c6d8340): continua barrando tudo o que
--      orcamento_transicao_permitida não aceita, com UMA exceção: aprovado para enviado quando a transação foi
--      marcada por pedir_nova_aprovacao_do_orcamento para ESTE orçamento (set_config local, o mesmo padrão de
--      app.avancar_os_status e bex.conta_pagar_contexto). orcamento_transicao_permitida NÃO muda: UPDATE direto,
--      a cópia de status do 3D (sync_orcamento_3d_para_funil) e api_executar continuam sem esse caminho.
--   4. pedir_nova_aprovacao_do_orcamento(uuid, text), função NOVA, numa transação só:
--        - exige sessão e orcamentos.send OU orcamentos.create; só de aprovado; com OS ou convertido, recusa;
--        - compara o conteúdo de hoje com a versão APROVADA pela mesma conta de orcamento_diferenca_da_versao
--          (orcamento_retrato_diferencas + valor; mudança só nos termos também conta, como na faixa). Sem
--          diferença, não reabre nada e devolve sem_mudanca = true;
--        - cria a versão nova com o retrato de hoje (_orcamento_criar_versao, a mesma do envio) ANTES de trocar o
--          status: o gatilho de status reaproveita essa versão e não toca a aprovada;
--        - aprovado vira enviado, enviado_em = agora (a validade conta de hoje e o link volta a aceitar resposta,
--          o mesmo efeito de renovar_orcamento_vencido) e versao_aprovada_id fica vazio: o que valia para virar
--          OS era a aprovação antiga, e enquanto o cliente não responder não há aprovação vigente. A aprovação
--          antiga continua no registro (orcamento_aprovacoes) e na versão, intactas;
--        - a versão nova fica sem data de envio: ninguém mandou nada ainda. O envio pelos botões de sempre grava a
--          data (confirmar_envio_documento reaproveita esta versão: enviar sem mudar nada não cria outra);
--        - grava o evento nova_aprovacao_solicitada com quem, quando, versão de origem e versão nova, valor aprovado
--          antes e valor novo, o que mudou e a observação;
--        - NÃO manda mensagem ao cliente: o aviso ao cliente (tg_orcamento_notificar_cliente) só dispara em
--          aprovado, e o envio continua sendo gesto da equipe.
--      Devolve o número da versão nova e os dois valores (os valores só para quem vê preço).
--
-- FICA DE FORA
--   renovar_orcamento_vencido (intocada, intenção diferente e evento diferente), orcamento_transicao_permitida,
--   orcamento_diferenca_da_versao, link do cliente, converter_orcamento_em_os, aviso ao cliente.
--
-- COMO DESFAZER (comentado):
--   recriar tg_orcamento_transicao_de_status e orcamento_congelar_versao com os corpos vivos (md5 acima; estão nas
--   migrações 20261117230000 e 20261117180000, esta última sem os comentários do corpo);
--   DROP FUNCTION public.pedir_nova_aprovacao_do_orcamento(uuid, text);
--   DROP FUNCTION public._orcamento_criar_versao(public.orcamentos, boolean, uuid);
--   Orçamento que já voltou a enviado por aqui continua enviado: o desfazer não mexe em dado.
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $g$
BEGIN
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.tg_orcamento_transicao_de_status()'::regprocedure)
       IS DISTINCT FROM '6fd2641403555597c23577822c6d8340' THEN
    RAISE EXCEPTION 'tg_orcamento_transicao_de_status mudou desde a revisão: refazer o ensaio';
  END IF;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.orcamento_congelar_versao(public.orcamentos, boolean, uuid)'::regprocedure)
       IS DISTINCT FROM 'f1c960fb85d980cd2e91f08b6a378177' THEN
    RAISE EXCEPTION 'orcamento_congelar_versao mudou desde a revisão: refazer o ensaio';
  END IF;
  -- A comparação da nova aprovação repete a de orcamento_diferenca_da_versao: se ela mudar, as duas têm de andar juntas.
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.orcamento_diferenca_da_versao(uuid)'::regprocedure)
       IS DISTINCT FROM 'a3adca59f8e56921fb9bb6f5aad79db0' THEN
    RAISE EXCEPTION 'orcamento_diferenca_da_versao mudou desde a revisão: refazer o ensaio';
  END IF;
  IF to_regclass('public.orcamento_aprovacoes') IS NULL
     OR to_regprocedure('public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text)') IS NULL THEN
    RAISE EXCEPTION 'falta a 20261216100000_aprovacoes_por_versao: aplicar antes';
  END IF;
END $g$;

-- 1. O INSERT da versão, num lugar só -------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._orcamento_criar_versao(p_orc public.orcamentos, p_aprovando boolean, p_uid uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_itens jsonb := public.orcamento_itens_para_versao(p_orc.id);
  v_hash text := md5(v_itens::text || '|' || coalesce(p_orc.valor_total::text, '0'));
  v_numero integer;
  v_id uuid;
BEGIN
  SELECT coalesce(max(numero_versao), 0) + 1 INTO v_numero FROM public.orcamento_versoes WHERE orcamento_id = p_orc.id;
  INSERT INTO public.orcamento_versoes (orcamento_id, numero_versao, status, snapshot, valor_total, enviada_em, aprovada_em, aprovado_por, created_by)
  VALUES (p_orc.id, v_numero, CASE WHEN p_aprovando THEN 'aprovada' ELSE 'enviada' END,
          jsonb_build_object('hash', v_hash, 'orcamento', public.jsonb_sem_custo(to_jsonb(p_orc) - 'token_publico' - 'aprovado_ip'), 'itens', v_itens),
          p_orc.valor_total, CASE WHEN NOT p_aprovando THEN now() END, CASE WHEN p_aprovando THEN now() END, CASE WHEN p_aprovando THEN p_uid END, p_uid)
  RETURNING id INTO v_id;
  INSERT INTO public.orcamento_versao_itens (versao_id, orcamento_item_id, snapshot, ordem)
  SELECT v_id, (e->>'id')::uuid, e, (e->>'ordem')::int FROM jsonb_array_elements(v_itens) e;
  RETURN v_id;
END $function$;
REVOKE ALL ON FUNCTION public._orcamento_criar_versao(public.orcamentos, boolean, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._orcamento_criar_versao(public.orcamentos, boolean, uuid) TO service_role;
COMMENT ON FUNCTION public._orcamento_criar_versao(public.orcamentos, boolean, uuid) IS
  'Interna: cria a próxima versão do orçamento com o retrato de agora (itens sem custo, total, hash). Chamada por orcamento_congelar_versao e por pedir_nova_aprovacao_do_orcamento.';

-- 2. orcamento_congelar_versao: igual ao vivo, com o INSERT delegado ---------------------------------------
CREATE OR REPLACE FUNCTION public.orcamento_congelar_versao(p_orc public.orcamentos, p_aprovando boolean, p_uid uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_itens jsonb := public.orcamento_itens_para_versao(p_orc.id);
  v_hash text := md5(v_itens::text || '|' || coalesce(p_orc.valor_total::text, '0'));
  v_ultima public.orcamento_versoes%ROWTYPE;
  v_id uuid;
  v_igual boolean := false;
BEGIN
  SELECT * INTO v_ultima FROM public.orcamento_versoes WHERE orcamento_id = p_orc.id ORDER BY numero_versao DESC LIMIT 1;
  IF FOUND THEN
    v_igual := v_ultima.snapshot->>'hash' = v_hash
      OR (v_ultima.snapshot->>'hash' IS NOT NULL
          AND coalesce(v_ultima.valor_total, 0) = coalesce(p_orc.valor_total, 0)
          AND coalesce((SELECT jsonb_agg(e - 'area_cobrada' ORDER BY n) FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(v_ultima.snapshot->'itens') = 'array' THEN v_ultima.snapshot->'itens' ELSE '[]'::jsonb END) WITH ORDINALITY AS t(e, n)), '[]'::jsonb)
            = coalesce((SELECT jsonb_agg(e - 'area_cobrada' ORDER BY n) FROM jsonb_array_elements(v_itens) WITH ORDINALITY AS t(e, n)), '[]'::jsonb));
  END IF;
  IF v_igual THEN
    v_id := v_ultima.id;
    UPDATE public.orcamento_versoes
       SET status = CASE WHEN p_aprovando THEN 'aprovada' ELSE status END,
           enviada_em = CASE WHEN NOT p_aprovando THEN coalesce(enviada_em, now()) ELSE enviada_em END,
           aprovada_em = CASE WHEN p_aprovando THEN coalesce(aprovada_em, now()) ELSE aprovada_em END,
           aprovado_por = CASE WHEN p_aprovando THEN coalesce(aprovado_por, p_uid) ELSE aprovado_por END
     WHERE id = v_id;
  ELSE
    v_id := public._orcamento_criar_versao(p_orc, p_aprovando, p_uid);
  END IF;
  RETURN v_id;
END $function$;
REVOKE ALL ON FUNCTION public.orcamento_congelar_versao(public.orcamentos, boolean, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.orcamento_congelar_versao(public.orcamentos, boolean, uuid) TO service_role;

-- 3. A trava de transição, com a única porta de volta ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.tg_orcamento_transicao_de_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.orcamento_transicao_permitida(OLD.status::text, NEW.status::text) THEN
    -- Única exceção (16/12/2026): aprovado volta a enviado só por pedir_nova_aprovacao_do_orcamento, que marca nesta
    -- transação o orçamento que pode voltar. UPDATE direto, a cópia do 3D e a API continuam barrados.
    IF OLD.status::text = 'aprovado' AND NEW.status::text = 'enviado'
       AND current_setting('bex.nova_aprovacao_do_orcamento', true) IS NOT DISTINCT FROM NEW.id::text THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'Este orçamento não pode mudar de % para %.', OLD.status::text, NEW.status::text
      USING ERRCODE = 'OR001',
            DETAIL = 'transicao_invalida',
            HINT = 'Rascunho vai para enviado. Enviado vai para aprovado, rejeitado ou expirado. Expirado volta para enviado ao renovar. Aprovado vai para convertido, ou volta para enviado pelo botão Pedir nova aprovação ao cliente.';
  END IF;
  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION public.tg_orcamento_transicao_de_status() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tg_orcamento_transicao_de_status() TO service_role;

-- 4. A ação ----------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.pedir_nova_aprovacao_do_orcamento(p_orcamento_id uuid, p_observacao text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid := auth.uid();
  v_orc public.orcamentos%ROWTYPE;
  v_aprovada public.orcamento_versoes%ROWTYPE;
  v_aprovacao public.orcamento_aprovacoes%ROWTYPE;
  v_dif jsonb;
  v_valor_mudou boolean;
  v_nova uuid;
  v_nova_num integer;
  v_ultima uuid;
  v_enviado_antes timestamptz;
  v_valido_ate date;
  v_obs text := nullif(btrim(coalesce(p_observacao, '')), '');
  v_ve_preco boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado' USING ERRCODE = '42501', DETAIL = 'sem_sessao';
  END IF;
  IF NOT (public.has_permission(v_uid, 'orcamentos.send') OR public.has_permission(v_uid, 'orcamentos.create')) THEN
    RAISE EXCEPTION 'Permissão necessária: orcamentos.send ou orcamentos.create' USING ERRCODE = '42501', DETAIL = 'sem_permissao';
  END IF;
  v_ve_preco := public.can_see_prices(v_uid);

  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orçamento não encontrado.' USING DETAIL = 'nao_encontrado';
  END IF;
  IF v_orc.os_id IS NOT NULL OR v_orc.status::text = 'convertido' THEN
    RAISE EXCEPTION 'Este orçamento já virou ordem de serviço e não volta para aprovação.' USING DETAIL = 'tem_os';
  END IF;
  IF v_orc.status::text <> 'aprovado' THEN
    RAISE EXCEPTION 'Só um orçamento aprovado pode pedir nova aprovação. Este está como %.',
      CASE v_orc.status::text WHEN 'rejeitado' THEN 'recusado' WHEN 'enviado' THEN 'enviado ao cliente' ELSE v_orc.status::text END
      USING DETAIL = 'origem_invalida';
  END IF;
  SELECT * INTO v_aprovada FROM public.orcamento_versoes WHERE id = v_orc.versao_aprovada_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Não achei a versão que o cliente aprovou. Fale com o gestor.' USING DETAIL = 'sem_versao_aprovada';
  END IF;

  -- O gatilho de totais refaz o total sobre os itens de agora (o mesmo toque de converter_orcamento_em_os), para a
  -- comparação e a versão nova usarem o total que a troca de status vai gravar.
  UPDATE public.orcamentos SET updated_at = now() WHERE id = p_orcamento_id;
  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id;

  -- A mesma comparação de orcamento_diferenca_da_versao (retrato guardado contra o de hoje), feita contra a versão
  -- APROVADA. Mudança só nos termos (forma de pagamento, prazo, validade...) também conta, como na faixa.
  v_dif := public.orcamento_retrato_diferencas(v_aprovada.snapshot, jsonb_build_object(
    'orcamento', public.jsonb_sem_custo(to_jsonb(v_orc) - 'token_publico' - 'aprovado_ip'),
    'itens', public.orcamento_itens_para_versao(v_orc.id)));
  v_valor_mudou := v_aprovada.valor_total IS DISTINCT FROM v_orc.valor_total;
  IF NOT (v_valor_mudou OR coalesce((v_dif->>'mudou')::boolean, true)
          OR jsonb_array_length(coalesce(v_dif->'termos', '[]'::jsonb)) > 0) THEN
    RETURN jsonb_build_object('ok', true, 'sem_mudanca', true, 'orcamento_id', p_orcamento_id, 'status', 'aprovado',
                              'versao_aprovada', v_aprovada.numero_versao);
  END IF;

  SELECT * INTO v_aprovacao FROM public.orcamento_aprovacoes WHERE versao_id = v_aprovada.id;
  v_enviado_antes := v_orc.enviado_em;

  -- A versão nova nasce ANTES da troca de status, pela mesma função que o envio usa para criar versão: o gatilho
  -- de status reaproveita esta versão e nunca toca a aprovada, nem quando só os termos mudaram.
  v_orc.status := 'enviado';
  v_orc.enviado_em := now();
  v_orc.versao_aprovada_id := NULL;
  v_nova := public._orcamento_criar_versao(v_orc, false, v_uid);

  -- aprovado volta a enviado só aqui: a trava aceita com esta marca, só nesta transação e só para este orçamento.
  PERFORM set_config('bex.nova_aprovacao_do_orcamento', p_orcamento_id::text, true);
  UPDATE public.orcamentos
     SET status = 'enviado', enviado_em = v_orc.enviado_em, versao_aprovada_id = NULL
   WHERE id = p_orcamento_id;
  PERFORM set_config('bex.nova_aprovacao_do_orcamento', '', true);

  SELECT v.id INTO v_ultima FROM public.orcamento_versoes v WHERE v.orcamento_id = p_orcamento_id ORDER BY v.numero_versao DESC LIMIT 1;
  IF v_ultima IS DISTINCT FROM v_nova THEN
    RAISE EXCEPTION 'A versão nova não ficou como a última do orçamento. Nada foi gravado; avise o suporte.' USING DETAIL = 'versao_inesperada';
  END IF;
  -- Ninguém mandou nada ao cliente ainda: a versão nova fica sem data de envio até a equipe enviar.
  UPDATE public.orcamento_versoes SET enviada_em = NULL WHERE id = v_nova AND created_at = now();

  SELECT numero_versao INTO v_nova_num FROM public.orcamento_versoes WHERE id = v_nova;
  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id;
  v_valido_ate := (v_orc.enviado_em AT TIME ZONE 'America/Sao_Paulo')::date + v_orc.validade_dias;

  INSERT INTO public.eventos_negocio
    (entidade, entidade_id, cliente_id, tipo, titulo, descricao, dados_anteriores, dados_posteriores, usuario_id)
  VALUES ('orcamento', p_orcamento_id, v_orc.cliente_id, 'nova_aprovacao_solicitada', 'Nova aprovação pedida ao cliente', v_obs,
          jsonb_build_object('status', 'aprovado', 'versao_id', v_aprovada.id, 'numero_versao', v_aprovada.numero_versao,
                             'valor_aprovado', v_aprovada.valor_total, 'aprovacao_id', v_aprovacao.id,
                             'aprovada_em', coalesce(v_aprovacao.aprovada_em, v_aprovada.aprovada_em),
                             'enviado_em', v_enviado_antes),
          jsonb_build_object('status', 'enviado', 'versao_id', v_nova, 'numero_versao', v_nova_num,
                             'valor_novo', v_orc.valor_total, 'valor_mudou', v_valor_mudou, 'o_que_mudou', v_dif,
                             'enviado_em', v_orc.enviado_em, 'valido_ate', v_valido_ate, 'mensagem_ao_cliente', false),
          v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'sem_mudanca', false,
    'orcamento_id', p_orcamento_id,
    'status', 'enviado',
    'versao_de_origem', v_aprovada.numero_versao,
    'versao_nova', v_nova_num,
    'versao_nova_id', v_nova,
    'valor_aprovado_anterior', CASE WHEN v_ve_preco THEN v_aprovada.valor_total END,
    'valor_novo', CASE WHEN v_ve_preco THEN v_orc.valor_total END,
    'valido_ate', v_valido_ate,
    'o_que_mudou', v_dif);
END
$f$;
REVOKE ALL ON FUNCTION public.pedir_nova_aprovacao_do_orcamento(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pedir_nova_aprovacao_do_orcamento(uuid, text) TO authenticated, service_role;
COMMENT ON FUNCTION public.pedir_nova_aprovacao_do_orcamento(uuid, text) IS
  'Orçamento aprovado que mudou de conteúdo volta a enviado com uma versão nova, validade de hoje e link aberto para resposta. A aprovação anterior fica no registro. Exige orcamentos.send ou orcamentos.create. Não manda mensagem ao cliente.';

-- 5. Conferências ------------------------------------------------------------------------------------------
DO $v$
BEGIN
  IF has_function_privilege('anon', 'public.pedir_nova_aprovacao_do_orcamento(uuid, text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public._orcamento_criar_versao(public.orcamentos, boolean, uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public._orcamento_criar_versao(public.orcamentos, boolean, uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.orcamento_congelar_versao(public.orcamentos, boolean, uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.orcamento_congelar_versao(public.orcamentos, boolean, uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.tg_orcamento_transicao_de_status()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.tg_orcamento_transicao_de_status()', 'EXECUTE') THEN
    RAISE EXCEPTION 'função ficou executável por anon (ou a interna por authenticated)';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.pedir_nova_aprovacao_do_orcamento(uuid, text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated não executa pedir_nova_aprovacao_do_orcamento';
  END IF;
  IF public.orcamento_transicao_permitida('aprovado', 'enviado') THEN
    RAISE EXCEPTION 'a tabela de transições não pode aceitar aprovado para enviado: a volta é só pela função';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.orcamentos'::regclass AND tgname = 'tg_orcamento_transicao_de_status' AND tgenabled = 'O')
     OR NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.orcamentos'::regclass AND tgname = 'zz_orcamento_congela_versao' AND tgenabled = 'O') THEN
    RAISE EXCEPTION 'gatilho de transição ou de versão desligado';
  END IF;
END $v$;

COMMIT;

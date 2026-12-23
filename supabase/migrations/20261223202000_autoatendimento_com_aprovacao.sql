-- APLICADA no banco vivo em 23/12/2026, com o autoatendimento desligado.
-- O autoatendimento ligado à conversa do WhatsApp, DESLIGADO, e a aprovação interna do orçamento dele (23/12/2026).
--
-- 1) Orçamento que nasce do autoatendimento exige aprovação interna. Quem aprova: a permissão `desconto.approve`, hoje do
--    admin e do gestor, e que se troca em Permissões. Sem aprovação valendo não há link do cliente (todo envio passa por
--    `orcamento_link_publico`) nem passagem para "enviado". Mudou o valor, a aprovação cai.
-- 2) A chave do autoatendimento: desligada, teste (só os números da lista) ou ligada. Nasce desligada.
-- 3) A memória da conversa e as funções que só o servidor chama. O banco confere de novo quem ele cobre e recusa fala
--    com valor.

BEGIN;
SET LOCAL lock_timeout = '5s';

DO $guarda$
DECLARE v_h text;
BEGIN
  SELECT md5(prosrc) INTO v_h FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'orcamento_link_publico';
  IF v_h IS DISTINCT FROM 'e4a91b58785d9391d6f67ae04e30828c' THEN RAISE EXCEPTION 'orcamento_link_publico mudou no banco (md5 %).', v_h; END IF;
END $guarda$;

------------------------------------------------------------ 1) aprovação interna
ALTER TABLE public.orcamentos
  ADD COLUMN IF NOT EXISTS exige_aprovacao_interna boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS aprovacao_interna_por uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS aprovacao_interna_em timestamptz,
  ADD COLUMN IF NOT EXISTS aprovacao_interna_total numeric;

-- O total aprovado é valor: fica fora da leitura direta, como os outros valores do orçamento.
GRANT SELECT (exige_aprovacao_interna, aprovacao_interna_por, aprovacao_interna_em) ON public.orcamentos TO authenticated;

CREATE OR REPLACE FUNCTION public.tg_orcamento_aprovacao_interna()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF current_setting('bex.aprovacao_interna', true) IS DISTINCT FROM NEW.id::text THEN
    IF TG_OP = 'INSERT' THEN
      NEW.aprovacao_interna_por := NULL; NEW.aprovacao_interna_em := NULL; NEW.aprovacao_interna_total := NULL;
    ELSE
      -- Só a função de aprovar escreve aqui, e a exigência não se desliga por gravação direta.
      NEW.exige_aprovacao_interna := OLD.exige_aprovacao_interna OR NEW.exige_aprovacao_interna;
      NEW.aprovacao_interna_em := OLD.aprovacao_interna_em;
      NEW.aprovacao_interna_total := OLD.aprovacao_interna_total;
      IF NEW.aprovacao_interna_por IS NOT NULL THEN NEW.aprovacao_interna_por := OLD.aprovacao_interna_por; END IF;
    END IF;
  END IF;
  -- Mudou o valor: a aprovação cai e precisa ser dada de novo.
  IF NEW.aprovacao_interna_em IS NOT NULL AND NEW.aprovacao_interna_total IS DISTINCT FROM NEW.valor_total THEN
    NEW.aprovacao_interna_por := NULL; NEW.aprovacao_interna_em := NULL; NEW.aprovacao_interna_total := NULL;
  END IF;
  IF NEW.exige_aprovacao_interna AND NEW.status::text = 'enviado'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM NEW.status)
     AND NEW.aprovacao_interna_em IS NULL THEN
    RAISE EXCEPTION 'Este orçamento veio do autoatendimento e espera a aprovação do gestor ou do administrador antes de ir ao cliente.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $function$;
DROP TRIGGER IF EXISTS zy_orcamento_aprovacao_interna ON public.orcamentos;
CREATE TRIGGER zy_orcamento_aprovacao_interna BEFORE INSERT OR UPDATE ON public.orcamentos
  FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_aprovacao_interna();

CREATE OR REPLACE FUNCTION public.aprovar_orcamento_internamente(p_orcamento_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE o public.orcamentos%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_permission(auth.uid(), 'desconto.approve') THEN
    RAISE EXCEPTION 'Só o gestor ou o administrador aprova este orçamento.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO o FROM public.orcamentos WHERE id = p_orcamento_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Orçamento não encontrado.' USING ERRCODE = 'P0002'; END IF;
  IF NOT o.exige_aprovacao_interna THEN RAISE EXCEPTION 'Este orçamento não precisa de aprovação interna.' USING ERRCODE = '22023'; END IF;
  IF COALESCE(o.valor_total, 0) <= 0 THEN RAISE EXCEPTION 'O orçamento está sem valor: complete os itens antes de aprovar.' USING ERRCODE = '22023'; END IF;
  PERFORM set_config('bex.aprovacao_interna', o.id::text, true);
  UPDATE public.orcamentos
     SET aprovacao_interna_por = auth.uid(), aprovacao_interna_em = now(), aprovacao_interna_total = valor_total
   WHERE id = o.id;
  PERFORM set_config('bex.aprovacao_interna', '', true);
  RETURN jsonb_build_object('ok', true, 'total', o.valor_total);
END $function$;
REVOKE ALL ON FUNCTION public.aprovar_orcamento_internamente(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aprovar_orcamento_internamente(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.tg_orcamento_aprovacao_interna() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.orcamento_link_publico(p_orcamento_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_token text;
  v_falta boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sessão expirada: entre de novo para gerar o link do cliente.';
  END IF;
  -- A mesma chave que a matriz de permissões chama de "mandar orçamento".
  -- Quem só lê o orçamento (o financeiro) não manda link para o cliente.
  IF NOT public.has_permission(v_uid, 'orcamentos.send') THEN
    RAISE EXCEPTION 'Seu perfil não pode mandar orçamento para o cliente: falta a permissão orcamentos.send.'
      USING ERRCODE = '42501';
  END IF;

  -- FOR UPDATE: dois cliques ao mesmo tempo não geram dois tokens; o segundo
  -- espera o primeiro terminar e devolve o mesmo.
  SELECT o.token_publico,
         o.exige_aprovacao_interna AND o.status::text IN ('rascunho', 'enviado', 'expirado')
           AND (o.aprovacao_interna_em IS NULL OR o.aprovacao_interna_total IS DISTINCT FROM o.valor_total)
    INTO v_token, v_falta
    FROM public.orcamentos o
   WHERE o.id = p_orcamento_id
     FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orçamento não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_falta THEN
    RAISE EXCEPTION 'Este orçamento veio do autoatendimento e espera a aprovação do gestor ou do administrador antes de ir ao cliente.'
      USING ERRCODE = '42501';
  END IF;

  -- Gerado uma vez só: o link que o cliente já recebeu continua valendo.
  IF v_token IS NULL THEN
    v_token := gen_random_uuid()::text;
    UPDATE public.orcamentos SET token_publico = v_token WHERE id = p_orcamento_id;
  END IF;

  RETURN v_token;
END
$function$;

------------------------------------------------------------ 2) a chave
CREATE TABLE IF NOT EXISTS public.autoatendimento_config (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  estado text NOT NULL DEFAULT 'desligada' CHECK (estado IN ('desligada', 'teste', 'ligada')),
  numeros_teste text[] NOT NULL DEFAULT '{}',
  atualizado_por uuid,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.autoatendimento_config (id) VALUES (true) ON CONFLICT DO NOTHING;
ALTER TABLE public.autoatendimento_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.autoatendimento_config FROM anon, authenticated;
GRANT SELECT ON public.autoatendimento_config TO authenticated;
GRANT SELECT ON public.autoatendimento_config TO service_role;
DROP POLICY IF EXISTS "autoatendimento_config leitura" ON public.autoatendimento_config;
CREATE POLICY "autoatendimento_config leitura" ON public.autoatendimento_config FOR SELECT TO authenticated
  USING (public.is_staff((SELECT auth.uid())) AND public.has_permission((SELECT auth.uid()), 'whatsapp.read'));

CREATE OR REPLACE FUNCTION public.autoatendimento_config_salvar(p_estado text, p_numeros text[])
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_antes text;
  v_numeros text[];
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_permission(auth.uid(), 'whatsapp.manage') THEN
    RAISE EXCEPTION 'Mudar a chave do autoatendimento exige a permissão de gerenciar o WhatsApp.' USING ERRCODE = '42501';
  END IF;
  IF p_estado IS NULL OR p_estado NOT IN ('desligada', 'teste', 'ligada') THEN RAISE EXCEPTION 'Estado inválido.' USING ERRCODE = '22023'; END IF;
  SELECT coalesce(array_agg(DISTINCT n ORDER BY n), '{}') INTO v_numeros
    FROM (SELECT public.normalize_whatsapp_phone(x) n FROM unnest(coalesce(p_numeros, '{}')) x) q WHERE n ~ '^\d{11}$';
  IF cardinality(v_numeros) <> cardinality(coalesce(p_numeros, '{}')) THEN
    RAISE EXCEPTION 'Um dos números de teste está errado ou repetido. Use DDD e celular.' USING ERRCODE = '22023';
  END IF;
  SELECT estado INTO v_antes FROM public.autoatendimento_config WHERE id FOR UPDATE;
  IF p_estado = 'teste' AND cardinality(v_numeros) = 0 THEN RAISE EXCEPTION 'Informe ao menos um número de teste.' USING ERRCODE = '22023'; END IF;
  IF p_estado = 'ligada' AND v_antes = 'desligada' THEN RAISE EXCEPTION 'Teste primeiro com um número da equipe, depois ligue para os clientes.' USING ERRCODE = '22023'; END IF;
  UPDATE public.autoatendimento_config
     SET estado = p_estado, numeros_teste = v_numeros, atualizado_por = auth.uid(), atualizado_em = now() WHERE id;
  -- Desligar também segura o que ainda não saiu.
  IF p_estado = 'desligada' THEN
    UPDATE public.whatsapp_fila_envio SET status = 'cancelado', erro = 'autoatendimento desligado'
     WHERE status = 'pendente' AND payload ->> 'autoatendimento' = 'true';
  END IF;
  RETURN jsonb_build_object('estado', p_estado, 'numeros_teste', to_jsonb(v_numeros));
END $function$;
REVOKE ALL ON FUNCTION public.autoatendimento_config_salvar(text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.autoatendimento_config_salvar(text, text[]) TO authenticated;

------------------------------------------------------------ 3) a conversa
CREATE TABLE IF NOT EXISTS public.autoatendimento_conversas (
  conversa_id uuid PRIMARY KEY REFERENCES public.whatsapp_conversas(id) ON DELETE CASCADE,
  estado jsonb NOT NULL,
  versao integer NOT NULL DEFAULT 1,
  ultima_mensagem_id uuid,
  terminou_em timestamptz,
  orcamento_id uuid REFERENCES public.orcamentos(id) ON DELETE SET NULL,
  falha text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS autoatendimento_conversas_orcamento ON public.autoatendimento_conversas (orcamento_id);
ALTER TABLE public.autoatendimento_conversas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.autoatendimento_conversas FROM anon, authenticated;
GRANT SELECT ON public.autoatendimento_conversas TO authenticated;
GRANT SELECT, UPDATE ON public.autoatendimento_conversas TO service_role;
DROP POLICY IF EXISTS "autoatendimento_conversas leitura" ON public.autoatendimento_conversas;
CREATE POLICY "autoatendimento_conversas leitura" ON public.autoatendimento_conversas FOR SELECT TO authenticated
  USING (public.is_staff((SELECT auth.uid())) AND public.has_permission((SELECT auth.uid()), 'whatsapp.read'));

-- Quem o autoatendimento atende: celular, sem bloqueio, sem ninguém da equipe na conversa. Em teste, só os números da lista,
-- que podem ter histórico com a equipe. Ligada, só conversa em que a equipe nunca respondeu.
CREATE OR REPLACE FUNCTION public.autoatendimento_cobre(p_conversa_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.whatsapp_conversas c CROSS JOIN public.autoatendimento_config g
     WHERE c.id = p_conversa_id
       AND c.telefone !~* '(-group|@g\.us)'
       AND c.telefone_normalizado ~ '^\d{2}9\d{8}$'
       AND c.modo = 'auto' AND c.responsavel_id IS NULL AND c.atribuido_para IS NULL AND c.status <> 'arquivada'
       AND NOT public._triagem_bloqueado(c.id)
       AND CASE g.estado WHEN 'teste' THEN c.telefone_normalizado = ANY (g.numeros_teste)
                         WHEN 'ligada' THEN NOT public._triagem_humano_na_conversa(c.id)
                         ELSE false END)
$function$;

CREATE OR REPLACE FUNCTION public.autoatendimento_gravar(p_conversa_id uuid, p_mensagem_id uuid, p_versao integer, p_estado jsonb, p_falas text[], p_fim text)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  c public.whatsapp_conversas%ROWTYPE;
  a public.autoatendimento_conversas%ROWTYPE;
  v_fala text;
  v_msg uuid;
  v_n integer := 0;
BEGIN
  SELECT * INTO c FROM public.whatsapp_conversas WHERE id = p_conversa_id FOR UPDATE;
  IF NOT FOUND OR NOT public.autoatendimento_cobre(p_conversa_id) THEN RETURN false; END IF;
  SELECT * INTO a FROM public.autoatendimento_conversas WHERE conversa_id = p_conversa_id FOR UPDATE;
  -- Duas mensagens ao mesmo tempo, ou o mesmo aviso de novo: só a primeira anda.
  IF coalesce(a.versao, 0) <> p_versao OR a.ultima_mensagem_id = p_mensagem_id THEN RETURN false; END IF;
  FOREACH v_fala IN ARRAY coalesce(p_falas, '{}') LOOP
    IF v_fala ~* 'r\s?\$|\mreais\M|desconto|%' THEN
      RAISE EXCEPTION 'fala_com_valor' USING HINT = 'O autoatendimento não diz valor: o orçamento prévio sai depois da aprovação.';
    END IF;
  END LOOP;
  INSERT INTO public.autoatendimento_conversas AS x (conversa_id, estado, versao, ultima_mensagem_id, terminou_em)
  VALUES (p_conversa_id, p_estado, 1, p_mensagem_id, CASE WHEN p_fim IS NOT NULL THEN now() END)
  ON CONFLICT (conversa_id) DO UPDATE SET estado = excluded.estado, versao = x.versao + 1, ultima_mensagem_id = excluded.ultima_mensagem_id,
      terminou_em = excluded.terminou_em, falha = NULL, updated_at = now(),
      orcamento_id = CASE WHEN x.terminou_em IS NULL THEN x.orcamento_id END;
  FOREACH v_fala IN ARRAY coalesce(p_falas, '{}') LOOP
    v_n := v_n + 1;
    INSERT INTO public.whatsapp_mensagens (conversa_id, instancia_id, direcao, tipo, status, texto, cliente_id, os_id, enviada_por, origem, payload)
    VALUES (c.id, c.instancia_id, 'saida', 'texto', 'pendente', left(v_fala, 4096), c.cliente_id, c.os_id, NULL, 'automacao', '{"autoatendimento": true}')
    RETURNING id INTO v_msg;
    INSERT INTO public.whatsapp_fila_envio (conversa_id, mensagem_id, payload, status, idempotency_key)
    VALUES (c.id, v_msg, jsonb_build_object('tipo', 'texto', 'texto', left(v_fala, 4096), 'autoatendimento', true), 'pendente',
            'auto:autoatendimento:' || p_mensagem_id::text || ':' || v_n);
    UPDATE public.whatsapp_conversas SET ultima_mensagem = left(v_fala, 500), ultima_mensagem_at = now() WHERE id = c.id;
  END LOOP;
  IF p_fim IS NOT NULL THEN PERFORM public.whatsapp_ia_transferir(p_conversa_id, 'Autoatendimento: ' || p_fim); END IF;
  RETURN true;
END $function$;
REVOKE ALL ON FUNCTION public.autoatendimento_cobre(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.autoatendimento_gravar(uuid, uuid, integer, jsonb, text[], text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.autoatendimento_cobre(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.autoatendimento_gravar(uuid, uuid, integer, jsonb, text[], text) TO service_role;

DO $confere$
BEGIN
  IF (SELECT estado FROM public.autoatendimento_config WHERE id) <> 'desligada' THEN RAISE EXCEPTION 'o autoatendimento tem de nascer desligado'; END IF;
  IF EXISTS (SELECT 1 FROM public.orcamentos WHERE exige_aprovacao_interna) THEN RAISE EXCEPTION 'nenhum orçamento antigo pode passar a exigir aprovação'; END IF;
  IF has_function_privilege('authenticated', 'public.autoatendimento_gravar(uuid,uuid,integer,jsonb,text[],text)', 'EXECUTE') THEN RAISE EXCEPTION 'permissão maior do que devia'; END IF;
END $confere$;

COMMIT;

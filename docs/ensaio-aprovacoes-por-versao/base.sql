-- Banco de ensaio LOCAL: o mínimo do banco vivo para as migrações de 16/12/2026.
-- Tabelas com as colunas lidas do banco vivo (information_schema, 16/12/2026) e funções com o texto vivo
-- (pg_get_functiondef). Nada aqui vai para produção.
\set ON_ERROR_STOP on
CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$ BEGIN
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
-- Como no Supabase: anon e authenticated ganham EXECUTE nas funções novas pelos privilégios padrão do schema.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

CREATE TYPE public.status_orcamento AS ENUM ('rascunho','enviado','aprovado','rejeitado','expirado','convertido');
CREATE TYPE public.app_role AS ENUM ('admin','gestor','financeiro','vendedor','designer','operador','estoque','instalador','cliente','parceiro');

CREATE TABLE public.usuarios (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text NOT NULL, ativo boolean NOT NULL DEFAULT true);
CREATE TABLE public.user_roles (user_id uuid NOT NULL REFERENCES public.usuarios(id), role public.app_role NOT NULL);
CREATE TABLE public.perfil_permissoes (perfil text NOT NULL, permissao text NOT NULL);
CREATE TABLE public.permissoes_excecoes (usuario_id uuid NOT NULL, permissao text NOT NULL, concede boolean NOT NULL, expira_em timestamptz);
CREATE TABLE public.clientes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text, whatsapp_principal text, telefone text);
CREATE TABLE public.ordens_servico (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), numero int, cliente_id uuid, orcamento_id uuid);
CREATE TABLE public.orcamentos_3d (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), orcamento_id uuid, cliente_id uuid, os_id uuid, embutido boolean);
CREATE TABLE public.whatsapp_mensagens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), status text, enviado_em timestamptz);
CREATE TABLE public.notificacoes_fila (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), canal text, destinatario text, cliente_id uuid, evento text,
  entidade text, entidade_id uuid, template text, variaveis jsonb, idempotency_key text UNIQUE);
CREATE SEQUENCE public.orcamentos_numero_seq START 200;

-- orcamentos: as 55 colunas do banco vivo
CREATE TABLE public.orcamentos (
id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
numero integer NOT NULL DEFAULT nextval('orcamentos_numero_seq'::regclass),
cliente_id uuid, vendedor_id uuid,
status status_orcamento NOT NULL DEFAULT 'rascunho'::status_orcamento,
titulo text NOT NULL, descricao text,
validade_dias integer NOT NULL DEFAULT 7,
desconto_percentual numeric(5,2) NOT NULL DEFAULT 0,
valor_subtotal numeric(12,2) NOT NULL DEFAULT 0,
valor_total numeric(12,2) NOT NULL DEFAULT 0,
custo_estimado numeric(12,2) NOT NULL DEFAULT 0,
margem_estimada numeric(5,2), observacoes text,
enviado_em timestamp with time zone, aprovado_em timestamp with time zone,
os_id uuid, created_by uuid,
created_at timestamp with time zone NOT NULL DEFAULT now(),
updated_at timestamp with time zone NOT NULL DEFAULT now(),
lead_id uuid, contato_id uuid, conversa_id uuid, prazo date, briefing text,
condicao_pagamento jsonb NOT NULL DEFAULT '{"parcelas": 1}'::jsonb,
endereco_entrega jsonb,
precisa_entrega boolean NOT NULL DEFAULT false,
precisa_instalacao boolean NOT NULL DEFAULT false,
observacao_interna text, observacao_cliente text,
versao_aprovada_id uuid,
contato_nome text, contato_telefone text, contato_email text,
data_inicio date, data_entrega_prometida date,
aprovado_por_nome text, aprovado_ip text, token_publico text,
desconto_modo text NOT NULL DEFAULT 'valor'::text,
desconto_informado numeric(12,2) NOT NULL DEFAULT 0,
desconto_valor numeric(12,2) NOT NULL DEFAULT 0,
desconto_aprovado_por uuid, desconto_aprovado_em timestamp with time zone,
desconto_aprovado_subtotal numeric(12,2), desconto_aprovado_valor numeric(12,2),
preco_modo text NOT NULL DEFAULT 'cliente_final'::text,
preco_parceiro_confirmado_por uuid, preco_parceiro_confirmado_em timestamp with time zone,
prazo_tipo text NOT NULL DEFAULT 'normal'::text,
visualizado_em timestamp with time zone,
visualizacoes integer NOT NULL DEFAULT 0,
sem_os_motivo text, etapa_comercial text);

-- orcamento_itens: as 34 colunas do banco vivo (as três áreas são colunas geradas)
CREATE TABLE public.orcamento_itens (
id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
orcamento_id uuid NOT NULL REFERENCES public.orcamentos(id) ON DELETE CASCADE,
descricao text NOT NULL,
quantidade numeric(12,2) NOT NULL DEFAULT 1,
unidade text NOT NULL DEFAULT 'un'::text,
valor_unitario numeric(12,2) NOT NULL DEFAULT 0,
custo_unitario numeric(12,2) NOT NULL DEFAULT 0,
valor_total numeric(12,2) NOT NULL DEFAULT 0,
ordem integer NOT NULL DEFAULT 0,
created_at timestamp with time zone NOT NULL DEFAULT now(),
produto_id uuid,
desconto numeric(12,2) NOT NULL DEFAULT 0,
custo_previsto numeric(12,2) NOT NULL DEFAULT 0,
margem_prevista numeric(8,4),
parametros jsonb NOT NULL DEFAULT '{}'::jsonb,
produto_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
origem_calculo text, largura numeric(10,3), altura numeric(10,3), acabamento text, preco_m2 numeric(12,2), arquivo_id uuid,
area_unitaria numeric(14,3) GENERATED ALWAYS AS (CASE WHEN ((COALESCE(largura, 0) > 0) AND (COALESCE(altura, 0) > 0)) THEN round((largura * altura), 3) ELSE NULL::numeric END) STORED,
area_total numeric(14,3) GENERATED ALWAYS AS (CASE WHEN ((COALESCE(largura, 0) > 0) AND (COALESCE(altura, 0) > 0)) THEN round(((largura * altura) * GREATEST(COALESCE(quantidade, 1), 1)), 3) ELSE NULL::numeric END) STORED,
area_minima numeric(10,3),
area_cobrada numeric(14,3) GENERATED ALWAYS AS (CASE WHEN ((COALESCE(largura, 0) > 0) AND (COALESCE(altura, 0) > 0)) THEN round((GREATEST(round((largura * altura), 3), COALESCE(area_minima, 0)) * GREATEST(COALESCE(quantidade, 1), 1)), 3) ELSE NULL::numeric END) STORED,
tipo_produto text, especificacao text,
respostas jsonb NOT NULL DEFAULT '[]'::jsonb,
gerado_por_item_id uuid,
materiais_por_formula jsonb NOT NULL DEFAULT '[]'::jsonb,
custo_formulas numeric NOT NULL DEFAULT 0,
instala_item_id uuid, custo_origem text);

CREATE TABLE public.orcamento_versoes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  orcamento_id uuid NOT NULL REFERENCES public.orcamentos(id) ON DELETE CASCADE,
  numero_versao integer NOT NULL, status text NOT NULL DEFAULT 'rascunho'::text, snapshot jsonb NOT NULL,
  valor_total numeric NOT NULL DEFAULT 0, pdf_url text, canal text, destinatario text,
  enviada_em timestamptz, aprovada_em timestamptz,
  aprovado_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  created_by uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (orcamento_id, numero_versao));
CREATE TABLE public.orcamento_versao_itens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  versao_id uuid REFERENCES public.orcamento_versoes(id) ON DELETE CASCADE,
  orcamento_item_id uuid REFERENCES public.orcamento_itens(id) ON DELETE SET NULL, snapshot jsonb, ordem int);
ALTER TABLE public.orcamento_versoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orcamento_versao_itens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.orcamento_versoes, public.orcamento_versao_itens FROM anon, authenticated;
GRANT SELECT ON public.orcamento_versoes, public.orcamento_versao_itens TO authenticated;

CREATE TABLE public.eventos_negocio (id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY, entidade text NOT NULL, entidade_id uuid NOT NULL,
  os_id uuid, cliente_id uuid, tipo text NOT NULL, titulo text NOT NULL, descricao text, dados_anteriores jsonb, dados_posteriores jsonb,
  usuario_id uuid, origem text NOT NULL DEFAULT 'sistema'::text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.documentos_enviados (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text, referencia_id uuid, canal text,
  enviado_por uuid, mensagem_id uuid, documento_id uuid, created_at timestamptz NOT NULL DEFAULT now());

-- Funções de permissão (texto vivo)
CREATE OR REPLACE FUNCTION public.usuario_desativado(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE AS
$$ SELECT EXISTS (SELECT 1 FROM public.usuarios u WHERE u.id = _user_id AND u.ativo IS false) $$;
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  select not exists (select 1 from public.usuarios u where u.id = _user_id and u.ativo is false)
     and coalesce(
           (select e.concede from public.permissoes_excecoes e
             where e.usuario_id = _user_id and e.permissao = _permission and (e.expira_em is null or e.expira_em > now())
               and not exists (select 1 from public.user_roles a where a.user_id = _user_id and a.role = 'admin'::public.app_role)),
           exists (select 1 from public.user_roles ur join public.perfil_permissoes pp on pp.perfil = ur.role::text and pp.permissao = _permission
                    where ur.user_id = _user_id))
$f$;
CREATE OR REPLACE FUNCTION public.require_permission(_permission text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado'; END IF;
  IF NOT public.has_permission(v_uid, _permission) THEN RAISE EXCEPTION 'Permissão necessária: %', _permission; END IF;
  RETURN v_uid;
END; $f$;
CREATE OR REPLACE FUNCTION public.can_see_financials(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$f$ SELECT public.has_permission(_user_id, 'financeiro.read') $f$;
CREATE OR REPLACE FUNCTION public.can_see_prices(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$f$ SELECT public.has_permission(_user_id, 'precos.read') OR public.can_see_financials(_user_id) $f$;
CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  select exists (select 1 from public.user_roles where user_id = _user_id
      and role in ('admin','gestor','financeiro','vendedor','designer','operador','estoque','instalador')) and not public.usuario_desativado(_user_id)
$f$;
CREATE POLICY "orc_versoes: le quem ve preco" ON public.orcamento_versoes FOR SELECT USING (public.can_see_prices((SELECT auth.uid())));
CREATE POLICY "orc_versoes_itens: le quem ve preco" ON public.orcamento_versao_itens FOR SELECT USING (public.can_see_prices((SELECT auth.uid())));

CREATE OR REPLACE FUNCTION public.normalize_whatsapp_phone(p text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT regexp_replace(coalesce(p,''), '\D', '', 'g') $$;

-- ============ Texto vivo (pg_get_functiondef, 16/12/2026) ============
CREATE OR REPLACE FUNCTION public.enfileirar_notificacao(p_canal text, p_destinatario text, p_cliente_id uuid, p_evento text, p_entidade text, p_entidade_id uuid, p_template text, p_variaveis jsonb, p_idempotency_key text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_id uuid; v_destino text;
BEGIN
  v_destino := CASE WHEN p_canal='whatsapp' AND btrim(p_destinatario) ~ '^\d{10,}-group$' THEN btrim(p_destinatario)
                    WHEN p_canal='whatsapp' THEN public.normalize_whatsapp_phone(p_destinatario)
                    ELSE lower(nullif(btrim(p_destinatario),'')) END;
  IF v_destino IS NULL OR v_destino = '' THEN RETURN NULL; END IF;
  INSERT INTO public.notificacoes_fila (canal, destinatario, cliente_id, evento, entidade,
    entidade_id, template, variaveis, idempotency_key)
  VALUES (p_canal, v_destino, p_cliente_id, p_evento, p_entidade, p_entidade_id,
    p_template, COALESCE(p_variaveis,'{}'::jsonb), p_idempotency_key)
  ON CONFLICT (idempotency_key) DO NOTHING RETURNING id INTO v_id;
  RETURN v_id;
END $function$;

CREATE OR REPLACE FUNCTION public.jsonb_sem_custo(p_json jsonb)
 RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN jsonb_typeof(p_json) = 'object'
           THEN p_json - coalesce((SELECT array_agg(k) FROM jsonb_object_keys(p_json) AS k
                                    WHERE k ~* '(custo|margem|lucro|markup|divergencia)'), ARRAY[]::text[])
           ELSE p_json END
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_itens_para_versao(p_orcamento uuid)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT coalesce(jsonb_agg(
           (x.j - ARRAY['parametros', 'produto_snapshot', 'materiais_por_formula'])
             - coalesce((SELECT array_agg(k) FROM jsonb_object_keys(x.j) AS k WHERE k ~ '^(custos?|margem|lucro|markup|divergencia)(_|$)'), ARRAY[]::text[])
           ORDER BY i.ordem, i.id), '[]'::jsonb)
    FROM public.orcamento_itens i
   CROSS JOIN LATERAL (SELECT to_jsonb(i) AS j) x
   WHERE i.orcamento_id = p_orcamento
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_hash_atual(p_orcamento uuid)
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT md5(public.orcamento_itens_para_versao(p_orcamento)::text || '|' || coalesce(
           (SELECT o.valor_total::text FROM public.orcamentos o WHERE o.id = p_orcamento), '0'))
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_retrato_diferencas(p_guardado jsonb, p_vivo jsonb)
 RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$
  WITH
  gi AS (
    SELECT x AS item, x ->> 'id' AS id
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_guardado -> 'itens') = 'array' THEN p_guardado -> 'itens' ELSE '[]'::jsonb END) AS x
     WHERE jsonb_typeof(x) = 'object'
  ),
  vi AS (
    SELECT x AS item, x ->> 'id' AS id
      FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_vivo -> 'itens') = 'array' THEN p_vivo -> 'itens' ELSE '[]'::jsonb END) AS x
     WHERE jsonb_typeof(x) = 'object'
  ),
  cego AS (
    SELECT (NOT EXISTS (SELECT 1 FROM gi))
           AND coalesce(CASE WHEN jsonb_typeof(p_guardado #> '{orcamento,valor_total}') = 'number'
                             THEN (p_guardado #>> '{orcamento,valor_total}')::numeric END, 0) > 0 AS sem_itens
  ),
  tirados AS (
    SELECT gi.id FROM gi, cego
     WHERE NOT cego.sem_itens AND NOT EXISTS (SELECT 1 FROM vi WHERE vi.id = gi.id)
  ),
  novos AS (
    SELECT vi.id FROM vi, cego
     WHERE NOT cego.sem_itens AND NOT EXISTS (SELECT 1 FROM gi WHERE gi.id = vi.id)
  ),
  mudados AS (
    SELECT gi.id, array_agg(kv.key ORDER BY kv.key) AS campos
      FROM gi
      JOIN vi ON vi.id = gi.id
     CROSS JOIN LATERAL jsonb_each(gi.item) AS kv(key, value)
     WHERE kv.key <> ALL (ARRAY['id', 'orcamento_id', 'created_at', 'arquivo_id'])
       AND vi.item ? kv.key
       AND kv.value IS DISTINCT FROM (vi.item -> kv.key)
     GROUP BY gi.id
  ),
  cab AS (
    SELECT p_guardado -> 'orcamento' AS ant, p_vivo -> 'orcamento' AS dep
  ),
  termos AS (
    SELECT r.chave
      FROM cab
     CROSS JOIN unnest(ARRAY['cliente_id', 'validade_dias', 'prazo', 'prazo_tipo', 'data_entrega_prometida', 'preco_modo',
                             'desconto_modo', 'desconto_informado', 'desconto_percentual', 'desconto_valor',
                             'precisa_entrega', 'precisa_instalacao', 'titulo', 'observacao_cliente']) AS r(chave)
     CROSS JOIN LATERAL (SELECT cab.ant -> r.chave AS antes, cab.dep -> r.chave AS depois) x
     WHERE (cab.ant ? r.chave) AND (cab.dep ? r.chave)
       AND x.antes IS DISTINCT FROM x.depois
       AND NOT (x.antes IS NULL OR x.antes IN ('null'::jsonb, '""'::jsonb, '{}'::jsonb, '[]'::jsonb)
                OR (jsonb_typeof(x.antes) = 'string' AND btrim(x.antes #>> '{}') = ''))
    UNION ALL
    SELECT 'condicao_pagamento.' || r.chave
      FROM cab
     CROSS JOIN unnest(ARRAY['forma', 'bandeira', 'modelo', 'entrada_pct', 'entrada_valor', 'parcelas', 'intervalo_dias', 'primeiro_vencimento']) AS r(chave)
     CROSS JOIN LATERAL (SELECT cab.ant -> 'condicao_pagamento' -> r.chave AS antes, cab.dep -> 'condicao_pagamento' -> r.chave AS depois) x
     WHERE jsonb_typeof(cab.ant -> 'condicao_pagamento') = 'object' AND jsonb_typeof(cab.dep -> 'condicao_pagamento') = 'object'
       AND (cab.ant -> 'condicao_pagamento') ? r.chave AND (cab.dep -> 'condicao_pagamento') ? r.chave
       AND x.antes IS DISTINCT FROM x.depois
       AND NOT (x.antes IS NULL OR x.antes IN ('null'::jsonb, '""'::jsonb, '{}'::jsonb, '[]'::jsonb)
                OR (jsonb_typeof(x.antes) = 'string' AND btrim(x.antes #>> '{}') = ''))
  )
  SELECT jsonb_build_object(
    'mudou', EXISTS (SELECT 1 FROM tirados) OR EXISTS (SELECT 1 FROM novos) OR EXISTS (SELECT 1 FROM mudados),
    'itens_novos', (SELECT count(*) FROM novos),
    'itens_tirados', (SELECT count(*) FROM tirados),
    'itens_mudados', (SELECT count(*) FROM mudados),
    'campos', (SELECT coalesce(jsonb_agg(DISTINCT c ORDER BY c), '[]'::jsonb) FROM mudados, unnest(mudados.campos) AS c),
    'termos', (SELECT coalesce(jsonb_agg(DISTINCT t.chave ORDER BY t.chave), '[]'::jsonb) FROM termos t),
    'retrato_sem_itens', (SELECT sem_itens FROM cego)
  )
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_congelar_versao(p_orc public.orcamentos, p_aprovando boolean, p_uid uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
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
    INSERT INTO public.orcamento_versoes (orcamento_id, numero_versao, status, snapshot, valor_total, enviada_em, aprovada_em, aprovado_por, created_by)
    VALUES (p_orc.id, coalesce(v_ultima.numero_versao, 0) + 1, CASE WHEN p_aprovando THEN 'aprovada' ELSE 'enviada' END,
            jsonb_build_object('hash', v_hash, 'orcamento', public.jsonb_sem_custo(to_jsonb(p_orc) - 'token_publico' - 'aprovado_ip'), 'itens', v_itens),
            p_orc.valor_total, CASE WHEN NOT p_aprovando THEN now() END, CASE WHEN p_aprovando THEN now() END, CASE WHEN p_aprovando THEN p_uid END, p_uid)
    RETURNING id INTO v_id;
    INSERT INTO public.orcamento_versao_itens (versao_id, orcamento_item_id, snapshot, ordem)
    SELECT v_id, (e->>'id')::uuid, e, (e->>'ordem')::int FROM jsonb_array_elements(v_itens) e;
  END IF;
  RETURN v_id;
END $function$;

CREATE OR REPLACE FUNCTION public.tg_orcamento_congela_versao()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_aprovando boolean := NEW.status::text = 'aprovado';
  v_id uuid;
BEGIN
  v_id := public.orcamento_congelar_versao(NEW, v_aprovando, auth.uid());
  IF v_aprovando THEN NEW.versao_aprovada_id := v_id; END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.orcamento_diferenca_da_versao(p_orcamento uuid)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_ultima public.orcamento_versoes%ROWTYPE; v_atual numeric; v_dif jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.can_see_prices(v_uid) THEN RETURN jsonb_build_object('tem_versao', false); END IF;
  SELECT * INTO v_ultima FROM public.orcamento_versoes WHERE orcamento_id = p_orcamento ORDER BY numero_versao DESC LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('tem_versao', false); END IF;
  SELECT valor_total INTO v_atual FROM public.orcamentos WHERE id = p_orcamento;
  v_dif := public.orcamento_retrato_diferencas(v_ultima.snapshot, jsonb_build_object(
    'orcamento', (SELECT public.jsonb_sem_custo(to_jsonb(o) - 'token_publico' - 'aprovado_ip') FROM public.orcamentos o WHERE o.id = p_orcamento),
    'itens', public.orcamento_itens_para_versao(p_orcamento)));
  RETURN jsonb_build_object('tem_versao', true, 'numero', v_ultima.numero_versao, 'status', v_ultima.status,
    'retroativa', coalesce((v_ultima.snapshot->>'retroativa')::boolean, false),
    'valor_da_versao', v_ultima.valor_total, 'valor_atual', v_atual,
    'enviada_em', v_ultima.enviada_em, 'aprovada_em', v_ultima.aprovada_em,
    'mudou', (v_ultima.valor_total IS DISTINCT FROM v_atual) OR coalesce((v_dif->>'mudou')::boolean, true),
    'o_que_mudou', v_dif,
    'valor_mudou', v_ultima.valor_total IS DISTINCT FROM v_atual);
END $function$;

CREATE OR REPLACE FUNCTION public.aprovar_orcamento(p_orcamento_id uuid, p_versao_id uuid DEFAULT NULL::uuid, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid UUID; v_versao UUID; v_orc public.orcamentos%ROWTYPE;
BEGIN
  v_uid := public.require_permission('orcamentos.approve');
  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Orçamento não encontrado'; END IF;
  IF v_orc.status::text = 'aprovado' THEN
    RETURN jsonb_build_object('orcamento_id', p_orcamento_id, 'versao_id', v_orc.versao_aprovada_id, 'ja_aprovado', true);
  END IF;
  IF v_orc.os_id IS NOT NULL OR v_orc.status::text = 'convertido' THEN
    RAISE EXCEPTION 'Este orçamento já virou ordem de serviço e não pode ser aprovado de novo.' USING DETAIL = 'tem_os';
  END IF;
  IF v_orc.status::text <> 'enviado' THEN
    RAISE EXCEPTION 'Só um orçamento enviado ao cliente pode ser aprovado. Este está como %.',
      CASE v_orc.status::text WHEN 'rejeitado' THEN 'recusado' ELSE v_orc.status::text END USING DETAIL = 'origem_invalida';
  END IF;
  v_versao := p_versao_id;
  IF v_versao IS NULL THEN SELECT id INTO v_versao FROM public.orcamento_versoes WHERE orcamento_id=p_orcamento_id ORDER BY numero_versao DESC LIMIT 1; END IF;
  IF v_versao IS NULL THEN
    INSERT INTO public.orcamento_versoes(orcamento_id, numero_versao, status, snapshot, valor_total, aprovada_em, aprovado_por, created_by)
    VALUES (p_orcamento_id, 1, 'aprovada', public.jsonb_sem_custo(to_jsonb(v_orc) - 'token_publico' - 'aprovado_ip'), v_orc.valor_total, now(), v_uid, v_uid) RETURNING id INTO v_versao;
  ELSE UPDATE public.orcamento_versoes SET status='aprovada', aprovada_em=COALESCE(aprovada_em, now()), aprovado_por=COALESCE(aprovado_por, v_uid) WHERE id=v_versao; END IF;
  UPDATE public.orcamentos SET status='aprovado', aprovado_em=COALESCE(aprovado_em, now()), versao_aprovada_id=v_versao WHERE id=p_orcamento_id;
  INSERT INTO public.eventos_negocio(entidade, entidade_id, cliente_id, tipo, titulo, descricao, usuario_id) VALUES ('orcamento', p_orcamento_id, v_orc.cliente_id, 'orcamento_aprovado', 'Orçamento aprovado', p_observacao, v_uid);
  RETURN jsonb_build_object('orcamento_id', p_orcamento_id, 'versao_id', v_versao);
END; $function$;

CREATE OR REPLACE FUNCTION public.renovar_orcamento_vencido(p_orcamento_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid;
  v_orc public.orcamentos%ROWTYPE;
  v_anterior text;
  v_versao uuid;
  v_vencido boolean;
BEGIN
  PERFORM public.require_permission('orcamentos.create');
  v_uid := public.require_permission('orcamentos.send');
  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orçamento não encontrado.' USING DETAIL = 'nao_encontrado';
  END IF;
  v_anterior := v_orc.status::text;
  IF v_orc.os_id IS NOT NULL OR v_anterior = 'convertido' THEN
    RAISE EXCEPTION 'Este orçamento já virou ordem de serviço e não pode ser renovado.' USING DETAIL = 'tem_os';
  END IF;
  IF v_anterior NOT IN ('expirado', 'enviado') THEN
    RAISE EXCEPTION 'Só um orçamento expirado ou enviado e vencido pode ser renovado. Este está como %.',
      CASE v_anterior WHEN 'rejeitado' THEN 'recusado' ELSE v_anterior END USING DETAIL = 'origem_invalida';
  END IF;
  v_vencido := coalesce(v_orc.validade_dias, 0) > 0
           AND (now() AT TIME ZONE 'America/Sao_Paulo')::date
               > (coalesce(v_orc.enviado_em, v_orc.created_at) AT TIME ZONE 'America/Sao_Paulo')::date + v_orc.validade_dias;
  IF v_anterior = 'enviado' AND NOT v_vencido THEN
    RAISE EXCEPTION 'Este orçamento ainda está dentro da validade, não precisa renovar.' USING DETAIL = 'ainda_valido';
  END IF;
  IF v_anterior = 'expirado' AND v_orc.enviado_em IS NULL
     AND NOT EXISTS (SELECT 1 FROM public.documentos_enviados d WHERE d.tipo = 'orcamento' AND d.referencia_id = p_orcamento_id) THEN
    RAISE EXCEPTION 'Este orçamento nunca foi enviado ao cliente, então não há o que renovar. Envie pelo botão Enviar.' USING DETAIL = 'nunca_enviado';
  END IF;
  IF NOT (coalesce(v_orc.valor_total, 0) > 0) THEN
    RAISE EXCEPTION 'Orçamento sem valor não pode ser reenviado. Preencha os itens antes.' USING DETAIL = 'sem_valor';
  END IF;

  UPDATE public.orcamentos SET status = 'enviado', enviado_em = now() WHERE id = p_orcamento_id;
  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id;
  v_versao := public.orcamento_congelar_versao(v_orc, false, v_uid);
  INSERT INTO public.eventos_negocio (entidade, entidade_id, cliente_id, tipo, titulo, descricao, usuario_id)
  VALUES ('orcamento', p_orcamento_id, v_orc.cliente_id, 'orcamento_renovado', 'Validade renovada',
          'Voltou para enviado com a validade contando de novo. Estava como ' || CASE v_anterior WHEN 'expirado' THEN 'expirado' ELSE 'enviado e vencido' END || '.', v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'orcamento_id', p_orcamento_id,
    'status', 'enviado',
    'status_anterior', v_anterior,
    'enviado_em', v_orc.enviado_em,
    'valido_ate', (v_orc.enviado_em AT TIME ZONE 'America/Sao_Paulo')::date + v_orc.validade_dias,
    'versao_id', v_versao);
END
$function$;

CREATE OR REPLACE FUNCTION public.orcamento_transicao_permitida(p_de text, p_para text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $f$
  SELECT p_de IS NOT DISTINCT FROM p_para
      OR (p_de, p_para) IN (
           ('rascunho', 'enviado'),
           ('enviado',  'aprovado'),
           ('enviado',  'rejeitado'),
           ('enviado',  'expirado'),
           ('expirado', 'enviado'),
           ('aprovado', 'convertido')
         );
$f$;

CREATE OR REPLACE FUNCTION public.tg_orcamento_transicao_de_status()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.orcamento_transicao_permitida(OLD.status::text, NEW.status::text) THEN
    RAISE EXCEPTION 'Este orçamento não pode mudar de % para %.', OLD.status::text, NEW.status::text
      USING ERRCODE = 'OR001',
            DETAIL = 'transicao_invalida',
            HINT = 'Rascunho vai para enviado. Enviado vai para aprovado, rejeitado ou expirado. Expirado volta para enviado ao renovar. Aprovado vai para convertido.';
  END IF;
  RETURN NEW;
END
$function$;

CREATE OR REPLACE FUNCTION public.tg_orcamento_notificar_cliente()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_cliente public.clientes%ROWTYPE; v_destino text;
BEGIN
  IF NEW.status::text <> 'aprovado' OR OLD.status::text = 'aprovado' THEN RETURN NEW; END IF;
  -- Só o cliente aprovando pelo link público avisa o cliente. A função do link grava o nome de quem aprovou
  -- na mesma atualização do status; a aprovação da equipe (aprovar_orcamento, tela, API) nunca grava esse nome.
  IF NULLIF(btrim(COALESCE(NEW.aprovado_por_nome, '')), '') IS NULL
     OR NEW.aprovado_por_nome IS NOT DISTINCT FROM OLD.aprovado_por_nome THEN RETURN NEW; END IF;
  SELECT * INTO v_cliente FROM public.clientes WHERE id = NEW.cliente_id;
  v_destino := COALESCE(v_cliente.whatsapp_principal, v_cliente.telefone, NEW.contato_telefone);
  PERFORM public.enfileirar_notificacao('whatsapp', v_destino, NEW.cliente_id,
    'orcamento_aprovado', 'orcamento', NEW.id, 'orcamento_aprovado',
    jsonb_build_object('cliente', COALESCE(v_cliente.nome, NEW.contato_nome),
      'orcamento_numero', NEW.numero, 'orcamento_id', NEW.id, 'valor_total', NEW.valor_total),
    'orcamento:' || NEW.id::text || ':aprovado');
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.responder_orcamento_publico(p_token text, p_decisao text, p_nome text, p_observacao text, p_ip text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_orc public.orcamentos%ROWTYPE;
  v_ate date;
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_obs text;
  v_novo text;
BEGIN
  IF p_decisao IS NULL OR p_decisao NOT IN ('aprovado', 'ajuste') THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'decisao_invalida');
  END IF;
  IF p_token IS NULL OR length(p_token) < 10 OR length(btrim(coalesce(p_nome, ''))) < 3 THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'dados_invalidos');
  END IF;
  SELECT * INTO v_orc FROM public.orcamentos WHERE token_publico = p_token FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'nao_encontrado');
  END IF;
  IF v_orc.os_id IS NOT NULL OR v_orc.status::text = 'convertido' THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'ja_virou_pedido', 'status', v_orc.status::text);
  END IF;
  IF v_orc.status::text = 'aprovado' THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'ja_aprovado', 'status', v_orc.status::text);
  END IF;
  IF v_orc.status::text = 'rascunho' THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'nao_liberado', 'status', v_orc.status::text);
  END IF;
  v_ate := (coalesce(v_orc.enviado_em, v_orc.created_at) AT TIME ZONE 'America/Sao_Paulo')::date + coalesce(v_orc.validade_dias, 7);
  IF v_orc.status::text = 'expirado' OR (v_orc.status::text = 'enviado' AND v_hoje > v_ate) THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'vencido', 'status', v_orc.status::text, 'valido_ate', v_ate);
  END IF;
  IF v_orc.status::text <> 'enviado' THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'encerrado', 'status', v_orc.status::text);
  END IF;
  v_obs := v_orc.observacoes;
  IF btrim(coalesce(p_observacao, '')) <> '' THEN
    v_obs := coalesce(v_orc.observacoes || E'\n', '')
          || '[' || to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI:SS') || '] '
          || btrim(p_nome) || ': ' || btrim(p_observacao);
  END IF;
  v_novo := CASE p_decisao WHEN 'aprovado' THEN 'aprovado' ELSE 'rejeitado' END;
  IF v_novo = 'aprovado' THEN
    UPDATE public.orcamentos
       SET status = 'aprovado', aprovado_em = now(), aprovado_por_nome = btrim(p_nome),
           aprovado_ip = p_ip, observacoes = v_obs
     WHERE id = v_orc.id AND status::text = 'enviado';
  ELSE
    UPDATE public.orcamentos SET status = 'rejeitado', observacoes = v_obs
     WHERE id = v_orc.id AND status::text = 'enviado';
  END IF;
  RETURN jsonb_build_object('ok', true, 'codigo', 'ok', 'status', v_novo, 'orcamento_id', v_orc.id);
END
$function$;

CREATE OR REPLACE FUNCTION public.confirmar_envio_documento(p_usuario uuid, p_envio_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_env public.documentos_enviados%ROWTYPE;
  v_msg_status text; v_msg_em timestamptz;
  v_numero text; v_cliente uuid; v_os uuid; v_do text;
  v_status text; v_sem_data boolean;
  v_status_mudou boolean := false; v_gravou_data boolean := false;
  v_orc public.orcamentos%ROWTYPE;
BEGIN
  IF p_usuario IS NULL OR p_envio_id IS NULL THEN RAISE EXCEPTION 'Faltou informar quem confirma ou o envio.'; END IF;
  SELECT * INTO v_env FROM public.documentos_enviados WHERE id = p_envio_id;
  IF NOT FOUND OR v_env.canal <> 'whatsapp_sistema' OR v_env.enviado_por IS DISTINCT FROM p_usuario THEN RAISE EXCEPTION 'Este envio não é seu pelo WhatsApp da gráfica.'; END IF;
  SELECT m.status::text, coalesce(m.enviado_em, now()) INTO v_msg_status, v_msg_em FROM public.whatsapp_mensagens m WHERE m.id = v_env.mensagem_id;
  IF v_msg_status IS NULL OR v_msg_status NOT IN ('enviada', 'entregue', 'lida') THEN RAISE EXCEPTION 'A mensagem ainda não saiu pelo WhatsApp.'; END IF;
  IF v_env.tipo = 'orcamento' THEN
    SELECT o.numero::text, o.cliente_id, o.os_id INTO v_numero, v_cliente, v_os FROM public.orcamentos o WHERE o.id = v_env.referencia_id;
  ELSIF v_env.tipo = 'os' THEN
    SELECT s.numero::text, s.cliente_id, s.id INTO v_numero, v_cliente, v_os FROM public.ordens_servico s WHERE s.id = v_env.referencia_id;
  ELSE
    SELECT coalesce(o.numero::text, upper(left(t.id::text, 8))), t.cliente_id, t.os_id INTO v_numero, v_cliente, v_os FROM public.orcamentos_3d t LEFT JOIN public.orcamentos o ON o.id = t.orcamento_id WHERE t.id = v_env.referencia_id;
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Documento não encontrado.'; END IF;
  v_do := CASE v_env.tipo WHEN 'orcamento' THEN 'do orçamento nº ' WHEN 'os' THEN 'da ordem de serviço nº ' ELSE 'do orçamento 3D nº ' END || v_numero;
  IF v_env.tipo = 'orcamento' THEN
    PERFORM set_config('request.jwt.claim.sub', p_usuario::text, true);
    SELECT o.status::text, o.enviado_em IS NULL INTO v_status, v_sem_data FROM public.orcamentos o WHERE o.id = v_env.referencia_id FOR UPDATE;
    IF v_status = 'rascunho' THEN
      UPDATE public.orcamentos SET status = 'enviado', enviado_em = coalesce(enviado_em, v_msg_em) WHERE id = v_env.referencia_id;
      v_status_mudou := true; v_gravou_data := v_sem_data;
    ELSIF v_status = 'enviado' AND v_sem_data THEN
      UPDATE public.orcamentos SET enviado_em = v_msg_em WHERE id = v_env.referencia_id;
      v_gravou_data := true;
    END IF;
    IF v_status = 'enviado' THEN
      SELECT * INTO v_orc FROM public.orcamentos WHERE id = v_env.referencia_id;
      PERFORM public.orcamento_congelar_versao(v_orc, false, p_usuario);
    END IF;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.eventos_negocio e WHERE e.entidade = v_env.tipo AND e.entidade_id = v_env.referencia_id AND e.tipo = 'documento_enviado_ao_cliente' AND e.dados_posteriores->>'envio_id' = p_envio_id::text) THEN
    INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, cliente_id, tipo, titulo, descricao, dados_posteriores, usuario_id, origem)
    VALUES (v_env.tipo, v_env.referencia_id, v_os, v_cliente, 'documento_enviado_ao_cliente',
      CASE WHEN v_env.documento_id IS NULL THEN 'Link ' ELSE 'PDF ' END || v_do || ' enviado pelo WhatsApp da gráfica', NULL,
      jsonb_build_object('envio_id', p_envio_id, 'mensagem_id', v_env.mensagem_id, 'situacao', v_msg_status), p_usuario, 'sistema');
  END IF;
  RETURN jsonb_build_object('status_mudou', v_status_mudou, 'enviado_em_gravado', v_gravou_data);
END
$function$;

-- Triggers, na mesma ordem do vivo (BEFORE em ordem alfabética: tg_orcamento_transicao..., tg_orcamentos_updated, zz_...)
CREATE TRIGGER tg_orcamento_transicao_de_status BEFORE UPDATE OF status ON public.orcamentos FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_transicao_de_status();
CREATE TRIGGER tg_orcamentos_updated BEFORE UPDATE ON public.orcamentos FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();
CREATE TRIGGER zz_orcamento_congela_versao BEFORE UPDATE OF status ON public.orcamentos FOR EACH ROW
  WHEN (((NEW.status)::text = ANY (ARRAY['enviado'::text, 'aprovado'::text])) AND (OLD.status IS DISTINCT FROM NEW.status))
  EXECUTE FUNCTION public.tg_orcamento_congela_versao();
CREATE TRIGGER tg_orcamento_notificar_cliente AFTER UPDATE OF status ON public.orcamentos FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_notificar_cliente();

-- A função do histórico, com o texto da migração 20261117130000 (md5 vivo 676b8c35c23fc2cdff16aac6465d83fb)
\i supabase/migrations/20261117130000_orcamento_historico_de_versoes.sql

-- ACL como no vivo (lido em 16/12/2026)
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(uuid, text), public.require_permission(text), public.aprovar_orcamento(uuid, uuid, text),
  public.orcamento_diferenca_da_versao(uuid), public.orcamento_historico_de_versoes(uuid), public.renovar_orcamento_vencido(uuid),
  public.can_see_prices(uuid), public.can_see_financials(uuid), public.is_staff(uuid), public.usuario_desativado(uuid) TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orcamentos, public.orcamento_itens TO authenticated;
GRANT SELECT ON public.usuarios, public.eventos_negocio TO authenticated;

-- Conferência: os corpos que importam são os vivos
DO $c$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('aprovar_orcamento', '7450496e16203d717b4abe1687e59571'),
    ('orcamento_congelar_versao', 'f1c960fb85d980cd2e91f08b6a378177'),
    ('tg_orcamento_congela_versao', '16098a54f9fd7b3874894946c7f414ca'),
    ('orcamento_diferenca_da_versao', 'a3adca59f8e56921fb9bb6f5aad79db0'),
    ('orcamento_historico_de_versoes', '676b8c35c23fc2cdff16aac6465d83fb'),
    ('renovar_orcamento_vencido', '0ace1fc5ad3f24e3dafc24464251b8a2'),
    ('tg_orcamento_transicao_de_status', '6fd2641403555597c23577822c6d8340'),
    ('orcamento_transicao_permitida', '346c6dc73f16a5d4adfb33fa6f78bb21'),
    ('tg_orcamento_notificar_cliente', 'f8f046865519aecd647bb88b185965d0'),
    ('orcamento_retrato_diferencas', '7d9a74f6a45f70b18557a3ceee18c8c9'),
    ('orcamento_itens_para_versao', 'bd76241bbbb0151eb18f8ab9d72d03bb'),
    ('responder_orcamento_publico', 'fd8cdb0b9085736f8d63e0965fa9c691'),
    ('confirmar_envio_documento', 'c4509f50c6b41e9131f5a6530969be56')) t(nome, vivo)
  LOOP
    RAISE NOTICE '% md5 igual ao vivo: %', r.nome, (SELECT md5(prosrc) FROM pg_proc WHERE proname = r.nome AND pronamespace = 'public'::regnamespace) = r.vivo;
  END LOOP;
END $c$;

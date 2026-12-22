-- Banco de ensaio LOCAL: o mínimo do banco vivo para a 20261222183000 (pesquisa do pós-venda).
-- Colunas, policies e funções lidas do banco vivo em 22/12/2026. Pessoas e telefones inventados. Nada vai para produção.
\set ON_ERROR_STOP on
SET check_function_bodies = off;
DO $$ BEGIN
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;

CREATE TYPE public.app_role AS ENUM ('admin','gestor','financeiro','vendedor','designer','operador','estoque','instalador','cliente','parceiro');
CREATE TYPE public.whatsapp_mensagem_direcao AS ENUM ('entrada','saida');
CREATE TYPE public.whatsapp_mensagem_tipo AS ENUM ('texto','documento');
CREATE TYPE public.whatsapp_mensagem_status AS ENUM ('recebida','pendente','enviada','entregue','lida','falha');
CREATE TYPE public.whatsapp_conversa_status AS ENUM ('aberta','pendente','resolvida','arquivada');

CREATE TABLE public.usuarios (id uuid PRIMARY KEY, nome text, ativo boolean NOT NULL DEFAULT true);
CREATE TABLE public.user_roles (user_id uuid NOT NULL, role public.app_role NOT NULL);
CREATE TABLE public.perfil_permissoes (perfil text, permissao text);
CREATE TABLE public.permissoes_excecoes (usuario_id uuid, permissao text, concede boolean, expira_em timestamptz);
CREATE TABLE public.clientes (id uuid PRIMARY KEY, nome text, whatsapp_principal text, telefone text, telefone_normalizado text, ativo boolean DEFAULT true);
CREATE TABLE public.ordens_servico (id uuid PRIMARY KEY, numero int, titulo text, cliente_id uuid);
CREATE TABLE public.portal_cliente_acessos (usuario_id uuid, cliente_id uuid, ativo boolean);
CREATE TABLE public.whatsapp_numeros_bloqueados (chave text PRIMARY KEY);
CREATE TABLE public.whatsapp_instancias (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ativa boolean, conectado boolean, status text, created_at timestamptz DEFAULT now());
CREATE TABLE public.whatsapp_conversas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), instancia_id uuid, telefone text, telefone_normalizado text,
  nome_contato text, cliente_id uuid, status public.whatsapp_conversa_status, fila text, modo text, ultima_mensagem text, ultima_mensagem_at timestamptz, nao_lidas int);
CREATE TABLE public.whatsapp_mensagens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversa_id uuid, instancia_id uuid,
  direcao public.whatsapp_mensagem_direcao, tipo public.whatsapp_mensagem_tipo DEFAULT 'texto', status public.whatsapp_mensagem_status DEFAULT 'recebida',
  texto text, cliente_id uuid, os_id uuid, payload jsonb NOT NULL DEFAULT '{}', erro text, enviada_por uuid, enviado_em timestamptz,
  origem text DEFAULT 'humano' CHECK (origem IS NULL OR origem IN ('humano','celular','automacao','ia')));
CREATE TABLE public.whatsapp_fila_envio (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conversa_id uuid, mensagem_id uuid, payload jsonb,
  status text DEFAULT 'pendente', tentativas int DEFAULT 0, idempotency_key text UNIQUE, erro text, created_by uuid);

CREATE TABLE public.pos_venda_pesquisas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  os_id uuid REFERENCES public.ordens_servico(id) ON DELETE CASCADE, cliente_id uuid REFERENCES public.clientes(id),
  tipo text NOT NULL DEFAULT 'satisfacao', status text NOT NULL DEFAULT 'agendada',
  agendada_para timestamptz NOT NULL DEFAULT now() + interval '2 days', enviada_em timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.pos_venda_respostas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pesquisa_id uuid REFERENCES public.pos_venda_pesquisas(id) ON DELETE CASCADE, cliente_id uuid REFERENCES public.clientes(id),
  nota int CHECK (nota >= 0 AND nota <= 10), comentario text,
  nps_classificacao text GENERATED ALWAYS AS (CASE WHEN nota IS NULL THEN NULL WHEN nota >= 9 THEN 'promotor' WHEN nota >= 7 THEN 'neutro' ELSE 'detrator' END) STORED,
  created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX idx_pos_venda_respostas_pesquisa_id ON public.pos_venda_respostas (pesquisa_id);
ALTER TABLE public.pos_venda_pesquisas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pos_venda_respostas ENABLE ROW LEVEL SECURITY;
CREATE POLICY pos_venda_resposta_cliente ON public.pos_venda_respostas FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.portal_cliente_acessos a WHERE a.usuario_id = auth.uid() AND a.cliente_id = pos_venda_respostas.cliente_id AND a.ativo))
  WITH CHECK (EXISTS (SELECT 1 FROM public.portal_cliente_acessos a WHERE a.usuario_id = auth.uid() AND a.cliente_id = pos_venda_respostas.cliente_id AND a.ativo));

-- Funções com o texto vivo (md5 conferido em 22/12/2026)
CREATE OR REPLACE FUNCTION public.has_permission(_user_id uuid, _permission text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select not exists (select 1
                       from public.usuarios u
                      where u.id = _user_id
                        and u.ativo is false)
     and coalesce(
           -- 1. a exceção ativa desta pessoa para esta chave (no máximo uma,
           --    pela chave primária). Não vale para quem tem o papel admin.
           (select e.concede
              from public.permissoes_excecoes e
             where e.usuario_id = _user_id
               and e.permissao = _permission
               and (e.expira_em is null or e.expira_em > now())
               and not exists (select 1
                                 from public.user_roles a
                                where a.user_id = _user_id
                                  and a.role = 'admin'::public.app_role)),
           -- 2. sem exceção ativa: o que os papéis da pessoa dão, como sempre.
           exists (select 1
                     from public.user_roles ur
                     join public.perfil_permissoes pp
                       on pp.perfil = ur.role::text
                      and pp.permissao = _permission
                    where ur.user_id = _user_id))
$function$;

CREATE OR REPLACE FUNCTION public._wa_exigir_resposta(p_usuario uuid)
RETURNS void LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_usuario IS NULL OR NOT public.has_permission(p_usuario, 'whatsapp.reply') THEN
    RAISE EXCEPTION 'Seu perfil não pode alterar conversas do WhatsApp (falta a permissão whatsapp › reply).';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public._wa_chave_numero(p text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $$
  SELECT CASE WHEN length(d) < 10 THEN NULL
              ELSE substr(CASE WHEN length(d) >= 12 AND left(d,2) = '55' THEN substr(d,3) ELSE d END, 1, 2) || right(d, 8) END
  FROM (SELECT regexp_replace(coalesce(p,''), '\D', '', 'g') AS d) s
$$;

CREATE OR REPLACE FUNCTION public.normalize_whatsapp_phone(_phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $function$
  WITH so_digitos AS (
    SELECT NULLIF(regexp_replace(COALESCE(_phone, ''), '[^0-9]', '', 'g'), '') AS d
  ), sem_pais AS (
    SELECT CASE
             WHEN d IS NULL THEN NULL
             WHEN length(d) IN (12, 13) AND left(d, 2) = '55' THEN substring(d FROM 3)
             ELSE d
           END AS d
    FROM so_digitos
  )
  SELECT CASE
           WHEN d IS NULL THEN NULL
           WHEN length(d) = 10 AND substring(d, 3, 1) BETWEEN '6' AND '9'
             THEN substring(d, 1, 2) || '9' || substring(d, 3)
           ELSE d
         END
  FROM sem_pais
$function$;

CREATE OR REPLACE FUNCTION public.ddd_do_brasil(p_ddd text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(p_ddd = ANY (ARRAY[
    '11','12','13','14','15','16','17','18','19','21','22','24','27','28','31','32','33','34','35','37','38',
    '41','42','43','44','45','46','47','48','49','51','53','54','55','61','62','63','64','65','66','67','68','69',
    '71','73','74','75','77','79','81','82','83','84','85','86','87','88','89','91','92','93','94','95','96','97','98','99'
  ]), false);
$function$;

CREATE OR REPLACE FUNCTION public.celular_br_valido(p_chave text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    p_chave ~ '^[0-9]{11}$'
    AND public.ddd_do_brasil(left(p_chave, 2))
    AND substring(p_chave, 3, 1) = '9',
    false);
$function$;

CREATE OR REPLACE FUNCTION public.telefone_estrangeiro(p_telefone text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  SELECT CASE
    WHEN p_telefone IS NULL THEN false
    ELSE btrim(p_telefone) LIKE '+%'
         AND regexp_replace(p_telefone, '[^0-9]', '', 'g') ~ '^[1-9][0-9]{7,14}$'
         AND regexp_replace(p_telefone, '[^0-9]', '', 'g') !~ '^55'
  END;
$function$;

CREATE OR REPLACE FUNCTION public.telefone_recebe_whatsapp(p_telefone text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  -- Celular brasileiro (DDD que existe + 9 + 8 dígitos, na chave sem o 55) ou número de fora escrito com "+" e o código do país.
  SELECT CASE
    WHEN p_telefone IS NULL THEN false
    ELSE public.celular_br_valido(public.normalize_whatsapp_phone(p_telefone))
         OR public.telefone_estrangeiro(p_telefone)
  END;
$function$;

CREATE OR REPLACE FUNCTION public.whatsapp_conversa_do_numero(p_telefone text, p_nome text, p_usuario uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_chave text;
  v_digitos text;
  v_nome text := nullif(left(btrim(coalesce(p_nome, '')), 120), '');
  v_instancia uuid;
  v_conversa public.whatsapp_conversas%ROWTYPE;
  v_clientes uuid[];
  v_cliente uuid;
  v_nova boolean := false;
  v_quem text;
BEGIN
  -- Abrir uma conversa é começar a responder: a mesma porta de responder.
  PERFORM public._wa_exigir_resposta(p_usuario);

  IF NOT public.telefone_recebe_whatsapp(p_telefone) THEN
    RAISE EXCEPTION 'Esse número não recebe WhatsApp: use o celular com DDD, como (96) 99999-9999, ou, para outro país, o número com + e o código do país.'
      USING ERRCODE = '22023';
  END IF;
  v_chave := public.normalize_whatsapp_phone(p_telefone);
  v_digitos := regexp_replace(p_telefone, '[^0-9]', '', 'g');

  SELECT id INTO v_instancia FROM public.whatsapp_instancias
   WHERE ativa ORDER BY conectado DESC NULLS LAST, created_at LIMIT 1;
  IF v_instancia IS NULL THEN
    RAISE EXCEPTION 'O WhatsApp da gráfica não está configurado: nenhuma instância ativa.' USING ERRCODE = '22023';
  END IF;

  -- O cliente desse número, se for um só (a mesma regra do webhook: conta só
  -- cliente ativo; dois com o mesmo número não liga a nenhum).
  SELECT array_agg(DISTINCT c.id) INTO v_clientes
    FROM public.clientes c
   WHERE c.ativo IS NOT FALSE
     AND (c.telefone_normalizado = v_chave OR public.normalize_whatsapp_phone(c.whatsapp_principal) = v_chave);
  IF coalesce(array_length(v_clientes, 1), 0) = 1 THEN v_cliente := v_clientes[1]; END IF;

  SELECT * INTO v_conversa FROM public.whatsapp_conversas
   WHERE instancia_id = v_instancia AND telefone_normalizado = v_chave
   LIMIT 1 FOR UPDATE;

  IF FOUND THEN
    UPDATE public.whatsapp_conversas
       SET nome_contato = coalesce(v_nome, nome_contato),
           cliente_id = coalesce(cliente_id, v_cliente),
           status = CASE WHEN status IN ('resolvida', 'arquivada') THEN 'aberta'::whatsapp_conversa_status ELSE status END
     WHERE id = v_conversa.id
    RETURNING * INTO v_conversa;
  ELSE
    SELECT split_part(btrim(nome), ' ', 1) INTO v_quem FROM public.usuarios WHERE id = p_usuario;
    -- Brasileiro: com o 55 na frente, como o número das conversas que chegam pelo webhook. De fora: o número REAL com o "+"
    -- (e não a chave, que é conta brasileira e acrescenta um 9 a número de 10 dígitos). O "+" é o que manda o envio ao país certo.
    INSERT INTO public.whatsapp_conversas (
      instancia_id, telefone, nome_contato, cliente_id, status, fila, modo,
      ultima_mensagem, ultima_mensagem_at, nao_lidas
    ) VALUES (
      v_instancia, CASE WHEN public.telefone_estrangeiro(p_telefone) THEN '+' || v_digitos ELSE '55' || v_chave END, v_nome, v_cliente, 'aberta', 'comercial', 'humano',
      'Conversa iniciada por ' || coalesce(v_quem, 'alguém da equipe'), now(), 0
    )
    RETURNING * INTO v_conversa;
    v_nova := true;
  END IF;

  RETURN jsonb_build_object(
    'id', v_conversa.id,
    'nova', v_nova,
    'telefone', v_conversa.telefone,
    'cliente', (SELECT nome FROM public.clientes WHERE id = v_conversa.cliente_id)
  );
END $function$;

CREATE OR REPLACE FUNCTION public.tg_fila_envio_numero_bloqueado() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.whatsapp_conversas c JOIN public.whatsapp_numeros_bloqueados b
               ON b.chave = public._wa_chave_numero(coalesce(c.telefone_normalizado, c.telefone))
             WHERE c.id = NEW.conversa_id) THEN
    NEW.status := 'falha';
    NEW.erro := 'Número bloqueado pelo dono: nenhuma mensagem é enviada.';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER tg_fila_envio_numero_bloqueado BEFORE INSERT ON public.whatsapp_fila_envio FOR EACH ROW EXECUTE FUNCTION public.tg_fila_envio_numero_bloqueado();
-- No banco vivo telefone_normalizado é mantido pelo banco; aqui basta um gatilho.
CREATE FUNCTION public.t_norm() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN NEW.telefone_normalizado := public.normalize_whatsapp_phone(NEW.telefone); RETURN NEW; END $$;
CREATE TRIGGER t_norm BEFORE INSERT ON public.whatsapp_conversas FOR EACH ROW EXECUTE FUNCTION public.t_norm();

INSERT INTO usuarios VALUES ('00000000-0000-0000-0000-0000000000a1','Vendedora Teste',true),('00000000-0000-0000-0000-0000000000a2','Operador Teste',true),('00000000-0000-0000-0000-0000000000a3','Financeiro Teste',true);
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a1','vendedor'),('00000000-0000-0000-0000-0000000000a2','operador'),('00000000-0000-0000-0000-0000000000a3','financeiro');
INSERT INTO perfil_permissoes VALUES ('vendedor','whatsapp.reply'),('vendedor','orcamentos.read'),('financeiro','orcamentos.read');
INSERT INTO whatsapp_instancias (ativa, conectado, status) VALUES (true, true, 'conectada');
INSERT INTO clientes (id, nome, whatsapp_principal, telefone) VALUES
 ('00000000-0000-0000-0000-0000000000c1','Cliente Um','(96) 99111-0001',NULL),('00000000-0000-0000-0000-0000000000c2','Cliente Dois','  ',NULL),
 ('00000000-0000-0000-0000-0000000000c3','Cliente Três','(96) 99111-0003',NULL),('00000000-0000-0000-0000-0000000000c4','Cliente Quatro',NULL,'(96) 99111-0004');
INSERT INTO whatsapp_numeros_bloqueados VALUES (public._wa_chave_numero('(96) 99111-0003'));
INSERT INTO ordens_servico SELECT ('00000000-0000-0000-0000-0000000000e'||n)::uuid, 900+n, 'Placa de teste '||n, ('00000000-0000-0000-0000-0000000000c'||n)::uuid FROM generate_series(1,4) n;
INSERT INTO pos_venda_pesquisas (id, os_id, cliente_id) SELECT ('00000000-0000-0000-0000-0000000000f'||n)::uuid, ('00000000-0000-0000-0000-0000000000e'||n)::uuid, ('00000000-0000-0000-0000-0000000000c'||n)::uuid FROM generate_series(1,4) n;

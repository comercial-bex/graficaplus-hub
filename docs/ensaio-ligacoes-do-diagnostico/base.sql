-- Banco de ensaio LOCAL: o mínimo do banco vivo para a migração 20261223100000. Colunas lidas do banco vivo em
-- 23/12/2026; `_lead_avancar_pelos_orcamentos` tem o texto vivo (sem comentários). Nada aqui vai para produção.
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE TYPE status_pagamento AS ENUM ('pendente','parcial','pago','atrasado','cancelado');
CREATE TYPE status_conta_pagar AS ENUM ('aberta','paga','atrasada','cancelada');
CREATE FUNCTION hoje_br() RETURNS date LANGUAGE sql STABLE AS $$ SELECT (now() AT TIME ZONE 'America/Belem')::date $$;
CREATE TABLE usuarios (id uuid PRIMARY KEY, nome text);
CREATE TABLE user_roles (user_id uuid, role text);
CREATE TABLE perfil_permissoes (perfil text, permissao text);
CREATE FUNCTION has_permission(_user_id uuid, _permission text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM user_roles ur JOIN perfil_permissoes pp ON pp.perfil=ur.role AND pp.permissao=_permission WHERE ur.user_id=_user_id) $$;
CREATE FUNCTION can_see_financials(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT public.has_permission(_user_id, 'financeiro.read') $$;
CREATE FUNCTION require_permission(_permission text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado'; END IF;
  IF NOT public.has_permission(v_uid, _permission) THEN RAISE EXCEPTION 'Permissão necessária: %', _permission; END IF;
  RETURN v_uid;
END; $$;
CREATE FUNCTION normalize_whatsapp_phone(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT NULLIF(regexp_replace(COALESCE(t, ''), '\D', '', 'g'), '') $$;
CREATE FUNCTION _wa_telefone_da_equipe(t text) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT COALESCE(t = '96900000000', false) $$;
CREATE TABLE clientes (id uuid PRIMARY KEY, nome text, ativo boolean DEFAULT true, telefone_normalizado text, whatsapp_principal text);
CREATE TABLE cliente_contatos (cliente_id uuid, telefone text);
CREATE TABLE whatsapp_conversas (id uuid PRIMARY KEY, cliente_id uuid, lead_id uuid, telefone_normalizado text);
CREATE TABLE leads (id uuid PRIMARY KEY, nome text, status text, etapa text, temporario boolean DEFAULT false, cliente_id uuid REFERENCES clientes(id),
  telefone_normalizado text, conversa_id uuid, convertido_em timestamptz, motivo_perda text, origem text);
CREATE TABLE orcamentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), lead_id uuid, cliente_id uuid, status text, aprovado_em timestamptz, created_at timestamptz DEFAULT now());
CREATE TABLE ordens_servico (id uuid PRIMARY KEY, numero int, finalidade text DEFAULT 'venda', status text, data_entrega_real timestamptz);
CREATE TABLE eventos_negocio (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), entidade text NOT NULL, entidade_id uuid NOT NULL, os_id uuid, cliente_id uuid, tipo text NOT NULL, titulo text NOT NULL,
  descricao text, dados_anteriores jsonb, dados_posteriores jsonb, usuario_id uuid);
CREATE TABLE pagamentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, valor numeric, data_pagamento date, data_vencimento date, status status_pagamento, forma_pagamento text, pagamento_estornado_id uuid);
CREATE TABLE contas_pagar (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, valor numeric, vencimento date, status status_conta_pagar, categoria text);
CREATE TABLE caixa_movimentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text, origem text, descricao text, categoria text, valor numeric, data date, realizado boolean DEFAULT true,
  os_id uuid, pagamento_id uuid, conta_pagar_id uuid);
CREATE VIEW vw_fluxo_caixa WITH (security_invoker = true) AS
 SELECT CASE WHEN p.status = 'pago' OR p.pagamento_estornado_id IS NOT NULL THEN COALESCE(p.data_pagamento, p.data_vencimento) ELSE COALESCE(p.data_vencimento, p.data_pagamento) END AS data,
   'entrada'::text AS tipo, 'pagamento'::text AS origem, p.valor, p.status = 'pago' OR p.pagamento_estornado_id IS NOT NULL AS realizado, p.os_id, COALESCE(p.forma_pagamento, 'nao_informado') AS categoria FROM pagamentos p
 UNION ALL SELECT cp.vencimento, 'saida', 'conta_pagar', cp.valor, cp.status = 'paga', cp.os_id, cp.categoria FROM contas_pagar cp
 UNION ALL SELECT cm.data, cm.tipo, cm.origem, cm.valor, cm.realizado, cm.os_id, COALESCE(cm.categoria, 'geral') FROM caixa_movimentos cm WHERE cm.pagamento_id IS NULL AND cm.conta_pagar_id IS NULL;
CREATE FUNCTION _lead_avancar_pelos_orcamentos(p_lead_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_lead public.leads%ROWTYPE; v_orc record;
BEGIN
  SELECT * INTO v_lead FROM public.leads WHERE id = p_lead_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.orcamentos WHERE lead_id = p_lead_id) THEN RETURN v_lead.status; END IF;

  
  IF v_lead.temporario THEN
    UPDATE public.leads SET temporario = false WHERE id = p_lead_id;
  END IF;
  IF v_lead.status IN ('ganho', 'perdido') THEN RETURN v_lead.status; END IF;

  SELECT o.id, o.cliente_id, o.aprovado_em INTO v_orc
    FROM public.orcamentos o
   WHERE o.lead_id = p_lead_id AND o.status::text IN ('aprovado', 'convertido') AND o.cliente_id IS NOT NULL
   ORDER BY o.aprovado_em NULLS LAST, o.created_at LIMIT 1;

  IF v_orc.id IS NOT NULL THEN
    UPDATE public.leads
       SET status = 'ganho', etapa = 'ganho',
           cliente_id = coalesce(cliente_id, v_orc.cliente_id),
           convertido_em = coalesce(convertido_em, v_orc.aprovado_em, now())
     WHERE id = p_lead_id;
    
    UPDATE public.whatsapp_conversas w SET cliente_id = v_orc.cliente_id
     WHERE w.cliente_id IS NULL AND (w.lead_id = p_lead_id OR w.id = v_lead.conversa_id)
       AND w.telefone_normalizado IN (
         SELECT c.telefone_normalizado FROM public.clientes c WHERE c.id = v_orc.cliente_id
         UNION SELECT public.normalize_whatsapp_phone(c.whatsapp_principal) FROM public.clientes c WHERE c.id = v_orc.cliente_id
         UNION SELECT public.normalize_whatsapp_phone(cc.telefone) FROM public.cliente_contatos cc WHERE cc.cliente_id = v_orc.cliente_id);
    INSERT INTO public.eventos_negocio (entidade, entidade_id, cliente_id, tipo, titulo, dados_posteriores, usuario_id)
    VALUES ('lead', p_lead_id, v_orc.cliente_id, 'lead_convertido', 'Lead ganho pelo orçamento aprovado',
            jsonb_build_object('orcamento_id', v_orc.id, 'automatico', true, 'status_antes', v_lead.status),
            (SELECT u.id FROM public.usuarios u WHERE u.id = auth.uid()));
    RETURN 'ganho';
  END IF;

  IF v_lead.status IN ('novo', 'em_atendimento') THEN
    UPDATE public.leads SET status = 'orcamento', etapa = 'orcamento' WHERE id = p_lead_id;
    RETURN 'orcamento';
  END IF;
  RETURN v_lead.status;
END $$;

CREATE OR REPLACE FUNCTION public.marcar_lead_perdido(p_lead_id uuid, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_lead public.leads%rowtype;
begin
  v_uid := public.require_permission('leads.update');
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Diga por que o lead foi perdido — é o dado que evita perder o próximo pelo mesmo motivo.';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then raise exception 'Lead não encontrado'; end if;
  if v_lead.cliente_id is not null then
    raise exception 'Este lead já virou cliente; não dá para marcar como perdido.';
  end if;

  update public.leads
     set status = 'perdido', etapa = 'perdido', motivo_perda = trim(p_motivo)
   where id = p_lead_id;

  insert into public.eventos_negocio(entidade, entidade_id, tipo, titulo, dados_posteriores, usuario_id)
  values ('lead', p_lead_id, 'lead_perdido', 'Lead perdido',
          jsonb_build_object('motivo', trim(p_motivo), 'origem', v_lead.origem), v_uid);

  return jsonb_build_object('lead_id', p_lead_id, 'status', 'perdido');
end;
$function$;

-- só o que converter_lead_em_cliente usa a mais
ALTER TABLE clientes ALTER COLUMN id SET DEFAULT gen_random_uuid(), ADD razao_social text, ADD documento text, ADD documento_normalizado text, ADD email text, ADD telefone text,
  ADD vendedor_id uuid, ADD created_by uuid, ADD observacoes text;
ALTER TABLE leads ADD empresa text, ADD documento text, ADD email text, ADD telefone text, ADD telefone_original text, ADD responsavel_id uuid, ADD interesse text, ADD valor_potencial numeric, ADD campanha text;
ALTER TABLE orcamentos ALTER COLUMN status SET DEFAULT 'rascunho', ADD vendedor_id uuid, ADD titulo text, ADD descricao text, ADD created_by uuid, ADD conversa_id uuid, ADD valor_total numeric;
CREATE FUNCTION normalize_document(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT NULLIF(regexp_replace(COALESCE(t, ''), '\D', '', 'g'), '') $$;
CREATE FUNCTION normalize_email(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$ SELECT lower(btrim(t)) $$;
CREATE OR REPLACE FUNCTION public.converter_lead_em_cliente(p_lead_id uuid, p_dados jsonb, p_criar_orcamento boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_uid UUID; v_lead public.leads%ROWTYPE; v_cliente_id UUID; v_orcamento_id UUID; v_existing UUID;
BEGIN
  v_uid := public.require_permission('leads.convert');
  SELECT * INTO v_lead FROM public.leads WHERE id = p_lead_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lead não encontrado'; END IF;

  IF v_lead.cliente_id IS NOT NULL THEN
    RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', v_lead.cliente_id,
                              'orcamento_id', NULL, 'idempotent', true);
  END IF;

  v_existing := NULLIF(p_dados->>'cliente_id','')::uuid;
  IF v_existing IS NULL THEN
    SELECT id INTO v_existing FROM public.clientes
    WHERE (documento_normalizado IS NOT NULL
           AND documento_normalizado = public.normalize_document(COALESCE(p_dados->>'documento', v_lead.documento)))
       OR (telefone_normalizado IS NOT NULL
           AND telefone_normalizado = COALESCE(
                 v_lead.telefone_normalizado,
                 public.normalize_whatsapp_phone(COALESCE(v_lead.telefone, v_lead.telefone_original))))
    LIMIT 1;
  END IF;

  IF v_existing IS NULL THEN
    INSERT INTO public.clientes (nome, razao_social, documento, email, telefone, vendedor_id, created_by, observacoes)
    VALUES (COALESCE(p_dados->>'nome', v_lead.nome),
            COALESCE(p_dados->>'empresa', v_lead.empresa),
            COALESCE(p_dados->>'documento', v_lead.documento),
            public.normalize_email(COALESCE(p_dados->>'email', v_lead.email)),
            COALESCE(p_dados->>'telefone', v_lead.telefone, v_lead.telefone_original),
            v_lead.responsavel_id, v_uid,
            format('Criado por conversão de lead (origem: %s)', coalesce(v_lead.origem,'não informada')))
    RETURNING id INTO v_cliente_id;
  ELSE
    v_cliente_id := v_existing;
  END IF;

  UPDATE public.leads
     SET cliente_id = v_cliente_id, convertido_em = now(), status = 'ganho', etapa = 'convertido'
   WHERE id = p_lead_id;

  -- A conversa do lead passa a ser do cliente (14/10/2026): ficava "sem cliente
  -- vinculado" até a próxima mensagem dele.
  UPDATE public.whatsapp_conversas SET cliente_id = v_cliente_id
   WHERE cliente_id IS NULL AND (lead_id = p_lead_id OR id = v_lead.conversa_id);

  IF p_criar_orcamento THEN
    INSERT INTO public.orcamentos (cliente_id, lead_id, vendedor_id, titulo, descricao, created_by, conversa_id, valor_total)
    VALUES (v_cliente_id, p_lead_id, v_lead.responsavel_id,
            COALESCE(v_lead.interesse,'Orçamento do lead'), v_lead.interesse,
            v_uid, v_lead.conversa_id, COALESCE(v_lead.valor_potencial,0))
    RETURNING id INTO v_orcamento_id;
  END IF;

  INSERT INTO public.eventos_negocio(entidade, entidade_id, cliente_id, tipo, titulo, dados_posteriores, usuario_id)
  VALUES ('lead', p_lead_id, v_cliente_id, 'lead_convertido', 'Lead convertido em cliente',
          jsonb_build_object('cliente_id', v_cliente_id, 'orcamento_id', v_orcamento_id,
                             'origem', v_lead.origem, 'campanha', v_lead.campanha), v_uid);

  RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', v_cliente_id,
                            'orcamento_id', v_orcamento_id,
                            'cliente_existente', v_existing is not null);
END;
$function$;

INSERT INTO usuarios VALUES ('00000000-0000-0000-0000-0000000000a1','Financeiro'),('00000000-0000-0000-0000-0000000000a2','Vendedor'),('00000000-0000-0000-0000-0000000000a3','Operador');
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a1','financeiro'),('00000000-0000-0000-0000-0000000000a2','vendedor'),('00000000-0000-0000-0000-0000000000a3','operador');
INSERT INTO perfil_permissoes VALUES ('financeiro','financeiro.read'),('financeiro','pagamentos.create'),('financeiro','pagamentos.confirm'),
 ('vendedor','pagamentos.create'),('vendedor','pagamentos.confirm'),('vendedor','leads.read'),('vendedor','leads.convert'),('vendedor','leads.update'),('vendedor','clientes.read');

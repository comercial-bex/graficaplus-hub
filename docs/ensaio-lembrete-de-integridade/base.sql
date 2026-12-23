-- O mínimo do banco vivo para a função alerta_integridade_orcamentos rodar. A detecção (_integridade_achados) vira uma
-- tabela que o ensaio controla, e hoje_br() lê o dia de um ajuste de sessão. Dados inventados.
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS 'select null::uuid';
CREATE TYPE public.app_role AS ENUM ('admin', 'gestor', 'financeiro');
CREATE TABLE public.usuarios (id uuid PRIMARY KEY, nome text, telefone text, ativo boolean);
CREATE TABLE public.user_roles (user_id uuid, role public.app_role);
INSERT INTO public.usuarios VALUES ('00000000-0000-0000-0000-000000000001', 'Gestor de teste', '96900000000', true);
INSERT INTO public.user_roles VALUES ('00000000-0000-0000-0000-000000000001', 'gestor');
CREATE FUNCTION public.pode_ver_custo(uuid) RETURNS boolean LANGUAGE sql AS 'select true';
CREATE FUNCTION public.grupo_equipe_destino() RETURNS text LANGUAGE sql AS $$select '1200000000-group'$$;
CREATE FUNCTION public.hoje_br() RETURNS date LANGUAGE sql STABLE AS $$select (now() AT TIME ZONE 'America/Belem')::date$$;
CREATE TABLE public.precos_propostas (status text);
CREATE TABLE public.notificacoes_fila (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), destinatario text, evento text,
  variaveis jsonb, idempotency_key text UNIQUE, status text NOT NULL DEFAULT 'pendente');
CREATE FUNCTION public.enfileirar_notificacao(p_canal text, p_destinatario text, p_cliente_id uuid, p_evento text, p_entidade text,
  p_entidade_id uuid, p_template text, p_variaveis jsonb, p_idempotency_key text) RETURNS uuid LANGUAGE sql AS $$
  INSERT INTO public.notificacoes_fila (destinatario, evento, variaveis, idempotency_key)
  VALUES (p_destinatario, p_evento, p_variaveis, p_idempotency_key) ON CONFLICT (idempotency_key) DO NOTHING RETURNING id $$;
CREATE TABLE public.alertas_integridade (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text, chave text, orcamento_id uuid,
  produto_id uuid, urgente boolean, estado_hash text, texto text, detalhes jsonb, status text DEFAULT 'novo', fila_id uuid,
  em_resumo boolean DEFAULT false, reenvios integer NOT NULL DEFAULT 0, ultimo_erro text, avisado_em timestamptz,
  confirmado_em timestamptz, primeiro_visto_em timestamptz DEFAULT now(), ultimo_visto_em timestamptz DEFAULT now(), resolvido_em timestamptz);
CREATE TABLE public.achados (tipo text, chave text, orcamento_id uuid, produto_id uuid, numero integer, cliente text,
  urgente boolean, linha text, estado jsonb);
CREATE FUNCTION public._integridade_achados() RETURNS SETOF public.achados LANGUAGE sql AS 'select * from public.achados';

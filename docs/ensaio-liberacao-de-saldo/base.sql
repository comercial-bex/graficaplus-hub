-- Mínimo para o ensaio local: tabelas, papéis e, de fechar_os e os_bloqueios_para, só a trava de dinheiro.
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('ensaio.uid', true),'')::uuid $$;
CREATE TABLE usuarios (id uuid PRIMARY KEY, nome text, papel text);
CREATE TABLE clientes (id uuid PRIMARY KEY, nome text);
CREATE TABLE ordens_servico (id uuid PRIMARY KEY, numero int, cliente_id uuid, vendedor_id uuid, responsavel_id uuid,
  finalidade text, status text, valor_total numeric);
CREATE TABLE contas_receber (id uuid PRIMARY KEY, os_id uuid, cliente_id uuid);
CREATE TABLE parcelas_receber (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_id uuid, valor numeric, vencimento date, status text);
CREATE TABLE pagamentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, valor numeric, status text,
  data_pagamento date, pagamento_estornado_id uuid, created_at timestamptz DEFAULT now());
CREATE TABLE eventos_negocio (entidade text, entidade_id uuid, os_id uuid, tipo text, titulo text, descricao text, usuario_id uuid);
CREATE TABLE os_autorizacoes (os_id uuid, tipo text);
CREATE FUNCTION tg_auditar() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$;
CREATE FUNCTION hoje_br() RETURNS date LANGUAGE sql AS 'SELECT date ''2026-12-22''';
CREATE FUNCTION is_staff(u uuid) RETURNS boolean LANGUAGE sql AS 'SELECT EXISTS (SELECT 1 FROM public.usuarios WHERE id=u)';
CREATE FUNCTION eh_gestor(u uuid) RETURNS boolean LANGUAGE sql AS 'SELECT EXISTS (SELECT 1 FROM public.usuarios WHERE id=u AND papel=''gestor'')';
CREATE FUNCTION can_see_financials(u uuid) RETURNS boolean LANGUAGE sql AS 'SELECT EXISTS (SELECT 1 FROM public.usuarios WHERE id=u AND papel IN (''gestor'',''financeiro''))';
CREATE FUNCTION fechar_os(os_id uuid) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_receita numeric; v_pago numeric; BEGIN
  SELECT valor_total INTO v_receita FROM public.ordens_servico o WHERE o.id = fechar_os.os_id;
  SELECT COALESCE(sum(valor),0) INTO v_pago FROM public.pagamentos pg WHERE pg.os_id = fechar_os.os_id AND pg.status='pago';
  IF v_receita > 0 AND v_pago < v_receita
  THEN RETURN 'pagamentos_pendentes'; END IF;
  UPDATE public.ordens_servico o SET status='concluido' WHERE o.id = fechar_os.os_id;
  RETURN 'fechada'; END $$;
CREATE FUNCTION os_bloqueios_para(os_id uuid) RETURNS text LANGUAGE plpgsql AS $$
DECLARE v_os public.ordens_servico%ROWTYPE; v_total_pago numeric := 0; BEGIN
  SELECT * INTO v_os FROM public.ordens_servico o WHERE o.id = os_bloqueios_para.os_id;
  IF v_total_pago <= 0 AND v_os.finalidade = 'venda' AND NOT EXISTS (
      SELECT 1 FROM public.os_autorizacoes au WHERE au.os_id = os_bloqueios_para.os_id AND au.tipo = 'saldo_devedor')
  THEN RETURN 'sem_pagamento'; END IF;
  RETURN 'livre'; END $$;

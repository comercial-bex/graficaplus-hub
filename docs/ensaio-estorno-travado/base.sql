-- Mínimo para o ensaio local: tabelas e, das funções e visões remendadas, só o trecho que a migração troca.
CREATE TYPE status_pagamento AS ENUM ('pendente','parcial','pago','atrasado','cancelado');
CREATE ROLE anon; CREATE ROLE authenticated;
CREATE TABLE ordens_servico (id uuid PRIMARY KEY, numero int, valor_total numeric);
CREATE TABLE parcelas_receber (id uuid PRIMARY KEY, status text);
CREATE TABLE eventos_negocio (entidade text, entidade_id uuid, os_id uuid, tipo text, titulo text, descricao text,
  dados_anteriores jsonb, dados_posteriores jsonb, usuario_id uuid);
CREATE TABLE pagamentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, parcela_id uuid, valor numeric,
  data_pagamento date, data_vencimento date, status status_pagamento, forma_pagamento text, taxa numeric,
  observacoes text, pagamento_estornado_id uuid REFERENCES pagamentos(id), registrado_por uuid,
  created_at timestamptz DEFAULT now());
CREATE FUNCTION require_permission(text) RETURNS uuid LANGUAGE sql AS 'SELECT gen_random_uuid()';
CREATE FUNCTION hoje_br() RETURNS date LANGUAGE sql AS 'SELECT current_date';
CREATE FUNCTION recalcular_status_financeiro_os(uuid) RETURNS void LANGUAGE sql AS 'SELECT';
CREATE FUNCTION fechar_os(os_id uuid) RETURNS numeric LANGUAGE plpgsql AS $$
DECLARE v numeric; BEGIN
  SELECT COALESCE(SUM(pg.valor),0) INTO v FROM public.pagamentos pg
   WHERE pg.os_id = fechar_os.os_id AND pg.status='pago'; RETURN v; END $$;
CREATE FUNCTION os_bloqueios_para(os_id uuid) RETURNS numeric LANGUAGE plpgsql AS $$
DECLARE v numeric; BEGIN
  SELECT COALESCE(SUM(valor), 0) INTO v FROM public.pagamentos
   WHERE pagamentos.os_id = os_bloqueios_para.os_id AND status IN ('parcial','pago') AND valor > 0; RETURN v; END $$;
CREATE FUNCTION autorizar_saldo_devedor(p_os_id uuid) RETURNS numeric LANGUAGE plpgsql AS $$
DECLARE v numeric; BEGIN
  SELECT COALESCE(SUM(valor), 0) INTO v FROM public.pagamentos
   WHERE pagamentos.os_id = p_os_id AND status IN ('parcial', 'pago') AND valor > 0; RETURN v; END $$;
CREATE VIEW rel_faturamento_por_periodo WITH (security_invoker=true) AS
  SELECT sum(valor) AS faturamento FROM pagamentos p WHERE (status = 'pago'::status_pagamento);
CREATE VIEW rel_lucro_por_os WITH (security_invoker=true) AS
  SELECT os.id, pg.receita FROM ordens_servico os LEFT JOIN LATERAL (
    SELECT sum(p.valor) AS receita FROM pagamentos p
     WHERE ((p.os_id = os.id) AND (p.status = 'pago'::status_pagamento))) pg ON true;

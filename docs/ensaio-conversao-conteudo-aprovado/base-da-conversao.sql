-- O que converter_orcamento_em_os usa e o base.sql das aprovações não tem. As tabelas e as funções acessórias são
-- versões mínimas (devolvem vazio); a conversão, a porta do 3D, a comparação e as aprovações são o texto vivo.
ALTER TABLE ordens_servico
  ADD vendedor_id uuid, ADD titulo text, ADD briefing text, ADD observacoes text, ADD prazo_entrega date, ADD valor_total numeric,
  ADD custo_previsto numeric, ADD desconto numeric, ADD created_by uuid, ADD status_geral text, ADD endereco_entrega jsonb,
  ADD condicao_pagamento jsonb, ADD precisa_entrega boolean, ADD precisa_instalacao boolean, ADD responsavel_id uuid, ADD prioridade int;
ALTER TABLE orcamentos_3d
  ADD status text, ADD item_id uuid, ADD titulo text, ADD quantidade numeric, ADD preco_comercial numeric, ADD foto_modelo_path text,
  ADD created_by uuid, ADD created_at timestamptz DEFAULT now();
CREATE TABLE itens_os (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, orcamento_item_id uuid, produto_id uuid, descricao text,
  quantidade numeric, unidade text, valor_unitario numeric, custo_unitario numeric, valor_total numeric, ordem int, produto_snapshot jsonb,
  parametros jsonb, largura numeric, altura numeric, acabamento text, preco_m2 numeric, arquivo_id uuid);
CREATE TABLE prazos_de_entrega (chave text, nome text, prioridade_os int);
CREATE TABLE custos_tabela (codigo text, valor numeric, ativo boolean);
CREATE TABLE entregas_instalacoes (os_id uuid, tipo text, endereco text, status text);
CREATE TABLE os_materiais_previstos (os_id uuid, quantidade numeric, custo_unitario_previsto numeric);
CREATE TABLE contas_receber (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cliente_id uuid, orcamento_id uuid, os_id uuid, valor_total numeric);
CREATE TABLE parcelas_receber (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_id uuid, parcela int, valor numeric, vencimento date);
CREATE TABLE producao_3d_jobs (os_id uuid, orcamento_3d_id uuid, os_item_id uuid);
CREATE TABLE orcamento_3d_calculos (orcamento_3d_id uuid, versao int, custo_operacional numeric);
CREATE TABLE orcamento_3d_placas (id uuid, orcamento_3d_id uuid, repeticoes int);
CREATE TABLE orcamento_3d_consumos (placa_id uuid, custo_total numeric);
CREATE TABLE arquivos (os_id uuid, os_item_id uuid, cliente_id uuid, nome text, caminho text, bucket text, tipo text, enviado_por uuid, created_by uuid, observacao text);
CREATE FUNCTION desconto_situacao_interna(uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{"pendente": false}'::jsonb $$;
CREATE FUNCTION somar_dias_uteis(date, int) RETURNS date LANGUAGE sql AS $$ SELECT $1 + $2 $$;
CREATE FUNCTION hoje_br() RETURNS date LANGUAGE sql AS $$ SELECT current_date $$;
CREATE FUNCTION vincular_cliente_do_contato(uuid) RETURNS uuid LANGUAGE sql AS $$ SELECT NULL::uuid $$;
CREATE FUNCTION criar_jobs_3d_da_os(uuid, uuid) RETURNS int LANGUAGE sql AS $$ SELECT 0 $$;
CREATE FUNCTION gerar_materiais_previstos_os(uuid) RETURNS int LANGUAGE sql AS $$ SELECT 0 $$;
CREATE FUNCTION reservar_materiais_os_interno(uuid, uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION agendar_os_interno(uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT '{}'::jsonb $$;
CREATE FUNCTION confirmar_pagamento(uuid, numeric, text, numeric, date, text, text) RETURNS void LANGUAGE sql AS $$ SELECT $$;
\i docs/ensaio-conversao-conteudo-aprovado/converter-viva.sql
REVOKE ALL ON FUNCTION converter_orcamento_em_os(uuid, jsonb), converter_orcamento_3d_em_os(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION converter_orcamento_em_os(uuid, jsonb), converter_orcamento_3d_em_os(uuid) TO authenticated, service_role;

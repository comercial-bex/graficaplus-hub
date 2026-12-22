-- O que já existia antes da migração: nada disto pode mudar.
INSERT INTO usuarios VALUES ('00000000-0000-0000-0000-0000000000a1','Admin'),('00000000-0000-0000-0000-0000000000e1','Estoque'),('00000000-0000-0000-0000-0000000000f1','Financeiro'),('00000000-0000-0000-0000-0000000000b1','Vendedor');
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a1','admin'),('00000000-0000-0000-0000-0000000000e1','estoque'),('00000000-0000-0000-0000-0000000000f1','financeiro'),('00000000-0000-0000-0000-0000000000b1','vendedor');
INSERT INTO fornecedores (id, nome, razao_social) VALUES
  ('00000000-0000-0000-0000-000000000011','Tintas Modelo','TINTAS MODELO LTDA'), ('00000000-0000-0000-0000-000000000012','Brindes Modelo',NULL),
  ('00000000-0000-0000-0000-000000000013','Repetido',NULL), ('00000000-0000-0000-0000-000000000014','repetido ',NULL);
INSERT INTO materiais (id, nome, unidade, estoque, estoque_minimo, estoque_maximo, custo_unitario, fornecedor) VALUES
  ('00000000-0000-0000-0000-000000000021','Lona','m²',5,10,NULL,8,'Tintas Modelo'), ('00000000-0000-0000-0000-000000000022','Vinil','m²',2,10,100,9,'Loja avulsa'),
  ('00000000-0000-0000-0000-000000000023','Sem mínimo','un',0,0,NULL,1,NULL), ('00000000-0000-0000-0000-000000000024','Sobrando','un',50,10,NULL,1,NULL);
INSERT INTO contas_pagar (descricao, fornecedor, valor, compromisso_id) VALUES ('Aluguel de máquina','TINTAS MODELO LTDA',320,gen_random_uuid());
INSERT INTO contas_pagar (descricao, fornecedor, valor) VALUES ('Aluguel','Imobiliária',1000);
INSERT INTO compras_fornecedor (fornecedor_id, documento, tipo, data_operacao, comprador_nome, pago, total_bruto, total) VALUES ('00000000-0000-0000-0000-000000000011','VENDA 1','venda',now(),'Bex',true,500,500);
CREATE TABLE antes AS SELECT 'c' AS t, id, to_jsonb(c) AS linha FROM contas_pagar c UNION ALL SELECT 'm', id, to_jsonb(m) FROM materiais m UNION ALL SELECT 'f', id, to_jsonb(f) FROM compras_fornecedor f;

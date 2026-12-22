CREATE FUNCTION t_ok(p text, c boolean) RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF c IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', p; END IF; RAISE NOTICE 'OK %', p; END $$;
CREATE FUNCTION t_erro(p text, q text, parte text, cod text DEFAULT NULL) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE q; EXCEPTION WHEN OTHERS THEN
    IF position(parte IN SQLERRM) = 0 OR (cod IS NOT NULL AND SQLSTATE <> cod) THEN RAISE EXCEPTION 'FALHOU: % → % (%)', p, SQLERRM, SQLSTATE; END IF;
    RAISE NOTICE 'OK % (recusado)', p; RETURN; END;
  RAISE EXCEPTION 'FALHOU: % deveria recusar', p; END $$;
CREATE FUNCTION t_sou(p text) RETURNS void LANGUAGE sql AS $$ SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || p, false) $$;
CREATE FUNCTION t_compra(doc text, valor numeric, conta jsonb, tipo text DEFAULT 'venda', devolve uuid DEFAULT NULL, pago boolean DEFAULT false, fin text DEFAULT 'materia_prima') RETURNS uuid LANGUAGE sql AS $$
  SELECT registrar_compra_fornecedor(jsonb_build_object('fornecedor_id','00000000-0000-0000-0000-000000000011','documento',doc,'tipo',tipo,'data_operacao',now(),
    'comprador_nome','Bex','pago',pago,'devolve_compra_id',devolve,'conta',conta,'itens',jsonb_build_array(jsonb_build_object('descricao','Item','quantidade',CASE WHEN tipo='devolucao' THEN -1 ELSE 1 END,'preco_unitario',valor,'finalidade',fin)))) $$;
CREATE FUNCTION t_lancar(dias int DEFAULT 10, outra boolean DEFAULT false) RETURNS jsonb LANGUAGE sql AS $$ SELECT jsonb_build_object('acao','lancar','vencimento',hoje_br()+dias,'confirmar_outra',outra) $$;
-- Leituras do ensaio, por cima do RLS.
CREATE FUNCTION t_conta(p uuid) RETURNS contas_pagar LANGUAGE sql SECURITY DEFINER AS $$ SELECT * FROM contas_pagar WHERE id = p $$;
CREATE FUNCTION t_da_compra(p text) RETURNS contas_pagar LANGUAGE sql SECURITY DEFINER AS $$ SELECT c.* FROM contas_pagar c JOIN compras_fornecedor f ON f.conta_pagar_id = c.id WHERE f.documento = p $$;
CREATE FUNCTION t_n() RETURNS bigint LANGUAGE sql SECURITY DEFINER AS $$ SELECT count(*) FROM contas_pagar $$;
GRANT ALL ON antes TO authenticated;

SELECT t_ok('nada antigo mudou', NOT EXISTS (
  SELECT 1 FROM antes a JOIN (SELECT id, to_jsonb(c) l FROM contas_pagar c UNION ALL SELECT id, to_jsonb(m) FROM materiais m UNION ALL SELECT id, to_jsonb(f) FROM compras_fornecedor f) d USING (id)
   WHERE d.l - 'fornecedor_id' - 'pedido_compra_id' - 'origem_compra' - 'conta_pagar_id' - 'parcela_grupo' - 'abatimentos' IS DISTINCT FROM a.linha - 'fornecedor_id'));
SELECT t_ok('compra antiga continua sem conta', (SELECT conta_pagar_id IS NULL FROM compras_fornecedor WHERE documento = 'VENDA 1'));
SELECT t_ok('material antigo não foi religado', (SELECT count(*) = 0 FROM materiais WHERE fornecedor_id IS NOT NULL));
SELECT t_ok('anon e authenticated não chamam as internas', NOT EXISTS (SELECT 1 FROM pg_proc p, unnest(ARRAY['anon','authenticated']) r
  WHERE p.proname IN ('_conta_da_compra','_conta_parecida','_fornecedor_do_cadastro','receber_item_compra') AND has_function_privilege(r, p.oid, 'EXECUTE')));
SELECT t_ok('anon não chama as novas', NOT EXISTS (SELECT 1 FROM pg_proc p WHERE p.proname IN ('receber_pedido_compra','comprar_falta_da_os','brindes_da_os','materiais_abaixo_do_minimo') AND has_function_privilege('anon', p.oid, 'EXECUTE')));

SET ROLE authenticated;
SELECT t_sou('e1');
CREATE TEMP TABLE v (k text PRIMARY KEY, id uuid, item uuid, j jsonb);

\echo == pedido de compra
INSERT INTO v SELECT 'p1', (r->>'pedido_id')::uuid FROM salvar_pedido_compra(NULL, '  tintas  modelo ', '[{"material_id":"00000000-0000-0000-0000-000000000021","quantidade":40,"custo_unitario":8}]') r;
UPDATE v SET item = (SELECT id FROM pedido_compra_itens WHERE pedido_id = v.id) WHERE k = 'p1';
SELECT t_ok('fornecedor digitado liga ao cadastro', (SELECT fornecedor_id = '00000000-0000-0000-0000-000000000011' FROM pedidos_compra p JOIN v ON v.id = p.id WHERE k = 'p1'));
SELECT t_ok('quem é do estoque não vê conta a pagar', (SELECT count(*) = 0 FROM contas_pagar));
SELECT t_erro('sem vencimento', format('SELECT receber_pedido_compra(%L, %L, NULL, %L)', id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 10)), '{"acao":"lancar"}'), 'Informe o vencimento') FROM v WHERE k = 'p1';
SELECT t_ok('recusa não deu entrada no estoque', (SELECT estoque = 5 FROM materiais WHERE nome = 'Lona'));
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 10)), 'NF 55', t_lancar()) WHERE k = 'p1';
SELECT t_ok('recebimento parcial lança só o que chegou', (SELECT (c).valor = 80 AND (c).status = 'aberta' AND (c).vencimento = hoje_br() + 10 AND (c).categoria = 'materia_prima'
  AND (c).descricao LIKE '%NF 55' AND (c).descricao NOT LIKE '%NF NF%' AND (c).pedido_compra_id = id AND (c).origem_compra = 'pedido_compra' AND (c).created_by = auth.uid()
  AND (c).fornecedor_id = '00000000-0000-0000-0000-000000000011' FROM (SELECT t_conta((j->'conta'->>'conta_id')::uuid) c, id FROM v WHERE k = 'p1') x));
SELECT t_ok('estoque subiu junto e o material ligou ao fornecedor', (SELECT estoque = 15 AND fornecedor_id IS NOT NULL FROM materiais WHERE nome = 'Lona'));
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 10)), NULL, t_lancar()) WHERE k = 'p1';
SELECT t_ok('segundo recebimento igual do mesmo pedido não é duplicata', (SELECT (t_conta((j->'conta'->>'conta_id')::uuid)).valor = 80 FROM v WHERE k = 'p1'));
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 10, 'custo_unitario', 9)), NULL, t_lancar() || '{"valor": 105.5}') WHERE k = 'p1';
SELECT t_ok('total da nota, com frete, manda', (SELECT (t_conta((j->'conta'->>'conta_id')::uuid)).valor = 105.5 FROM v WHERE k = 'p1'));
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 5))) WHERE k = 'p1';
SELECT t_ok('tela antiga, sem o parâmetro: recebe e não lança', (SELECT j->'conta' = 'null'::jsonb FROM v WHERE k = 'p1'));
SELECT t_erro('não lançar exige motivo', format('SELECT receber_pedido_compra(%L, %L, NULL, %L)', id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 5)), '{"acao":"nao_lancar"}'), 'Diga por que') FROM v WHERE k = 'p1';
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 5)), NULL, '{"acao":"nao_lancar","motivo":"amostra grátis"}') WHERE k = 'p1';
SELECT t_ok('motivo fica no pedido', (SELECT observacoes LIKE '%sem conta a pagar: amostra grátis' AND status = 'recebido' FROM pedidos_compra p JOIN v ON v.id = p.id WHERE k = 'p1'));
SELECT t_ok('três contas, uma por recebimento lançado', t_n() = 2 + 3);

\echo == compra registrada em Fornecedores
SELECT t_erro('a mesma compra pelos dois lados é avisada', $$SELECT t_compra('VENDA 2', 105.5, t_lancar())$$, 'Já existe uma conta de R$ 105,50', 'CP001');
SELECT t_ok('a recusa não deixou o registro', NOT EXISTS (SELECT 1 FROM compras_fornecedor WHERE documento = 'VENDA 2'));
RESET ROLE; UPDATE v SET j = to_jsonb(c) FROM contas_pagar c WHERE k = 'p1' AND c.valor = 105.5; SET ROLE authenticated;
SELECT t_compra('VENDA 2', 105.5, jsonb_build_object('acao','ligar','conta_id', j->>'id')) FROM v WHERE k = 'p1';
SELECT t_ok('ligar não cria conta', t_n() = 5 AND (t_da_compra('VENDA 2')).valor = 105.5);
SELECT t_erro('não liga a conta de outro valor', format($$SELECT t_compra('VENDA 3', 33, %L)$$, jsonb_build_object('acao','ligar','conta_id', j->>'id')), 'não é mais a desta compra') FROM v WHERE k = 'p1';
SELECT t_compra('RESERVA 7', 640, t_lancar(), 'reserva', NULL, true);
SELECT t_ok('compra paga também nasce em aberto, com o aviso', (t_da_compra('RESERVA 7')).status = 'aberta' AND (t_da_compra('RESERVA 7')).observacoes LIKE '%dê baixa%');
SELECT t_erro('a reserva que virou venda é avisada', $$SELECT t_compra('VENDA 7', 640, t_lancar())$$, 'RESERVA 7', 'CP001');
SELECT t_compra('VENDA 7', 640, jsonb_build_object('acao','ligar','conta_id',(t_da_compra('RESERVA 7')).id));
SELECT t_compra('VENDA 8', 640, t_lancar());
SELECT t_ok('outra venda de mesmo valor é outra conta', (t_da_compra('VENDA 8')).id <> (t_da_compra('VENDA 7')).id);
SELECT t_compra('VENDA 9', 320, t_lancar());
SELECT t_ok('parcela de contrato do mesmo valor não atrapalha', (t_da_compra('VENDA 9')).valor = 320);
SELECT t_compra('VENDA 10', 15, NULL);
SELECT t_ok('registro sem conta (tela antiga)', (t_da_compra('VENDA 10')).id IS NULL);
SELECT t_compra('VENDA 11', 60, t_lancar(), 'venda', NULL, false, 'ferramenta');
SELECT t_ok('ferramenta não é matéria-prima', (t_da_compra('VENDA 11')).categoria = 'geral');

\echo == devolução e exclusão
SELECT t_compra('DEVOLUÇÃO 8', 140, NULL, 'devolucao', (SELECT id FROM compras_fornecedor WHERE documento = 'VENDA 8'));
SELECT t_ok('devolução abate a conta aberta', (t_da_compra('VENDA 8')).valor = 500);
SELECT t_sou('a1');
SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = 'DEVOLUÇÃO 8';
SELECT t_ok('excluir a devolução devolve o valor', (t_da_compra('VENDA 8')).valor = 640);
SELECT t_compra('DEVOLUÇÃO 9', 320, NULL, 'devolucao', (SELECT id FROM compras_fornecedor WHERE documento = 'VENDA 9'));
SELECT t_ok('devolução total cancela a conta', (t_da_compra('VENDA 9')).status = 'cancelada' AND (t_da_compra('VENDA 9')).valor = 0);
SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = 'DEVOLUÇÃO 9';
SELECT t_ok('e volta aberta', (t_da_compra('VENDA 9')).status = 'aberta' AND (t_da_compra('VENDA 9')).valor = 320);
CREATE TEMP TABLE n AS SELECT t_n() AS n;
SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = 'VENDA 7';
SELECT t_ok('excluir uma das duas da mesma conta deixa a conta', t_n() = (SELECT n FROM n) AND (t_da_compra('RESERVA 7')).id IS NOT NULL);
SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = 'VENDA 2';
SELECT t_ok('a conta do pedido fica', t_n() = (SELECT n FROM n));
SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = 'VENDA 9';
SELECT t_ok('excluir a única tira a conta aberta', t_n() = (SELECT n FROM n) - 1);
UPDATE contas_pagar SET status = 'paga' WHERE id = (t_da_compra('VENDA 8')).id;
SELECT t_ok('pagar a conta marca a compra como paga', (SELECT pago FROM compras_fornecedor WHERE documento = 'VENDA 8'));
SELECT t_erro('conta paga segura o registro', $$SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = 'VENDA 8'$$, 'já foi paga');
SELECT t_compra('DEVOLUÇÃO 88', 40, NULL, 'devolucao', (SELECT id FROM compras_fornecedor WHERE documento = 'VENDA 8'));
SELECT t_ok('devolução não mexe em conta paga', (t_da_compra('VENDA 8')).valor = 640);
UPDATE contas_pagar SET status = 'aberta' WHERE id = (t_da_compra('VENDA 8')).id;
SELECT t_ok('estornar desmarca', (SELECT NOT pago FROM compras_fornecedor WHERE documento = 'VENDA 8'));

\echo == fornecedor
SELECT t_sou('f1');
INSERT INTO contas_pagar (descricao, fornecedor, valor) VALUES ('a','Tintas Modelo Ltda',1),('b','Repetido',1),('c','Loja avulsa',1);
SELECT t_ok('razão social liga; nome repetido e loja avulsa ficam no texto', (SELECT array_agg(fornecedor_id IS NOT NULL ORDER BY descricao) = '{t,f,f}' FROM contas_pagar WHERE valor = 1));
UPDATE contas_pagar SET fornecedor = 'Brindes Modelo' WHERE descricao = 'a';
SELECT t_ok('trocar o texto troca a ligação', (SELECT fornecedor_id = '00000000-0000-0000-0000-000000000012' FROM contas_pagar WHERE descricao = 'a'));
SELECT t_ok('compra de material não entra no custo fixo; ferramenta entra', (ponto_de_equilibrio()->>'custo_fixo')::numeric = (SELECT sum(valor) FROM contas_pagar WHERE vencimento >= date_trunc('month', hoje_br()) AND vencimento < date_trunc('month', hoje_br()) + interval '1 month' AND NOT (origem_compra IS NOT NULL AND categoria = 'materia_prima')));

\echo == estoque mínimo
SELECT t_erro('financeiro não abre pedido', 'SELECT * FROM materiais_abaixo_do_minimo()', 'compras.create');
SELECT t_sou('e1');
SELECT t_ok('só quem está abaixo do mínimo definido', (SELECT array_agg(material) = '{Vinil}' AND min(sugerido) = 98 AND min(em_pedido) = 0 FROM materiais_abaixo_do_minimo()));
SELECT salvar_pedido_compra(NULL, 'Loja avulsa', '[{"material_id":"00000000-0000-0000-0000-000000000022","quantidade":98,"custo_unitario":9}]', NULL, NULL, false);
SELECT t_ok('o que já foi pedido aparece e zera a sugestão', (SELECT em_pedido = 98 AND sugerido = 0 FROM materiais_abaixo_do_minimo()));

\echo == comprar o que falta da OS, com brinde
RESET ROLE;
INSERT INTO ordens_servico (id, numero, status) VALUES ('00000000-0000-0000-0000-000000000051',1,'entrada'),('00000000-0000-0000-0000-000000000052',2,'entrada'),('00000000-0000-0000-0000-000000000053',3,'concluido');
INSERT INTO fornecedor_itens VALUES ('00000000-0000-0000-0000-000000000061','Caneta');
INSERT INTO itens_os (id, os_id, descricao, quantidade, custo_unitario, produto_snapshot) SELECT ('00000000-0000-0000-0000-0000000000' || (70 + n))::uuid, ('00000000-0000-0000-0000-00000000005' || n)::uuid, 'Caneta · BX-0001', 100, 2.5,
  '{"origem":"catalogo_fornecedor","catalogo_item_id":"00000000-0000-0000-0000-000000000061","codigo_fornecedor":"C9","fornecedor":"Brindes Modelo"}' FROM generate_series(1, 3) n;
INSERT INTO itens_os (os_id, descricao) VALUES ('00000000-0000-0000-0000-000000000051','Banner');
INSERT INTO os_materiais_previstos VALUES ('00000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000022',12,'m²');
SET ROLE authenticated;
SELECT t_ok('brinde da OS aparece como falta', (SELECT count(*) = 1 AND min(faltante) = 100 AND min(fornecedor) = 'Brindes Modelo' FROM brindes_da_os('00000000-0000-0000-0000-000000000051')));
INSERT INTO v SELECT 'os', NULL, NULL, comprar_falta_da_os('00000000-0000-0000-0000-000000000051');
SELECT t_ok('um rascunho por fornecedor', (SELECT count(*) = 2 AND bool_and(status = 'rascunho') FROM pedidos_compra WHERE os_id = '00000000-0000-0000-0000-000000000051'));
SELECT t_erro('de novo não repete', $$SELECT comprar_falta_da_os('00000000-0000-0000-0000-000000000051')$$, 'já está em pedido de compra');
SELECT t_erro('OS encerrada não compra', $$SELECT comprar_falta_da_os('00000000-0000-0000-0000-000000000053')$$, 'encerrada');
INSERT INTO v SELECT 'b', p.id, i.id FROM pedidos_compra p JOIN pedido_compra_itens i ON i.pedido_id = p.id WHERE p.os_id = '00000000-0000-0000-0000-000000000051' AND i.material_id IS NULL;
SELECT t_ok('a linha guarda o brinde e o código do fornecedor', (SELECT i.descricao LIKE '%(código C9)' AND i.custo_unitario = 2.5 AND i.catalogo_item_id IS NOT NULL AND p.fornecedor_id IS NOT NULL FROM pedido_compra_itens i JOIN v ON v.item = i.id JOIN pedidos_compra p ON p.id = i.pedido_id WHERE k = 'b'));
SELECT salvar_pedido_compra(id, 'Brindes Modelo', jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 100, 'custo_unitario', 3), '{"material_id":"00000000-0000-0000-0000-000000000024","quantidade":1,"custo_unitario":1}'::jsonb)) FROM v WHERE k = 'b';
SELECT t_ok('revisar o rascunho mantém o brinde', (SELECT count(*) = 2 AND max(custo_unitario) = 3 FROM pedido_compra_itens i JOIN v ON v.id = i.pedido_id WHERE k = 'b'));
SELECT salvar_pedido_compra(id, 'Brindes Modelo', jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 100, 'custo_unitario', 3))) FROM v WHERE k = 'b';
SELECT t_ok('tirar o material do pedido', (SELECT count(*) = 1 FROM pedido_compra_itens i JOIN v ON v.id = i.pedido_id WHERE k = 'b'));
SELECT t_erro('linha de outro pedido', format('SELECT salvar_pedido_compra(%L, %L, %L)', (SELECT id FROM v WHERE k='p1'), 'X', jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 1, 'custo_unitario', 1))), 'não é deste pedido') FROM v WHERE k = 'b';
CREATE TEMP TABLE lotes AS SELECT count(*) n FROM material_lotes;
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 100)), NULL, t_lancar()) WHERE k = 'b';
SELECT t_ok('brinde recebido vira conta e não entra no estoque', (SELECT (t_conta((j->'conta'->>'conta_id')::uuid)).valor = 300 AND j->>'pedido_status' = 'recebido' FROM v WHERE k = 'b') AND (SELECT count(*) FROM material_lotes) = (SELECT n FROM lotes));
SELECT t_ok('e deixa de faltar', (SELECT faltante = 0 AND recebido = 100 FROM brindes_da_os('00000000-0000-0000-0000-000000000051')));
SELECT t_sou('b1');
SELECT t_erro('vendedor não recebe', format('SELECT receber_pedido_compra(%L, %L)', id, '[]'), 'compras.receive') FROM v WHERE k = 'b';
SELECT t_ok('vendedor vê a falta sem o fornecedor', (SELECT fornecedor IS NULL FROM brindes_da_os('00000000-0000-0000-0000-000000000052')));
SELECT t_sou('e1');
SELECT salvar_pedido_compra(NULL, 'Tintas Modelo', '[{"material_id":"00000000-0000-0000-0000-000000000024","quantidade":1,"custo_unitario":777}]', NULL, 'corrida');

-- Compra parcelada (20261222200000). Roda depois de ensaio.sql, no mesmo banco e com as mesmas funções t_*.
\echo == compra parcelada
CREATE FUNCTION t_parcelas(valores numeric[], dias int[] DEFAULT '{10,40,70}') RETURNS jsonb LANGUAGE sql AS $$
  SELECT jsonb_build_object('acao','lancar','parcelas', jsonb_agg(jsonb_strip_nulls(jsonb_build_object('vencimento', hoje_br() + d, 'valor', valores[n])) ORDER BY n))
    FROM unnest(dias) WITH ORDINALITY x(d, n) $$;
CREATE FUNCTION t_grupo(doc text) RETURNS SETOF contas_pagar LANGUAGE sql SECURITY DEFINER AS $$
  SELECT c.* FROM contas_pagar c JOIN compras_fornecedor f ON c.id = f.conta_pagar_id OR c.parcela_grupo = f.conta_pagar_id WHERE f.documento = doc ORDER BY c.parcela_numero $$;
CREATE FUNCTION t_status(doc text, n int, s text) RETURNS void LANGUAGE sql SECURITY DEFINER AS $$
  UPDATE contas_pagar SET status = s::status_conta_pagar WHERE id = (SELECT id FROM t_grupo(doc) WHERE parcela_numero = n) $$;
CREATE FUNCTION t_pago(doc text) RETURNS boolean LANGUAGE sql AS $$ SELECT pago FROM compras_fornecedor WHERE documento = doc $$;
CREATE FUNCTION t_excluir(doc text) RETURNS void LANGUAGE sql AS $$ SELECT excluir_compra_fornecedor(id, 'digitada errado') FROM compras_fornecedor WHERE documento = doc $$;
CREATE FUNCTION t_valores(doc text) RETURNS numeric[] LANGUAGE sql AS $$ SELECT array_agg(valor ORDER BY parcela_numero) FROM t_grupo(doc) $$;
SELECT t_ok('internas novas fechadas', NOT EXISTS (SELECT 1 FROM pg_proc p, unnest(ARRAY['anon','authenticated']) r
  WHERE p.proname IN ('_contas_da_compra','_compra_quitada','_abater_da_compra','_conta_da_compra','_conta_parecida') AND has_function_privilege(r, p.oid, 'EXECUTE')));

SET ROLE authenticated;
SELECT t_sou('a1');
SELECT t_compra('VENDA 100', 1000, t_parcelas(NULL));
SELECT t_ok('uma conta por parcela, com os centavos na primeira', t_valores('VENDA 100') = '{333.34,333.33,333.33}');
SELECT t_ok('número, vencimento, texto e grupo de cada uma', (SELECT array_agg(vencimento - hoje_br() ORDER BY parcela_numero) = '{10,40,70}' AND bool_and(status = 'aberta' AND origem_compra = 'compra_fornecedor')
  AND count(DISTINCT parcela_grupo) = 1 AND min(descricao) LIKE '%(1/3)' AND max(descricao) LIKE '%(3/3)' FROM t_grupo('VENDA 100')));
SELECT t_ok('a compra aponta para a primeira', (SELECT parcela_numero = 1 AND id = parcela_grupo FROM t_da_compra('VENDA 100')));
SELECT t_compra('VENDA 101', 600, t_parcelas('{300,200,100}'));
SELECT t_ok('valores digitados', t_valores('VENDA 101') = '{300,200,100}');
SELECT t_compra('VENDA 102', 55, t_parcelas(NULL, '{5}'));
SELECT t_ok('uma parcela só é conta comum', (SELECT parcela_grupo IS NULL AND parcela_numero IS NULL AND valor = 55 AND descricao NOT LIKE '%/1)' FROM t_da_compra('VENDA 102')));

CREATE TEMP TABLE np AS SELECT t_n() n;
SELECT t_erro('soma errada', $$SELECT t_compra('X', 601, t_parcelas('{300,200,100}'))$$, 'As parcelas somam R$ 600,00, e a compra é de R$ 601,00');
SELECT t_erro('valor pela metade', $$SELECT t_compra('X', 601, t_parcelas('{300,NULL,100}'))$$, 'todas as parcelas');
SELECT t_erro('parcela zerada', $$SELECT t_compra('X', 601, t_parcelas('{601,0,0}'))$$, 'maior que zero');
SELECT t_erro('centavos que não dão para dividir', $$SELECT t_compra('X', 0.02, t_parcelas(NULL))$$, 'maior que zero');
SELECT t_erro('fora de ordem', $$SELECT t_compra('X', 601, t_parcelas(NULL, '{10,5}'))$$, 'parcela 2 precisa vencer depois');
SELECT t_erro('sem data', $$SELECT t_compra('X', 601, '{"acao":"lancar","parcelas":[{"vencimento":""},{}]}')$$, 'vencimento da parcela 1');
SELECT t_erro('parcelas demais', $$SELECT t_compra('X', 601, t_parcelas(NULL, (SELECT array_agg(g) FROM generate_series(1,25) g)))$$, 'No máximo 24');
SELECT t_compra('VENDA 103', 2400, t_parcelas(NULL, (SELECT array_agg(720 + 30 * g) FROM generate_series(0, 23) g)));
SELECT t_ok('24 parcelas cabem', (SELECT count(*) = 24 FROM t_grupo('VENDA 103')));
SELECT t_ok('recusa não deixa nada', t_n() = (SELECT n + 24 FROM np) AND NOT EXISTS (SELECT 1 FROM compras_fornecedor WHERE documento = 'X'));

\echo == parcelada e conta repetida
SELECT t_compra('RESERVA 110', 900, t_parcelas(NULL), 'reserva');
SELECT t_erro('a reserva parcelada que virou venda é avisada pelo total', $$SELECT t_compra('VENDA 110', 900, t_lancar())$$, 'Já existe uma conta de R$ 900,00', 'CP001');
SELECT t_compra('VENDA 110', 900, jsonb_build_object('acao','ligar','conta_id',(t_da_compra('RESERVA 110')).id));
SELECT t_ok('ligar usa as parcelas que já existem', (t_da_compra('VENDA 110')).id = (t_da_compra('RESERVA 110')).id AND (SELECT count(*) = 3 FROM t_grupo('RESERVA 110')));
SELECT t_compra('VENDA 111', 300, t_lancar());
SELECT t_ok('compra com o valor de uma parcela não é repetida', (SELECT count(*) = 1 FROM t_grupo('VENDA 111')));
INSERT INTO contas_pagar (descricao, fornecedor, valor, vencimento) VALUES ('Boleto 2 de 3', 'tintas modelo', 150, hoje_br() + 40);
SELECT t_erro('o boleto que já estava digitado é avisado', $$SELECT t_compra('VENDA 112', 450, t_parcelas(NULL))$$, 'Já existe uma conta de R$ 150,00', 'CP001');
SELECT t_compra('VENDA 112', 450, t_parcelas(NULL) || '{"confirmar_outra": true}');
SELECT t_ok('e a pessoa pode dizer que é outra', t_valores('VENDA 112') = '{150,150,150}');

\echo == parcelada: pagar, devolver e excluir
SELECT t_status('VENDA 101', 1, 'paga'), t_status('VENDA 101', 2, 'paga');
SELECT t_ok('duas pagas de três: a compra não está paga', NOT t_pago('VENDA 101'));
SELECT t_status('VENDA 101', 3, 'paga');
SELECT t_ok('a última paga quita a compra', t_pago('VENDA 101'));
SELECT t_status('VENDA 101', 2, 'aberta');
SELECT t_ok('estornar uma desmarca', NOT t_pago('VENDA 101'));
SELECT t_erro('parcela paga segura o registro', $$SELECT t_excluir('VENDA 101')$$, 'já foi paga');
SELECT t_compra('DEVOLUÇÃO 101', 250, NULL, 'devolucao', (SELECT id FROM compras_fornecedor WHERE documento = 'VENDA 101'));
SELECT t_ok('devolução maior que o aberto: abate o que cabe e diz o resto', t_valores('VENDA 101') = '{300,0,100}' AND t_pago('VENDA 101')
  AND (SELECT observacoes LIKE '%R$ 50,00 passam do que estava em aberto%' FROM compras_fornecedor WHERE documento = 'DEVOLUÇÃO 101'));
SELECT t_excluir('DEVOLUÇÃO 101');
SELECT t_ok('excluir devolve só o que tinha saído', t_valores('VENDA 101') = '{300,200,100}' AND (SELECT status = 'aberta' FROM t_grupo('VENDA 101') WHERE parcela_numero = 2) AND NOT t_pago('VENDA 101'));
SELECT t_compra('DEVOLUÇÃO 100', 400, NULL, 'devolucao', (SELECT id FROM compras_fornecedor WHERE documento = 'VENDA 100'));
SELECT t_ok('abate da última para a primeira', t_valores('VENDA 100') = '{333.34,266.66,0}' AND (SELECT status = 'cancelada' FROM t_grupo('VENDA 100') WHERE parcela_numero = 3));
SELECT t_status('VENDA 100', 2, 'paga');
SELECT t_erro('parcela abatida e paga segura a devolução', $$SELECT t_excluir('DEVOLUÇÃO 100')$$, 'já foi paga');
SELECT t_status('VENDA 100', 2, 'aberta');
SELECT t_excluir('DEVOLUÇÃO 100');
SELECT t_ok('e volta tudo', t_valores('VENDA 100') = '{333.34,333.33,333.33}' AND (SELECT bool_and(status = 'aberta') FROM t_grupo('VENDA 100')));
RESET ROLE; INSERT INTO contas_pagar_anexos (conta_pagar_id) SELECT id FROM t_grupo('VENDA 100') WHERE parcela_numero = 2; SET ROLE authenticated;
SELECT t_erro('anexo em qualquer parcela segura', $$SELECT t_excluir('VENDA 100')$$, 'arquivo anexado');
RESET ROLE; DELETE FROM contas_pagar_anexos; SET ROLE authenticated;
UPDATE np SET n = t_n();
SELECT t_excluir('VENDA 100');
SELECT t_ok('excluir a compra tira todas as parcelas', t_n() = (SELECT n - 3 FROM np));

\echo == pedido de compra parcelado
SELECT t_sou('e1');
CREATE TEMP TABLE v (k text PRIMARY KEY, id uuid, item uuid, j jsonb);
INSERT INTO v SELECT 'pp', (r->>'pedido_id')::uuid FROM salvar_pedido_compra(NULL, 'Tintas Modelo', '[{"material_id":"00000000-0000-0000-0000-000000000024","quantidade":10,"custo_unitario":100}]') r;
UPDATE v SET item = (SELECT id FROM pedido_compra_itens WHERE pedido_id = v.id) WHERE k = 'pp';
UPDATE v SET j = receber_pedido_compra(id, jsonb_build_array(jsonb_build_object('item_id', item, 'quantidade', 10)), 'NF 9', t_parcelas(NULL) || '{"valor": 1010}') WHERE k = 'pp';
RESET ROLE;
SELECT t_ok('total da nota dividido, todas ligadas ao pedido', (SELECT count(*) = 3 AND sum(c.valor) = 1010 AND max(c.valor) = 336.68 AND bool_and(c.origem_compra = 'pedido_compra' AND c.descricao LIKE '%NF 9 (_/3)')
  FROM contas_pagar c JOIN v ON v.id = c.pedido_compra_id WHERE k = 'pp') AND (SELECT (j->'conta'->>'parcelas')::int = 3 FROM v WHERE k = 'pp'));
SELECT t_ok('parcela de matéria-prima também fica fora do custo fixo', (ponto_de_equilibrio()->>'custo_fixo')::numeric = (SELECT coalesce(sum(valor), 0) FROM contas_pagar WHERE status <> 'cancelada'
  AND vencimento >= date_trunc('month', hoje_br()) AND vencimento < date_trunc('month', hoje_br()) + interval '1 month' AND NOT (origem_compra IS NOT NULL AND categoria = 'materia_prima')));

-- Cenários. Cada linha "OK" é uma conferência; a primeira que falhar para tudo.
CREATE FUNCTION t_sou(n text) RETURNS void LANGUAGE sql AS $$ SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
CREATE FUNCTION t_ok(b boolean, que text) RETURNS text LANGUAGE plpgsql AS $$ BEGIN IF b IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', que; END IF; RETURN 'OK ' || que; END $$;
CREATE FUNCTION t_recusa(cmd text, trecho text) RETURNS text LANGUAGE plpgsql AS $$ BEGIN
  BEGIN EXECUTE cmd; EXCEPTION WHEN OTHERS THEN
    IF SQLERRM ILIKE '%' || trecho || '%' THEN RETURN 'OK recusa: ' || trecho; END IF; RAISE EXCEPTION 'FALHOU: outra recusa: %', SQLERRM; END;
  RAISE EXCEPTION 'FALHOU: aceitou %', cmd; END $$;
CREATE FUNCTION t_id(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$ SELECT ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;

-- extrato
INSERT INTO pagamentos (valor, data_pagamento, status) VALUES (100, hoje_br(), 'pago');
INSERT INTO caixa_movimentos (id, tipo, origem, descricao, categoria, valor, data, pagamento_id) VALUES
 (t_id(1), 'entrada', 'extrato', 'REDE', 'banco', 100, hoje_br(), NULL), (t_id(2), 'saida', 'extrato', 'TARIFA', 'banco', 10, hoje_br(), NULL),
 (t_id(3), 'entrada', 'extrato', 'PIX', 'banco', 50, hoje_br(), (SELECT id FROM pagamentos LIMIT 1)), (t_id(4), 'saida', 'manual', 'X', 'geral', 5, hoje_br(), NULL);
SELECT t_sou('a1');
SELECT t_ok((SELECT sum(valor) FROM vw_fluxo_caixa WHERE tipo = 'entrada') = 200, 'antes: a mesma venda soma duas vezes');
SELECT classificar_linha_do_extrato(t_id(1), 'venda_ja_registrada');
SELECT t_ok((SELECT sum(valor) FROM vw_fluxo_caixa WHERE tipo = 'entrada') = 100, 'depois: soma uma vez');
SELECT classificar_linha_do_extrato(t_id(1), 'aporte_do_socio');
SELECT t_ok((SELECT sum(valor) FROM vw_fluxo_caixa WHERE tipo = 'entrada') = 200, 'aporte continua somando');
SELECT classificar_linha_do_extrato(t_id(1), NULL);
SELECT t_ok((SELECT motivo_extrato IS NULL FROM caixa_movimentos WHERE id = t_id(1)), 'motivo pode ser tirado');
SELECT t_recusa($$SELECT classificar_linha_do_extrato(t_id(2), 'aporte_do_socio')$$, 'não serve para esta linha');
SELECT t_recusa($$SELECT classificar_linha_do_extrato(t_id(3), 'outro')$$, 'já está ligada');
SELECT t_recusa($$SELECT classificar_linha_do_extrato(t_id(4), 'outro')$$, 'Só linha de extrato');
SELECT t_sou('a2'); SELECT t_recusa($$SELECT classificar_linha_do_extrato(t_id(2), 'tarifa')$$, 'do financeiro');

-- contato que já é cliente
INSERT INTO clientes (id, nome, telefone_normalizado, whatsapp_principal, ativo) VALUES (t_id(11), 'Ana', '96911111111', NULL, true), (t_id(12), 'Beto', NULL, '(96) 92222-2222', true),
 (t_id(13), 'Caio 1', '96933333333', NULL, true), (t_id(14), 'Caio 2', '96933333333', NULL, true), (t_id(15), 'Equipe', '96900000000', NULL, true), (t_id(16), 'Inativo', '96944444444', NULL, false);
INSERT INTO leads (id, nome, status, etapa, telefone_normalizado) VALUES (t_id(21), 'ana', 'em_atendimento', 'em_atendimento', '96911111111'), (t_id(22), 'beto', 'novo', 'novo', '96922222222'),
 (t_id(23), 'caio', 'novo', 'novo', '96933333333'), (t_id(24), 'equipe', 'novo', 'novo', '96900000000'), (t_id(25), 'inativo', 'novo', 'novo', '96944444444'), (t_id(26), 'perdido', 'perdido', 'perdido', '96911111111'), (t_id(27), 'sem telefone', 'novo', 'novo', NULL);
INSERT INTO orcamentos (lead_id, cliente_id, status, aprovado_em) VALUES (t_id(21), t_id(11), 'aprovado', now());
SELECT t_ok((SELECT array_agg(lead_id ORDER BY lead_id) = ARRAY[t_id(21), t_id(22)] FROM leads_que_ja_sao_clientes()), 'sugere só os dois que apontam para um cliente');
SELECT ligar_lead_ao_cliente(t_id(21), t_id(11));
SELECT t_ok((SELECT status = 'ganho' AND cliente_id = t_id(11) FROM leads WHERE id = t_id(21)), 'com orçamento aprovado vira ganho');
SELECT ligar_lead_ao_cliente(t_id(22), t_id(12));
SELECT t_ok((SELECT status = 'novo' AND cliente_id = t_id(12) FROM leads WHERE id = t_id(22)), 'pelo telefone segue aberto');
SELECT t_ok((ligar_lead_ao_cliente(t_id(22), t_id(12)) ->> 'idempotent')::boolean, 'segundo clique não faz nada');
SELECT t_recusa($$SELECT ligar_lead_ao_cliente(t_id(23), t_id(13))$$, 'não batem mais');
SELECT t_ok((SELECT count(*) = 2 FROM eventos_negocio WHERE tipo = 'lead_ligado_ao_cliente'), 'fica no histórico');
SELECT marcar_lead_perdido(t_id(22), 'achou caro');
SELECT t_ok((SELECT status = 'perdido' AND cliente_id = t_id(12) FROM leads WHERE id = t_id(22)), 'contato ligado pelo telefone pode ser perdido');
SELECT t_recusa($$SELECT marcar_lead_perdido(t_id(21), 'x')$$, 'já virou cliente');
SELECT t_ok((converter_lead_em_cliente(t_id(22), '{}', true) ->> 'idempotent')::boolean, 'perdido não é convertido');
INSERT INTO leads (id, nome, status, etapa, telefone_normalizado, cliente_id) VALUES (t_id(28), 'dora', 'em_atendimento', 'em_atendimento', '96911111111', t_id(12));
SELECT t_ok((SELECT r ->> 'orcamento_id' IS NOT NULL AND (r ->> 'cliente_id')::uuid = t_id(12) FROM (SELECT converter_lead_em_cliente(t_id(28), '{}', true) r) x), 'contato ligado e aberto abre o orçamento do cliente ligado');
SELECT t_ok((SELECT l.status = 'ganho' AND (SELECT count(*) FROM orcamentos o WHERE o.lead_id = l.id AND o.cliente_id = t_id(12)) = 1 FROM leads l WHERE id = t_id(28)) AND (SELECT count(*) = 6 FROM clientes), 'vira ganho sem cadastro novo');
SELECT t_ok((converter_lead_em_cliente(t_id(28), '{}', true) ->> 'idempotent')::boolean, 'converter de novo não abre outro');
SELECT t_sou('a3'); SELECT t_recusa($$SELECT * FROM leads_que_ja_sao_clientes()$$, 'Permissão'); SELECT t_recusa($$SELECT ligar_lead_ao_cliente(t_id(22), t_id(12))$$, 'Permissão');

-- data real de saída
INSERT INTO ordens_servico (id, numero, finalidade, status, data_entrega_real) VALUES (t_id(31), 1, 'venda', 'aguardando_retirada', NULL), (t_id(32), 2, 'venda', 'em_entrega', '2026-12-01 10:00-03'), (t_id(33), 3, 'uso_interno', 'fila_producao', NULL), (t_id(34), 4, 'venda', 'concluido', NULL);
UPDATE ordens_servico SET status = 'concluido';
SELECT t_ok((SELECT data_entrega_real IS NOT NULL FROM ordens_servico WHERE numero = 1), 'venda concluída ganha a data');
SELECT t_ok((SELECT data_entrega_real = '2026-12-01 10:00-03' FROM ordens_servico WHERE numero = 2), 'data já registrada não muda');
SELECT t_ok((SELECT bool_and(data_entrega_real IS NULL) FROM ordens_servico WHERE numero IN (3, 4)), 'interna e antiga ficam como estão');

-- nota fiscal
SELECT t_sou('a1');
SELECT registrar_nota_fiscal_da_os(t_id(31), 'nfe', ' 123 ', hoje_br(), 250.5, '1', repeat('1234 ', 11), 'notas-fiscais/a.pdf');
SELECT t_ok((SELECT numero = '123' AND length(chave) = 44 FROM os_notas_fiscais), 'nota guardada e limpa');
SELECT t_recusa($$SELECT registrar_nota_fiscal_da_os(t_id(32), 'nfe', '123', hoje_br(), 10, '1')$$, 'guardada na OS nº 1');
SELECT t_recusa($$SELECT registrar_nota_fiscal_da_os(t_id(33), 'nfe', '9', hoje_br(), 10)$$, 'OS interna');
SELECT t_recusa($$SELECT registrar_nota_fiscal_da_os(t_id(32), 'nfe', '9', hoje_br() + 1, 10)$$, 'futuro');
SELECT t_recusa($$SELECT registrar_nota_fiscal_da_os(t_id(32), 'nfe', '9', hoje_br(), 0)$$, 'Confira os dados');
SELECT t_recusa($$SELECT registrar_nota_fiscal_da_os(t_id(32), 'nfe', '9', hoje_br(), 10, NULL, '123')$$, 'Confira os dados');
SELECT t_recusa($$SELECT cancelar_nota_fiscal_da_os((SELECT id FROM os_notas_fiscais), ' ')$$, 'motivo');
SELECT cancelar_nota_fiscal_da_os((SELECT id FROM os_notas_fiscais), 'valor errado');
SELECT registrar_nota_fiscal_da_os(t_id(32), 'nfe', '123', hoje_br(), 10, '1');
SELECT t_ok((SELECT count(*) = 2 FROM os_notas_fiscais), 'cancelada libera o número e continua guardada');
SELECT t_sou('a2'); SELECT t_recusa($$SELECT registrar_nota_fiscal_da_os(t_id(32), 'nfe', '9', hoje_br(), 10)$$, 'do financeiro');
SET ROLE authenticated; SELECT t_ok((SELECT count(*) = 0 FROM os_notas_fiscais), 'vendedor não lê nota'); SELECT t_sou('a1'); SELECT t_ok((SELECT count(*) = 2 FROM os_notas_fiscais), 'financeiro lê');
SELECT t_recusa($$INSERT INTO os_notas_fiscais (os_id, tipo, numero, emitida_em, valor) VALUES (t_id(32), 'nfe', '7', hoje_br(), 1)$$, 'permission denied');
RESET ROLE; SET ROLE anon; SELECT t_recusa($$SELECT leads_que_ja_sao_clientes()$$, 'permission denied'); SELECT t_recusa($$SELECT _leads_que_ja_sao_clientes()$$, 'permission denied'); RESET ROLE;

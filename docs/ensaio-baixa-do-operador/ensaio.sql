-- Cenários. Cada linha "OK" é uma conferência; a primeira que falhar para tudo.
CREATE FUNCTION t_sou(n text) RETURNS void LANGUAGE sql AS $$ SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000' || n, false) $$;
CREATE FUNCTION t_ok(b boolean, que text) RETURNS text LANGUAGE plpgsql AS $$ BEGIN IF b IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', que; END IF; RETURN 'OK ' || que; END $$;
CREATE FUNCTION t_recusa(cmd text, trecho text) RETURNS text LANGUAGE plpgsql AS $$ BEGIN
  BEGIN EXECUTE cmd; EXCEPTION WHEN OTHERS THEN
    IF SQLERRM ILIKE '%' || trecho || '%' THEN RETURN 'OK recusa: ' || trecho; END IF; RAISE EXCEPTION 'FALHOU: outra recusa: %', SQLERRM; END;
  RAISE EXCEPTION 'FALHOU: aceitou %', cmd; END $$;
CREATE FUNCTION t_id(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$ SELECT ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;

-- baixa por quem trabalhou na OS
INSERT INTO materiais VALUES (t_id(1), 'Lona', 'm2', 50, 0);
INSERT INTO ordens_servico (id, numero, titulo, status) VALUES (t_id(11), 11, 'Banner', 'em_producao'), (t_id(12), 12, 'De outro', 'em_producao'), (t_id(13), 13, 'Fechada', 'concluido');
INSERT INTO os_materiais_previstos (os_id, material_id, quantidade, unidade, custo_unitario_previsto) SELECT t_id(n), t_id(1), 2, 'm2', 9 FROM generate_series(11, 13) n;
INSERT INTO material_lotes (material_id, quantidade, unidade, custo_unitario_snapshot) VALUES (t_id(1), 50, 'm2', 10);
INSERT INTO apontamentos_producao (os_id, operador_id, finalizado_em) VALUES (t_id(11), '00000000-0000-0000-0000-0000000000a1', now()), (t_id(13), '00000000-0000-0000-0000-0000000000a1', now());
SELECT t_sou('a1');
SELECT t_ok(pode_baixar_material_da_os(t_id(11)) AND NOT pode_baixar_material_da_os(t_id(12)) AND NOT pode_baixar_material_da_os(t_id(13)), 'operador: só a OS aberta em que trabalhou');
SELECT t_ok((SELECT quantidade = 2 FROM material_previsto_para_baixa(t_id(11))), 'vê material e quantidade');
SELECT t_recusa($$SELECT * FROM material_previsto_para_baixa(t_id(12))$$, 'trabalhou nesta OS');
SELECT t_recusa($$SELECT baixar_estoque_os(t_id(12))$$, 'Permissão necessária');
SELECT t_recusa($$SELECT baixar_estoque_os(t_id(13))$$, 'Permissão necessária');
SELECT baixar_estoque_os(t_id(11), jsonb_build_array(jsonb_build_object('material_id', t_id(1), 'quantidade', 1.5)));
SELECT t_ok((SELECT quantidade = 48.5 FROM material_lotes) AND (SELECT total = 15 FROM custos_operacionais_os), 'baixa sem reserva anterior: reserva, tira do lote e lança o custo real');
SELECT t_ok((SELECT usuario_id = '00000000-0000-0000-0000-0000000000a1' FROM movimentacoes_estoque), 'fica no nome do operador');
SELECT t_recusa($$SELECT baixar_estoque_os(t_id(11))$$, 'já foi baixado');
SELECT t_sou('a3'); SELECT t_recusa($$SELECT baixar_estoque_os(t_id(12))$$, 'Permissão necessária');
SELECT set_config('request.jwt.claim.sub', '', false); SELECT t_recusa($$SELECT baixar_estoque_os(t_id(12))$$, 'não autenticado');
SELECT t_sou('a2'); SELECT t_recusa($$SELECT baixar_estoque_os(t_id(12))$$, 'falta material');
SELECT baixar_estoque_os(t_id(13)); SELECT t_ok((SELECT count(*) = 2 FROM movimentacoes_estoque), 'estoque: segue baixando OS fechada como antes');

-- fila das máquinas
INSERT INTO maquinas VALUES (t_id(21), 'Plotter', true, 160), (t_id(22), 'Laser', true, 160), (t_id(23), 'Velha', false, 160);
INSERT INTO ordens_servico (id, numero, status) VALUES (t_id(14), 14, 'aguardando_retirada');
INSERT INTO maquinas_agenda (maquina_id, os_id, status, inicio_previsto, fim_previsto, minutos_previstos) VALUES
 (t_id(21), t_id(12), 'agendado', now() - interval '20 days', now() - interval '19 days', 1500), (t_id(21), t_id(13), 'agendado', now(), now(), 6000),
 (t_id(21), t_id(14), 'agendado', now(), now(), 6000), (t_id(21), t_id(12), 'cancelado', now(), now(), 6000);
SELECT t_ok((SELECT horas_na_fila = 25 AND os_na_fila = 1 FROM fila_das_maquinas() WHERE maquina = 'Plotter'), 'conta a reserva vencida de OS aberta, não a de OS que já saiu');
SELECT t_ok((SELECT count(*) FROM generate_series(hoje_br(), (SELECT livre_em - 1 FROM fila_das_maquinas() WHERE maquina = 'Plotter'), interval '1 day') d WHERE extract(isodow FROM d) < 6) = 3, '25 h são 3 dias úteis cheios de fila');
INSERT INTO maquinas VALUES (t_id(24), 'UV', true, 160), (t_id(25), 'Router', true, 160);
INSERT INTO maquinas_agenda (maquina_id, status, inicio_previsto, fim_previsto, minutos_previstos, manutencao_id) VALUES
 (t_id(24), 'em_producao', now() - interval '2 days', now() - interval '1 day', 60, t_id(51)), (t_id(25), 'agendado', now() - interval '2 days', now() - interval '1 day', 60, t_id(52));
SELECT t_ok((SELECT em_manutencao FROM fila_das_maquinas() WHERE maquina = 'UV') AND (SELECT NOT em_manutencao AND horas_na_fila = 0 FROM fila_das_maquinas() WHERE maquina = 'Router'), 'manutenção começada e passada do prazo segura a máquina; a que nem começou não');
DELETE FROM maquinas WHERE id IN (t_id(24), t_id(25));
SELECT t_ok((SELECT count(*) = 2 AND min(horas_na_fila) = 0 FROM fila_das_maquinas()), 'máquina sem fila aparece com zero, a desativada não');
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000ff', false); SELECT t_recusa($$SELECT * FROM fila_das_maquinas()$$, 'Acesso negado');

-- lembrete das 9h
SELECT t_ok(_lembrete_das_ligacoes('financeiro') IS NULL AND _lembrete_das_ligacoes('operacao') IS NULL, 'nada pendente, nada escrito');
INSERT INTO clientes VALUES (t_id(31), 'Ana');
INSERT INTO ordens_servico (id, numero, status, cliente_id, responsavel_id, created_at) VALUES (t_id(15), 15, 'entrada', t_id(31), NULL, now() - interval '3 days'), (t_id(16), 16, 'entrada', t_id(31), NULL, now()),
 (t_id(17), 17, 'entrada', t_id(31), NULL, now() - interval '3 days'), (t_id(18), 18, 'design', t_id(31), '00000000-0000-0000-0000-0000000000a4', now());
INSERT INTO pagamentos (id, os_id, valor, data_pagamento, status) VALUES (t_id(41), t_id(15), 100, hoje_br(), 'pago'), (t_id(42), t_id(16), 50, hoje_br(), 'pago'), (t_id(43), t_id(17), 70, hoje_br(), 'pago');
INSERT INTO pagamentos (os_id, valor, data_pagamento, status, pagamento_estornado_id) VALUES (t_id(17), -70, hoje_br(), 'pago', t_id(43));
INSERT INTO caixa_movimentos (origem, data, valor) VALUES ('extrato', hoje_br() - 10, 1), ('manual', hoje_br(), 1);
SELECT t_ok(_lembrete_das_ligacoes('operacao') LIKE '%gestor: 1.%OS #15 · Ana · pagou R$ 100,00%OS #18 · Saiu%' AND _lembrete_das_ligacoes('operacao') NOT LIKE '%#17%', 'paga há mais de 1 dia entra; a de hoje e a estornada não');
SELECT t_ok(_lembrete_das_ligacoes('financeiro') LIKE '%há 10 dias%2 pagamentos sem conferir%R$ 150,00%', 'extrato parado, sem contar estornado');
SELECT lembretes_da_equipe();
SELECT t_ok((SELECT count(*) = 2 FROM avisos_de_mentira) AND EXISTS (SELECT 1 FROM avisos_de_mentira WHERE gatilho = 'lembrete_financeiro' AND ctx ->> 'resumo' LIKE '%Extrato do banco parado%')
 AND EXISTS (SELECT 1 FROM avisos_de_mentira WHERE gatilho = 'lembrete_operacao' AND ctx ->> 'resumo' LIKE 'Clientes que já pagaram%Fila de produção%'), 'o lembrete inteiro roda e leva as linhas novas');
UPDATE caixa_movimentos SET data = hoje_br() - 7 WHERE origem = 'extrato';
SELECT t_ok(_lembrete_das_ligacoes('financeiro') IS NULL, 'até 7 dias não avisa');
SET ROLE authenticated; SELECT t_recusa($$SELECT _lembrete_das_ligacoes('operacao')$$, 'permission denied'); RESET ROLE;

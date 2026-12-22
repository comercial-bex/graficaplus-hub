\set QUIET on
\pset tuples_only on
\o /dev/null
SELECT set_config('t.uid', u(1)::text, false);
\echo '== 1. forçar a etapa'
SELECT recusa('sem permissão', $$SELECT set_config('t.uid', u(3)::text, true); SELECT forcar_transicao_os(u(105), 'em_producao', 'motivo bem explicado')$$, 'Permissão necessária');
SELECT recusa('motivo curto', $$SELECT forcar_transicao_os(u(105), 'em_producao', 'ok')$$, 'Explique o motivo');
SELECT recusa('etapa inventada', $$SELECT forcar_transicao_os(u(105), 'finalizado', 'motivo bem explicado')$$, 'Etapa desconhecida');
SELECT recusa('concluir não se força', $$SELECT forcar_transicao_os(u(105), 'concluido', 'motivo bem explicado')$$, 'Finalizar pedido');
SELECT forcar_transicao_os(u(105), 'em_producao', 'motivo bem explicado');
SELECT confere('a etapa de verdade muda, e o resumo antigo não', (SELECT status = 'em_producao' AND status_geral = 'entrada' FROM ordens_servico WHERE id = u(105)));
SELECT confere('a trava ignorada fica escrita', (SELECT dados_posteriores->'validacoes_ignoradas' = '["sem_arquivo_final"]' FROM eventos_negocio WHERE os_id = u(105) AND tipo = 'excecao_status'));
SELECT recusa('a porta fecha depois', $$UPDATE ordens_servico SET status = 'pausado' WHERE id = u(105)$$, 'bloqueada');
INSERT INTO ordens_servico (id, numero, status, finalidade) VALUES (u(120), 20, 'entrada', 'venda'), (u(121), 21, 'concluido', 'venda');
SELECT recusa('não substitui a validação do gestor', $$SELECT forcar_transicao_os(u(120), 'em_producao', 'motivo bem explicado')$$, 'validada pelo gestor');
SELECT recusa('concluída não volta', $$SELECT forcar_transicao_os(u(121), 'em_producao', 'motivo bem explicado')$$, 'não volta');

\echo '== 2. conciliar à mão'
INSERT INTO caixa_movimentos (id, tipo, origem, descricao, valor, conta_id, realizado) VALUES
  (u(600), 'saida', 'extrato', 'PIX ENVIADO', 80, u(30), true), (u(601), 'saida', 'manual', 'Tinta', 80, NULL, true),
  (u(602), 'saida', 'manual', 'Outro valor', 81, NULL, true), (u(603), 'entrada', 'manual', 'Entrada', 80, NULL, true),
  (u(604), 'saida', 'manual', 'Outra conta', 80, u(31), true), (u(605), 'saida', 'extrato', 'PIX 2', 80, u(30), true), (u(606), 'saida', 'manual', 'Prevista', 80, NULL, false);
INSERT INTO banco_transacoes (id, conta_id, valor, tipo, conciliado, caixa_movimento_id) VALUES (u(700), u(30), 80, 'debito', true, u(600)), (u(701), u(30), 80, 'debito', true, u(605));
SELECT recusa('quem não vê o caixa', $$SELECT set_config('t.uid', u(2)::text, true); SELECT conciliar_transacao(u(700), u(601))$$, 'do financeiro');
SELECT recusa('valor diferente', $$SELECT conciliar_transacao(u(700), u(602))$$, 'Valores não batem');
SELECT recusa('entrada com saída', $$SELECT conciliar_transacao(u(700), u(603))$$, 'Entrada só se liga');
SELECT recusa('outra conta', $$SELECT conciliar_transacao(u(700), u(604))$$, 'outra conta');
SELECT recusa('ainda previsto', $$SELECT conciliar_transacao(u(700), u(606))$$, 'previsto');
SELECT conciliar_transacao(u(700), u(601));
SELECT confere('liga à linha certa e a repetida sai', (SELECT caixa_movimento_id = u(601) AND conciliado FROM banco_transacoes WHERE id = u(700)) AND NOT EXISTS (SELECT 1 FROM caixa_movimentos WHERE id = u(600)));
SELECT confere('a repetida fica guardada no histórico', EXISTS (SELECT 1 FROM logs_auditoria WHERE entidade = 'caixa_movimentos' AND acao = 'delete' AND entidade_id = u(600)));
SELECT confere('repetir não faz nada', (conciliar_transacao(u(700), u(601))->>'idempotent')::boolean);
SELECT recusa('movimento já usado', $$SELECT conciliar_transacao(u(701), u(601))$$, 'já está ligado a outro');
SELECT recusa('ligação conferida não se troca', $$INSERT INTO caixa_movimentos (id, tipo, origem, valor) VALUES (u(607), 'saida', 'manual', 80); SELECT conciliar_transacao(u(700), u(607))$$, 'movimento conferido');

-- As automáticas ligam a linha do extrato pela conta (u(800)) ou pelo pagamento (u(801)); a segunda linha igual não pode entrar.
INSERT INTO caixa_movimentos (id, tipo, origem, valor, conta_id, conta_pagar_id, pagamento_id) VALUES
  (u(610), 'saida', 'conta_pagar', 90, u(30), u(800), NULL), (u(611), 'saida', 'extrato', 90, u(30), u(800), NULL), (u(612), 'saida', 'extrato', 90, u(30), NULL, NULL),
  (u(613), 'entrada', 'pagamento', 90, u(30), NULL, u(801)), (u(614), 'entrada', 'extrato', 90, u(30), NULL, u(801)), (u(615), 'entrada', 'extrato', 90, u(30), NULL, NULL),
  (u(616), 'saida', 'conta_pagar', 90, u(30), u(802), NULL);
INSERT INTO banco_transacoes (id, conta_id, valor, tipo, conciliado, caixa_movimento_id) VALUES
  (u(710), u(30), 90, 'debito', true, u(611)), (u(711), u(30), 90, 'debito', true, u(612)), (u(712), u(30), 90, 'credito', true, u(614)), (u(713), u(30), 90, 'credito', true, u(615));
SELECT recusa('conta que a automática já ligou', $$SELECT conciliar_transacao(u(711), u(610))$$, 'já está ligado a outro');
SELECT recusa('pagamento que a automática já ligou', $$SELECT conciliar_transacao(u(713), u(613))$$, 'já está ligado a outro');
SELECT confere('nenhuma linha saiu do caixa', (SELECT count(*) FROM caixa_movimentos WHERE id IN (u(612), u(615))) = 2);
SELECT confere('conta paga ainda sem extrato aceita a ligação', (conciliar_transacao(u(711), u(616))->>'removeu_repetido')::boolean);

\echo '== 3. baixa, estorno e nova baixa'
SELECT reservar_materiais_os_interno(u(101), u(1));
SELECT baixar_estoque_os(u(101), jsonb_build_array(jsonb_build_object('material_id', u(10), 'quantidade', 1.5), jsonb_build_object('material_id', u(11), 'quantidade', 20)));
SELECT recusa('segunda baixa', $$SELECT baixar_estoque_os(u(101))$$, 'já foi baixado');
SELECT confere('fechar não pede baixa', fechar_os(u(101)) = 'false');
SELECT estornar_baixa_estoque_os((SELECT id FROM movimentacoes_estoque WHERE os_id = u(101) AND material_id = u(10) AND tipo = 'saida'), 'medida errada');
SELECT recusa('estorno de só uma parte não abre nova baixa', $$SELECT baixar_estoque_os(u(101))$$, 'já foi baixado');
SELECT estornar_baixa_estoque_os((SELECT id FROM movimentacoes_estoque WHERE os_id = u(101) AND material_id = u(11) AND tipo = 'saida'), 'medida errada');
SELECT confere('estorno devolve o saldo e o custo', (SELECT estoque FROM materiais WHERE id = u(10)) = 10 AND (SELECT sum(total) FROM custos_operacionais_os WHERE os_id = u(101)) = 0);
SELECT confere('fechar volta a pedir a baixa', fechar_os(u(101)) = 'true');
SELECT baixar_estoque_os(u(101), jsonb_build_array(jsonb_build_object('material_id', u(10), 'quantidade', 1.8), jsonb_build_object('material_id', u(11), 'quantidade', 20)));
SELECT confere('a nova baixa tira a quantidade certa', (SELECT estoque FROM materiais WHERE id = u(10)) = 8.2 AND (SELECT sum(total) FROM custos_operacionais_os WHERE os_id = u(101)) = 46);
SELECT confere('a reserva bate com o lote', (SELECT quantidade_reservada FROM material_lotes WHERE material_id = u(10)) = (SELECT sum(quantidade - quantidade_baixada) FROM estoque_reservas WHERE material_id = u(10) AND status IN ('reservada', 'parcial')));

\echo '== 4. material obrigatório'
INSERT INTO arquivos SELECT u(100 + n), true FROM generate_series(1, 9) n;
SELECT confere('OS sem marcação não trava, nem sem estoque', os_bloqueios_para(u(102), 'em_producao') = '[]');
UPDATE os_materiais_previstos SET quantidade = 50 WHERE os_id = u(102) AND material_id = u(10);
SELECT confere('falta material, mas ninguém marcou', os_bloqueios_para(u(102), 'em_producao') = '[]');
INSERT INTO os_materiais_obrigatorios (os_id, material_id, quantidade) VALUES (u(102), u(10), 2), (u(103), u(10), 2);
SELECT confere('marcado e em falta trava', os_bloqueios_para(u(102), 'em_producao')->0->>'codigo' = 'material_insuficiente');
SELECT confere('marcado e com saldo passa', os_bloqueios_para(u(103), 'em_producao') = '[]');
SELECT reservar_materiais_os_interno(u(103), u(1));
SELECT reservar_materiais_os_interno(u(102), u(1));
SELECT confere('o separado para outra OS não conta; o desta conta', os_bloqueios_para(u(103), 'em_producao') = '[]' AND (SELECT sum(quantidade - quantidade_reservada) FROM material_lotes WHERE material_id = u(10)) = 0);
SELECT liberar_reservas_da_os(u(102), 'ensaio');
SELECT baixar_estoque_os(u(103));
SELECT confere('depois da própria baixa não acusa falta', NOT EXISTS (SELECT 1 FROM os_materiais_obrigatorios_em_falta(u(103))));
SELECT set_config('app.avancar_os_status', 'on', false);
UPDATE ordens_servico SET status = 'em_producao' WHERE id = u(102);
SELECT confere('quem já produz não para', os_bloqueios_para(u(102), 'em_acabamento') = '[]');
SELECT confere('quem marcou fica no histórico', EXISTS (SELECT 1 FROM logs_auditoria WHERE entidade = 'os_materiais_obrigatorios' AND acao = 'insert'));

\echo '== 5. Flexi'
SELECT confere('trabalho antigo: sem tempo', rip_contar_tempo(u(1), u(500)) = '{"contado": false, "motivo": "anterior"}');
SELECT job(501, now() - interval '30 days');
SELECT rip_decidir_vinculo(u(1), u(501), 'confirmar', u(304), NULL);
SELECT confere('print antigo reimportado: sem tempo', rip_contar_tempo(u(1), u(501))->>'motivo' = 'anterior');
SELECT confere('trabalho antigo: sem material', NOT EXISTS (SELECT 1 FROM flexi_medido_da_os(u(104))));
SELECT job(502, clock_timestamp());
SELECT confere('sem confirmar: nada', rip_contar_tempo(u(3), u(502))->>'motivo' = 'sem_orcamento_confirmado');
SELECT recusa('sem permissão', $$SELECT rip_contar_tempo(u(2), u(502))$$, 'não conta tempo');
SELECT rip_decidir_vinculo(u(1), u(502), 'confirmar', u(304), NULL);
INSERT INTO maquinas_agenda (maquina_id, os_id, status, inicio_previsto, fim_previsto) VALUES (u(20), u(104), 'agendado', now(), now() + interval '1 hour');
SELECT confere('conta 9 minutos (1,5 m² a 10 m²/h)', rip_contar_tempo(u(3), u(502)) @> '{"contado": true, "minutos": 9}');
SELECT confere('custo de máquina e agenda', (SELECT sum(total) FROM custos_operacionais_os WHERE os_id = u(104)) = 9 AND (SELECT status = 'concluido' AND minutos_reais = 9 FROM maquinas_agenda));
SELECT confere('não conta duas vezes', rip_contar_tempo(u(3), u(502))->>'motivo' = 'ja_contado' AND (SELECT count(*) FROM apontamentos_producao) = 1);
SELECT confere('a baixa da OS recebe a metragem medida', (SELECT material_id = u(10) AND medido = 1.5 AND previsto_dos_itens = 2 AND completo FROM flexi_medido_da_os(u(104))));
SELECT confere('a tela lê OS e minutos', (SELECT os_numero = 4 AND minutos = 9 AND motivo IS NULL FROM flexi_situacao_dos_jobs(ARRAY[u(502)])));
SELECT confere('o estoque não mexeu', NOT EXISTS (SELECT 1 FROM movimentacoes_estoque WHERE os_id = u(104)));
UPDATE rip_job_vinculos SET orcamento_item_id = NULL WHERE rip_job_id = u(502);
SELECT confere('editar o orçamento não desfaz o tempo', (SELECT count(*) FROM apontamentos_producao) = 1);
SELECT rip_decidir_vinculo(u(1), u(502), 'confirmar', u(304), NULL);
SELECT rip_decidir_vinculo(u(1), u(502), 'reabrir', NULL, NULL);
SELECT confere('desfazer o vínculo tira tempo, custo e devolve a agenda', NOT EXISTS (SELECT 1 FROM apontamentos_producao) AND NOT EXISTS (SELECT 1 FROM custos_operacionais_os WHERE os_id = u(104)) AND (SELECT status = 'agendado' FROM maquinas_agenda));
SELECT rip_decidir_vinculo(u(1), u(502), 'confirmar', u(306), NULL);
INSERT INTO apontamentos_producao (os_id, maquina_id, etapa, finalizado_em) VALUES (u(106), u(20), 'Impressão', now());
SELECT confere('gente já apontou: não soma', rip_contar_tempo(u(3), u(502))->>'motivo' = 'ja_apontado');
SELECT job(503, clock_timestamp(), 'abortado'); SELECT rip_decidir_vinculo(u(1), u(503), 'confirmar', u(307), NULL);
SELECT confere('abortado não conta', rip_contar_tempo(u(3), u(503))->>'motivo' = 'nao_concluido');
SELECT job(504, clock_timestamp()); SELECT job(505, clock_timestamp(), 'outro', 0.7, true, 'k504');
SELECT rip_decidir_vinculo(u(1), u(504), 'confirmar', u(308), NULL); SELECT rip_decidir_vinculo(u(1), u(505), 'confirmar', u(308), NULL);
SELECT confere('aninhado: conta o filho, não a chapa', rip_contar_tempo(u(3), u(504))->>'motivo' = 'pai_de_aninhamento' AND (rip_contar_tempo(u(3), u(505))->>'contado')::boolean);
UPDATE ordens_servico SET status = 'concluido' WHERE id IN (u(108), u(109));
SELECT recusa('OS encerrada com o tempo: vínculo não muda', $$SELECT rip_decidir_vinculo(u(1), u(505), 'reabrir', NULL, NULL)$$, 'já foi encerrada');
SELECT job(506, clock_timestamp()); SELECT rip_decidir_vinculo(u(1), u(506), 'confirmar', u(309), NULL);
SELECT confere('OS encerrada não recebe tempo novo', rip_contar_tempo(u(3), u(506))->>'motivo' = 'os_encerrada');

\echo '== 6. quem pode chamar'
SELECT confere('anon não chama nada', NOT bool_or(has_function_privilege('anon', p.oid, 'EXECUTE'))) FROM pg_proc p WHERE p.proname IN ('forcar_transicao_os','conciliar_transacao','os_materiais_obrigatorios_em_falta','_rip_situacao','rip_contar_tempo','flexi_medido_da_os','flexi_situacao_dos_jobs');
SELECT confere('o navegador não conta tempo direto', NOT has_function_privilege('authenticated', 'rip_contar_tempo(uuid,uuid)', 'EXECUTE') AND NOT has_table_privilege('authenticated', 'rip_efeitos', 'SELECT'));

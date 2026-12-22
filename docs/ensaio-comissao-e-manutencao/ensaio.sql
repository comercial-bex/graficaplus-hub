\set ON_ERROR_STOP on
CREATE FUNCTION t_sou(n int) RETURNS void LANGUAGE sql AS
$$ SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a' || n, false) $$;
CREATE FUNCTION t_ok(b boolean, nome text) RETURNS void LANGUAGE plpgsql AS
$$ BEGIN IF b IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', nome; END IF; RAISE NOTICE 'OK %', nome; END $$;
CREATE FUNCTION t_recusa(q text, trecho text, nome text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE q; EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE '%' || trecho || '%' THEN RAISE NOTICE 'OK %', nome; RETURN; END IF;
    RAISE EXCEPTION 'FALHOU: % (erro inesperado: %)', nome, SQLERRM;
  END;
  RAISE EXCEPTION 'FALHOU: % (não recusou)', nome;
END $$;
CREATE FUNCTION t_com(VARIADIC n int[]) RETURNS uuid[] LANGUAGE sql AS
$$ SELECT array_agg(c.id) FROM comissoes c JOIN ordens_servico o ON o.id = c.os_id WHERE o.numero - 100 = ANY(n) $$;
CREATE FUNCTION t_saidas() RETURNS numeric LANGUAGE sql AS
$$ SELECT coalesce(sum(valor), 0) FROM vw_fluxo_caixa WHERE tipo = 'saida' AND realizado $$;
CREATE FUNCTION t_h(dia int, hora int) RETURNS timestamptz LANGUAGE sql STABLE AS
$$ SELECT ((date_trunc('week', now() AT TIME ZONE 'America/Belem') + interval '14 days' + make_interval(days => dia, hours => hora)) AT TIME ZONE 'America/Belem') $$;

\echo == comissão
SELECT t_sou(4), t_recusa($$SELECT comissoes_gerar_contas(t_com(1), hoje_br())$$, 'é com o financeiro', 'vendedora não gera a própria comissão');
SELECT t_sou(3), t_recusa($$SELECT comissoes_gerar_contas(t_com(1), hoje_br())$$, 'é com o financeiro', 'gestor vê e não lança');
SELECT t_sou(2);
SELECT t_recusa($$SELECT comissoes_gerar_contas(t_com(1,5), hoje_br())$$, 'já tem conta a pagar ou não está', 'comissão já paga não entra');
SELECT t_recusa($$SELECT comissoes_pagar(t_com(1))$$, 'paga pela conta a pagar', 'marcar como paga sem conta acabou');
SELECT t_ok(comissoes_gerar_contas(t_com(1,2,3), hoje_br()) @> '{"contas":2,"comissoes":3,"total":60}', 'uma conta por pessoa');
SELECT t_ok((SELECT array_agg(valor ORDER BY valor) FROM contas_pagar) = ARRAY[30,30]::numeric[], 'o valor de cada conta é a soma da pessoa');
SELECT t_recusa($$SELECT comissoes_gerar_contas(t_com(1), hoje_br())$$, 'já tem conta a pagar', 'a mesma comissão não gera duas contas');
SELECT t_ok((SELECT count(*) FROM comissoes WHERE status = 'paga') = 1 AND t_saidas() = 0, 'gerar a conta não paga nada');
SELECT t_ok((SELECT qtd FROM pendencias_do_sistema()) = 2 AND lembretes_da_equipe() LIKE '2 No fechamento, gere%', 'pendência e lembrete só com as que faltam');
SELECT t_ok(ponto_de_equilibrio(hoje_br()) = 0, 'comissão não vira custo fixo');
SELECT pagar_conta_pagar(conta_pagar_id, hoje_br() - 1, '00000000-0000-0000-0000-0000000000b1') FROM comissoes WHERE id = ANY(t_com(1));
SELECT t_ok((SELECT bool_and(status = 'paga' AND (pago_em AT TIME ZONE 'America/Belem')::date = hoje_br() - 1) FROM comissoes WHERE id = ANY(t_com(1,2))), 'pagar a conta paga as comissões, na data do pagamento');
SELECT t_ok((SELECT status = 'a_pagar' FROM comissoes WHERE id = ANY(t_com(3))), 'a da outra pessoa continua em aberto');
SELECT t_ok(t_saidas() = 30, 'uma saída no fluxo');
SET ROLE authenticated;
UPDATE comissoes SET status = 'paga';
RESET ROLE;
SELECT t_ok((SELECT count(*) FROM comissoes WHERE status = 'paga') = 3, 'UPDATE direto não paga comissão');

\echo == extrato
INSERT INTO caixa_movimentos (tipo, origem, descricao, valor, data, conta_id) VALUES
  ('saida', 'extrato', 'mesma saída', 30, hoje_br(), '00000000-0000-0000-0000-0000000000b1'),
  ('saida', 'extrato', 'igual, outro banco', 30, hoje_br() - 1, '00000000-0000-0000-0000-0000000000b2'),
  ('saida', 'extrato', 'igual, longe', 30, hoje_br() - 9, '00000000-0000-0000-0000-0000000000b1'),
  ('entrada', 'extrato', 'entrada igual', 30, hoje_br() - 1, '00000000-0000-0000-0000-0000000000b1');
SELECT t_ok(t_saidas() = 120, 'sem ligar, a saída conta duas vezes');
SELECT t_sou(4), t_recusa($$SELECT conciliar_extrato_com_contas_pagas(true)$$, 'do financeiro', 'vendedora não concilia');
SELECT t_sou(3), t_recusa($$SELECT conciliar_extrato_com_contas_pagas(true)$$, 'do financeiro', 'gestor só olha');
SELECT t_ok((conciliar_extrato_com_contas_pagas(false)->>'ligados')::int = 0 AND t_saidas() = 120, 'simular não liga');
SELECT t_sou(2);
-- A saída do pagamento já foi ligada à mão a outra linha do banco: a linha igual que sobrou é outro gasto.
INSERT INTO banco_transacoes (conciliado, caixa_movimento_id) SELECT true, id FROM caixa_movimentos WHERE origem = 'conta_pagar';
SELECT t_ok((conciliar_extrato_com_contas_pagas(true)->>'ligados')::int = 0 AND t_saidas() = 120, 'saída já conferida à mão não esconde outro gasto igual');
DELETE FROM banco_transacoes;
SELECT t_ok((conciliar_extrato_com_contas_pagas(true)->>'ligados')::int = 1 AND t_saidas() = 90, 'liga só a linha certa e a saída conta uma vez');
SELECT t_ok((SELECT descricao FROM caixa_movimentos WHERE origem = 'extrato' AND conta_pagar_id IS NOT NULL) = 'mesma saída', 'outro banco, data longe e entrada ficam de fora');
SELECT t_ok((conciliar_extrato_com_contas_pagas(true)->>'ligados')::int = 0, 'rodar de novo não liga mais nada');
SELECT t_sou(1);
SELECT estornar_conta_pagar(conta_pagar_id, 'ensaio do estorno') FROM comissoes WHERE id = ANY(t_com(1));
SELECT t_ok((SELECT bool_and(status = 'a_pagar' AND pago_em IS NULL AND conta_pagar_id IS NOT NULL) FROM comissoes WHERE id = ANY(t_com(1,2))), 'estornar devolve as comissões');
SELECT t_ok((SELECT count(*) FROM caixa_movimentos WHERE origem = 'extrato') = 4 AND t_saidas() = 90, 'o extrato fica, e conta uma vez');
UPDATE contas_pagar SET status = 'cancelada' WHERE id = (SELECT conta_pagar_id FROM comissoes WHERE id = ANY(t_com(1)));
SELECT t_ok((SELECT bool_and(conta_pagar_id IS NULL) FROM comissoes WHERE id = ANY(t_com(1,2))), 'cancelar a conta solta as comissões');
DELETE FROM contas_pagar WHERE id = (SELECT conta_pagar_id FROM comissoes WHERE id = ANY(t_com(3)));
SELECT t_ok(comissoes_gerar_contas(t_com(1,2,3), hoje_br()) @> '{"contas":2}', 'e elas entram em contas novas');
SELECT t_ok((SELECT count(*) FROM comissoes_painel() WHERE conta_vencimento IS NOT NULL) = 3, 'o painel mostra a conta');

\echo == manutenção
CREATE FUNCTION t_salvar(p_id uuid, ini timestamptz, fim timestamptz, remarcar boolean) RETURNS jsonb LANGUAGE sql AS
$$ SELECT manutencao_salvar(p_id, '00000000-0000-0000-0000-0000000000c1', 'corretiva', 'Troca de cabeça', ini, fim, 0, remarcar) $$;
INSERT INTO maquinas_agenda (maquina_id, os_id, titulo, inicio, fim, inicio_previsto, fim_previsto, minutos_previstos, origem)
  SELECT '00000000-0000-0000-0000-0000000000c1', o.id, 'OS #' || o.numero, t_h(0, h), t_h(0, h + 2), t_h(0, h), t_h(0, h + 2), 120, 'os'
    FROM (VALUES (101, 9), (102, 11), (103, 15)) v(n, h) JOIN ordens_servico o ON o.numero = v.n;
SELECT t_sou(4), t_recusa($$SELECT t_salvar(NULL, t_h(0,9), t_h(0,12), false)$$, 'com a gerência', 'vendedora não bloqueia máquina');
SELECT t_sou(3);
SELECT t_recusa($$SELECT t_salvar(NULL, t_h(0,12), t_h(0,9), false)$$, 'depois do início', 'fim antes do início');
SELECT t_ok(t_salvar(NULL, t_h(0,10), t_h(0,12), false) @> '{"gravado":false,"pode_remarcar":true}'
  AND (SELECT count(*) FROM manutencoes) = 0, 'com OS no horário, avisa e não grava');
SELECT t_ok(jsonb_array_length(t_salvar(NULL, t_h(0,10), t_h(0,12), true)->'movidas') = 2, 'confirmando, remarca as duas OS');
SELECT t_ok((SELECT array_agg(coalesce(inicio_previsto, inicio) ORDER BY titulo) FROM maquinas_agenda WHERE os_id IS NOT NULL)
  = ARRAY[t_h(0,12), t_h(1,8), t_h(0,15)]
  AND NOT EXISTS (SELECT 1 FROM maquinas_agenda WHERE os_id IS NOT NULL AND status <> 'agendado'), 'ninguém ficou cancelado nem antes do fim da manutenção');
SELECT t_ok((SELECT origem = 'manual' AND os_id IS NULL AND status = 'agendado' FROM maquinas_agenda WHERE manutencao_id IS NOT NULL), 'o bloqueio é o que a TV lê como máquina bloqueada');
SELECT t_ok(proximo_horario_livre_interno('00000000-0000-0000-0000-0000000000c1', 60, t_h(0,10)) >= t_h(0,12), 'o agendamento automático desvia da manutenção');
SELECT t_ok(t_salvar((SELECT id FROM manutencoes), t_h(0,9), t_h(0,12), false) @> '{"gravado":true}'
  AND (SELECT count(*) FROM maquinas_agenda WHERE manutencao_id IS NOT NULL) = 1, 'mudar o horário usa o mesmo bloqueio');
SELECT manutencao_iniciar(id) FROM manutencoes;
SELECT t_ok(t_salvar((SELECT id FROM manutencoes), t_h(0,9), t_h(0,11), false) @> '{"gravado":true}'
  AND (SELECT status = 'em_producao' FROM maquinas_agenda WHERE manutencao_id IS NOT NULL), 'em andamento, mudar o horário não volta o status');
SELECT t_ok(t_salvar(NULL, t_h(0,10), t_h(0,11), false) @> '{"gravado":false,"pode_remarcar":false}', 'manutenção em cima de manutenção não remarca');
SELECT t_recusa($$SELECT t_salvar(NULL, t_h(0,10), t_h(0,11), true)$$, 'não dá para mover', 'nem insistindo');
SELECT t_recusa($$SELECT manutencao_concluir((SELECT id FROM manutencoes), 250)$$, 'Informe o vencimento', 'gasto sem vencimento');
SELECT t_ok((SELECT status = 'em_andamento' FROM manutencoes), 'a recusa não deixa a manutenção pela metade');
SELECT t_ok((manutencao_concluir((SELECT id FROM manutencoes), 250, 'Técnico Teste', hoje_br() + 5)->>'conta_pagar_id') IS NOT NULL, 'concluir com gasto cria a conta');
SELECT t_ok((SELECT cp.valor = 250 AND cp.categoria = 'manutencao' AND cp.status = 'aberta' FROM contas_pagar cp JOIN manutencoes m ON m.conta_pagar_id = cp.id), 'a conta nasce em aberto, com o valor');
SELECT t_ok(proximo_horario_livre_interno('00000000-0000-0000-0000-0000000000c1', 60, t_h(0,9)) = t_h(0,9), 'concluir libera a máquina');
SELECT t_recusa($$SELECT manutencao_lancar_gasto((SELECT id FROM manutencoes), 250, '', hoje_br())$$, 'já virou conta', 'o mesmo gasto não vira duas contas');
SELECT t_recusa($$SELECT manutencao_concluir((SELECT id FROM manutencoes), 0)$$, 'já foi encerrada', 'não conclui duas vezes');
SELECT t_ok(t_salvar(NULL, t_h(3,9), t_h(3,10), false) @> '{"gravado":true}', 'segunda manutenção');
SELECT t_ok(manutencao_concluir((SELECT id FROM manutencoes WHERE status = 'agendada'), 80, NULL, NULL, false) @> '{"conta_pagar_id":null,"valor":80}', 'gasto já lançado em outro lugar não cria conta');
SELECT t_ok(t_salvar(NULL, t_h(3,9), t_h(3,10), false) @> '{"gravado":true}', 'terceira manutenção');
SELECT manutencao_cancelar(id) FROM manutencoes WHERE status = 'agendada';
SELECT t_ok(t_salvar(NULL, t_h(3,9), t_h(3,10), false) @> '{"gravado":true}', 'cancelar libera o horário');
INSERT INTO maquinas_agenda (maquina_id, os_id, titulo, inicio, fim, status, origem)
  SELECT '00000000-0000-0000-0000-0000000000c1', id, 'OS rodando', t_h(4,9), t_h(4,10), 'em_producao', 'os' FROM ordens_servico WHERE numero = 104;
SELECT t_recusa($$SELECT t_salvar(NULL, t_h(4,8), t_h(4,12), true)$$, 'não dá para mover', 'OS rodando nunca é movida');
SET ROLE authenticated;
SELECT t_recusa($$INSERT INTO manutencoes (maquina_id, titulo) VALUES ('00000000-0000-0000-0000-0000000000c1', 'x')$$, 'permission denied', 'gravar direto na tabela é recusado');
SELECT t_ok((SELECT count(*) FROM manutencoes) = 4, 'a equipe continua lendo');
SELECT t_recusa($$SELECT _manutencao_exigir_permissao()$$, 'permission denied', 'a função interna é fechada');
RESET ROLE;
SET ROLE anon;
SELECT t_recusa($$SELECT manutencao_iniciar(NULL)$$, 'permission denied', 'anônimo não executa');
RESET ROLE;

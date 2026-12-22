-- Dados inventados: uma OS de venda de R$ 500, sem pagamento e com a parcela vencida.
INSERT INTO usuarios VALUES ('00000000-0000-0000-0000-0000000000e1','Atendente','vendedor'),
  ('00000000-0000-0000-0000-0000000000e2','Gestor','gestor'), ('00000000-0000-0000-0000-0000000000e3','Operador','operador');
INSERT INTO clientes VALUES ('00000000-0000-0000-0000-0000000000c1','Cliente de ensaio');
INSERT INTO ordens_servico VALUES ('00000000-0000-0000-0000-000000001001',1001,'00000000-0000-0000-0000-0000000000c1',
  '00000000-0000-0000-0000-0000000000e1',NULL,'venda','aguardando_retirada',500);
INSERT INTO contas_receber VALUES ('00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-000000001001','00000000-0000-0000-0000-0000000000c1');
INSERT INTO parcelas_receber (conta_id, valor, vencimento, status) VALUES ('00000000-0000-0000-0000-0000000000f1',500,'2026-11-10','prevista');

CREATE FUNCTION recusa(cmd text, trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE cmd;
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%'||trecho||'%' THEN RAISE EXCEPTION 'erro inesperado: %', SQLERRM; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria ter recusado: %', cmd;
END $$;

DO $$
DECLARE os uuid := '00000000-0000-0000-0000-000000001001'; v_id uuid; j jsonb;
BEGIN
  ASSERT fechar_os(os) = 'pagamentos_pendentes', 'sem liberação não fecha';
  ASSERT os_bloqueios_para(os) = 'sem_pagamento', 'sem liberação trava';

  PERFORM set_config('ensaio.uid','00000000-0000-0000-0000-0000000000e1',false);
  PERFORM recusa(format('SELECT pedir_liberacao_de_saldo(%L,%L)', os, 'curto'), 'Explique o motivo');
  v_id := pedir_liberacao_de_saldo(os, 'Cliente retirou e paga na sexta');
  PERFORM recusa(format('SELECT pedir_liberacao_de_saldo(%L,%L)', os, 'outro pedido igual'), 'esperando o gestor');
  PERFORM recusa(format('SELECT decidir_liberacao_de_saldo(%L,true,%L)', v_id, 'eu mesmo aprovo isto'), 'Só o gestor');
  ASSERT (SELECT count(*) FROM liberacoes_de_saldo_pendentes()) = 1, 'pedido na fila';

  PERFORM set_config('ensaio.uid','00000000-0000-0000-0000-0000000000e2',false);
  PERFORM recusa(format('SELECT decidir_liberacao_de_saldo(%L,true,%L)', v_id, ''), 'Justifique');
  PERFORM decidir_liberacao_de_saldo(v_id, false, 'Cliente tem atraso antigo');
  ASSERT fechar_os(os) = 'pagamentos_pendentes', 'recusada não libera';
  v_id := pedir_liberacao_de_saldo(os, 'Pedido refeito com combinado');
  PERFORM decidir_liberacao_de_saldo(v_id, true, 'Autorizado: cobrar na sexta');
  PERFORM recusa(format('SELECT decidir_liberacao_de_saldo(%L,false,%L)', v_id, 'mudando de ideia agora'), 'já foi decidido');
  ASSERT os_bloqueios_para(os) = 'livre', 'aprovada libera a entrega';

  ASSERT (SELECT count(*) FROM liberacoes_de_saldo_pendentes()) = 0, 'decidido sai da fila';

  j := situacao_do_saldo_da_os(os);
  ASSERT (j->>'saldo')::numeric = 500 AND (j->>'liberado')::boolean, 'situação';
  ASSERT (j->>'vencido_do_cliente')::numeric = 500, 'vencido';
  ASSERT jsonb_array_length(j->'pedidos') = 2, 'histórico';
  PERFORM set_config('ensaio.uid','00000000-0000-0000-0000-0000000000e3',false);
  j := situacao_do_saldo_da_os(os);
  ASSERT j->>'saldo' IS NULL AND j->>'total' IS NULL AND j->'pagamentos' = 'null'::jsonb, 'operador não vê valores';

  -- O saldo cresceu depois da decisão: a liberação deixa de valer.
  UPDATE ordens_servico SET valor_total = 650 WHERE id = os;
  ASSERT fechar_os(os) = 'pagamentos_pendentes', 'saldo maior pede outra';
  UPDATE ordens_servico SET valor_total = 500 WHERE id = os;

  ASSERT fechar_os(os) = 'fechada', 'aprovada conclui';
  -- A dívida segue intacta e nenhum pagamento foi criado.
  ASSERT (SELECT count(*) FROM pagamentos) = 0, 'nenhum pagamento';
  ASSERT (SELECT count(*) || '/' || sum(valor) || '/' || min(status) FROM parcelas_receber) = '1/500/prevista', 'dívida intacta';
  ASSERT (SELECT count(*) FROM contas_receber) = 1, 'sem conta duplicada';
END $$;
DO $$ BEGIN
  ASSERT NOT has_table_privilege('authenticated','os_liberacoes_de_saldo','select'), 'tabela fechada';
  ASSERT NOT has_function_privilege('anon','pedir_liberacao_de_saldo(uuid,text)','execute'), 'anon fora';
  ASSERT NOT has_function_privilege('authenticated','_os_saldo(uuid)','execute'), 'interna';
END $$;
\echo ENSAIO OK

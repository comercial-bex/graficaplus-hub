INSERT INTO ordens_servico VALUES ('00000000-0000-0000-0000-000000000001', 1, 450);
INSERT INTO pagamentos (id, os_id, valor, status) VALUES
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000001', 150, 'pago'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000001', 300, 'pago');
SELECT estornar_pagamento('00000000-0000-0000-0000-00000000000a', 'ensaio') IS NOT NULL;

-- Cada comando tem de ser recusado com a mensagem certa.
CREATE FUNCTION recusa(cmd text, trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE cmd;
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT LIKE '%'||trecho||'%' THEN RAISE EXCEPTION 'erro inesperado: %', SQLERRM; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'deveria ter recusado: %', cmd;
END $$;
SELECT recusa($$SELECT estornar_pagamento('00000000-0000-0000-0000-00000000000a','de novo')$$, 'já foi estornado');
SELECT recusa($$SELECT estornar_pagamento((SELECT id FROM pagamentos WHERE valor<0),'x')$$, 'já é um estorno');
SELECT recusa($$UPDATE pagamentos SET status='pago' WHERE valor<0$$, 'Linha de estorno');
SELECT recusa($$UPDATE pagamentos SET status='cancelado' WHERE id='00000000-0000-0000-0000-00000000000a'$$, 'já foi estornado');
SELECT recusa($$INSERT INTO pagamentos(valor,status,pagamento_estornado_id) VALUES (-150,'cancelado','00000000-0000-0000-0000-00000000000a')$$, 'pagamentos_um_estorno');
UPDATE pagamentos SET observacoes='anotação' WHERE valor<0;

DO $$
DECLARE os uuid := '00000000-0000-0000-0000-000000000001';
BEGIN
  ASSERT fechar_os(os) = 300, 'fechar_os';
  ASSERT os_bloqueios_para(os) = 300, 'os_bloqueios_para';
  ASSERT autorizar_saldo_devedor(os) = 300, 'autorizar_saldo_devedor';
  ASSERT (SELECT faturamento FROM rel_faturamento_por_periodo) = 300, 'faturamento';
  ASSERT (SELECT receita FROM rel_lucro_por_os) = 300, 'lucro';
  ASSERT (SELECT count(*) FROM pg_class WHERE relname IN ('rel_faturamento_por_periodo','rel_lucro_por_os')
          AND reloptions @> ARRAY['security_invoker=true']) = 2, 'security_invoker preservado';
END $$;
\echo ENSAIO OK

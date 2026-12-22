-- =====================================================================================================
-- A MESMA SAÍDA NÃO CONTA DUAS VEZES (22/12/2026). APLICADA no banco vivo em 22/12/2026, com o sim do dono.
--
-- vw_fluxo_caixa soma as contas a pagar e as linhas de caixa sem vínculo. A conta paga pelo sistema que depois
-- aparece no extrato importado entra duas vezes: só as ENTRADAS tinham conciliação (20261101170000). A view já
-- deixa de fora a linha com conta_pagar_id, e estornar_conta_pagar já a desliga; faltava quem ligasse.
--
-- As mesmas regras das entradas: valor exato, até 3 dias, um para um, melhor par mútuo, até 5 rodadas. E mais
-- uma: a mesma conta bancária de onde o pagamento saiu. Pagamento em dinheiro não tem conta e nunca é ligado.
-- Ligar não apaga nem muda valor de nada. Aplicar esta migração não liga nada; em 22/12 não havia par no banco.
-- Desfazer: docs/ensaio-comissao-e-manutencao/desfazer.sql
-- =====================================================================================================
BEGIN;
CREATE FUNCTION public.conciliar_extrato_com_contas_pagas(p_aplicar boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_rodada  integer := 0;
  v_ligados integer;
  v_total   integer := 0;
  v_novos   jsonb;
  v_pares   jsonb := '[]'::jsonb;
BEGIN
  -- Só olhar: quem vê o financeiro. Ligar: também pagamentos.confirm, como importar o extrato e pagar.
  IF v_uid IS NOT NULL AND NOT (public.has_role(v_uid, 'admin'::public.app_role)
       OR (public.can_see_financials(v_uid)
           AND (NOT p_aplicar OR public.has_permission(v_uid, 'pagamentos.confirm')))) THEN
    RAISE EXCEPTION 'A conciliação é do financeiro.' USING ERRCODE = '42501';
  END IF;

  LOOP
    v_rodada := v_rodada + 1;
    WITH cand AS (
      SELECT s.conta_pagar_id, e.id AS movimento_id, e.valor, s.data AS data_pagamento, e.data AS data_extrato,
             abs(e.data - s.data) AS dif
        FROM public.caixa_movimentos s
        JOIN public.contas_pagar cp ON cp.id = s.conta_pagar_id AND cp.status = 'paga'
        JOIN public.caixa_movimentos e
          ON e.origem = 'extrato' AND e.tipo = 'saida'
         AND e.conta_pagar_id IS NULL AND e.pagamento_id IS NULL
         AND e.conta_id = s.conta_id
         AND e.valor = s.valor
         AND abs(e.data - s.data) <= 3
       WHERE s.origem = 'conta_pagar' AND s.tipo = 'saida'
         AND NOT EXISTS (SELECT 1 FROM public.caixa_movimentos x
                          WHERE x.conta_pagar_id = s.conta_pagar_id AND x.origem = 'extrato')
         -- Saída já ligada à mão a uma linha do banco (conciliar_transacao): a outra linha igual é outro gasto.
         AND NOT EXISTS (SELECT 1 FROM public.banco_transacoes b WHERE b.caixa_movimento_id = s.id)
    ), melhor AS (
      SELECT c.*,
             row_number() OVER (PARTITION BY c.conta_pagar_id ORDER BY c.dif, c.movimento_id) AS ordem_da_conta,
             row_number() OVER (PARTITION BY c.movimento_id ORDER BY c.dif, c.conta_pagar_id) AS ordem_da_linha
        FROM cand c
    ), pares AS (
      SELECT * FROM melhor WHERE ordem_da_conta = 1 AND ordem_da_linha = 1
    ), ligados AS (
      UPDATE public.caixa_movimentos m SET conta_pagar_id = p.conta_pagar_id
        FROM pares p WHERE p_aplicar AND m.id = p.movimento_id
      RETURNING m.id
    )
    SELECT coalesce((SELECT jsonb_agg(jsonb_build_object('conta_pagar_id', p.conta_pagar_id,
                       'movimento_id', p.movimento_id, 'valor', p.valor, 'data_pagamento', p.data_pagamento,
                       'data_extrato', p.data_extrato)) FROM pares p), '[]'::jsonb),
           (SELECT count(*) FROM ligados)
      INTO v_novos, v_ligados;
    v_pares := v_pares || v_novos;
    v_total := v_total + v_ligados;
    EXIT WHEN NOT p_aplicar OR v_ligados = 0 OR v_rodada >= 5;
  END LOOP;

  RETURN jsonb_build_object('aplicado', p_aplicar, 'pares', v_pares, 'ligados', v_total);
END
$function$;
COMMENT ON FUNCTION public.conciliar_extrato_com_contas_pagas(boolean) IS
  'Liga a saída do extrato à conta a pagar já paga (mesma conta bancária, valor exato, até 3 dias, um para um) para o fluxo de caixa não contar a saída duas vezes. p_aplicar=false só mostra.';
REVOKE ALL ON FUNCTION public.conciliar_extrato_com_contas_pagas(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.conciliar_extrato_com_contas_pagas(boolean) TO authenticated, service_role;
COMMIT;

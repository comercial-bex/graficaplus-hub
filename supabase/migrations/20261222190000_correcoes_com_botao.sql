-- 22/12/2026 — três correções que o banco sabia fazer e nenhuma tela chamava: estornar a baixa de estoque da OS,
-- forçar a etapa com motivo e conciliar à mão um lançamento do extrato. Antes de ganhar botão, cada uma precisou
-- de um acerto, porque o texto antigo não fazia o que o nome diz. Nenhum registro é alterado por esta migração.
--
--   forcar_transicao_os   gravava só `status_geral` (texto livre) e devolvia sucesso: a OS não saía do lugar.
--   conciliar_transacao   todo lançamento importado já nasce ligado à linha que a importação cria no caixa, então a
--                         função sempre devolvia "já conciliado" e o gasto lançado antes à mão contava duas vezes.
--   baixar_estoque_os     depois de um estorno, recusava para sempre uma nova baixa ("já foi baixado").
--   fechar_os             contava a baixa estornada como baixa, e a OS fechava sem custo de material nem aviso.
--
-- Desfazer: recriar as quatro funções com o corpo de 20260711152743 (forcar), 20261005100000/20260904130000
-- (conciliar) e trocar de volta os trechos do bloco DO (o ANTES e o DEPOIS estão nele).

-- ------------------------------------------------------------------ 1. forçar a etapa
CREATE OR REPLACE FUNCTION public.forcar_transicao_os(p_os_id uuid, p_novo_status text, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid; v_motivo text := NULLIF(btrim(p_motivo), '');
  v_os public.ordens_servico%ROWTYPE; v_novo public.status_os; v_ficou public.status_os; v_ignoradas jsonb;
BEGIN
  v_uid := public.require_permission('os.status.override');
  IF v_motivo IS NULL OR length(v_motivo) < 10 THEN
    RAISE EXCEPTION 'Explique o motivo (pelo menos 10 letras).';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM unnest(enum_range(NULL::public.status_os)) s WHERE s::text = p_novo_status) THEN
    RAISE EXCEPTION 'Etapa desconhecida: %.', coalesce(p_novo_status, 'vazia');
  END IF;
  v_novo := p_novo_status::public.status_os;

  SELECT * INTO v_os FROM public.ordens_servico WHERE id = p_os_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OS não encontrada'; END IF;
  IF v_os.status = v_novo THEN RAISE EXCEPTION 'A OS nº % já está nesta etapa.', v_os.numero; END IF;
  -- Concluir tem porta própria (fechar_os): é ela que grava custo, margem e pós-venda.
  IF v_novo IN ('concluido', 'faturado') THEN
    RAISE EXCEPTION 'Concluir não se força: use Finalizar pedido, que grava o resultado da OS.';
  END IF;
  -- Mesma regra de avancar_os_status (13/10/2026): OS concluída não volta.
  IF v_os.status IN ('concluido', 'faturado') THEN
    RAISE EXCEPTION 'A OS nº % já foi concluída e não volta. Se precisa refazer o serviço, abra uma nova OS.', v_os.numero;
  END IF;
  -- A validação do atendimento é só do gestor (14/11/2026): forçar não a substitui.
  IF public.etapa_da_os(v_novo) NOT IN ('entrada', 'fora_do_fluxo') AND public.os_espera_validacao_do_gestor(p_os_id) THEN
    RAISE EXCEPTION 'A OS nº % ainda não foi validada pelo gestor: valide o atendimento antes.', v_os.numero;
  END IF;

  -- Só os códigos: o título da margem traz número que nem todos podem ver.
  SELECT coalesce(jsonb_agg(b->>'codigo'), '[]'::jsonb) INTO v_ignoradas
    FROM jsonb_array_elements(public.os_bloqueios_para(p_os_id, v_novo)) b;

  PERFORM set_config('app.avancar_os_status', 'on', true);
  UPDATE public.ordens_servico SET status = v_novo, updated_at = now() WHERE id = p_os_id RETURNING status INTO v_ficou;
  PERFORM set_config('app.avancar_os_status', '', true);
  IF v_ficou IS DISTINCT FROM v_novo THEN RAISE EXCEPTION 'A OS nº % não mudou de etapa.', v_os.numero; END IF;

  INSERT INTO public.eventos_negocio(entidade, entidade_id, os_id, tipo, titulo, descricao, dados_anteriores, dados_posteriores, usuario_id)
  VALUES ('os', p_os_id, p_os_id, 'excecao_status', 'Etapa forçada', v_motivo,
          jsonb_build_object('status', v_os.status),
          jsonb_build_object('status', v_novo, 'validacoes_ignoradas', v_ignoradas), v_uid);
  INSERT INTO public.logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes)
  VALUES (v_uid, 'ordens_servico', p_os_id, 'status_forcado',
          jsonb_build_object('anterior', v_os.status, 'novo', v_novo, 'motivo', v_motivo, 'validacoes_ignoradas', v_ignoradas));
  RETURN jsonb_build_object('os_id', p_os_id, 'status_anterior', v_os.status, 'status_novo', v_novo,
                            'validacoes_ignoradas', v_ignoradas);
END $function$;
REVOKE ALL ON FUNCTION public.forcar_transicao_os(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.forcar_transicao_os(uuid, text, text) TO authenticated, service_role;

-- ------------------------------------------------------------------ 2. conciliar à mão
CREATE OR REPLACE FUNCTION public.conciliar_transacao(p_transacao_id uuid, p_caixa_movimento_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid; v_t public.banco_transacoes%ROWTYPE; v_m public.caixa_movimentos%ROWTYPE;
  v_auto public.caixa_movimentos%ROWTYPE; v_trocou boolean := false;
BEGIN
  v_uid := public.require_permission('pagamentos.confirm');
  -- A vendedora tem pagamentos.confirm sem ver o caixa (mesma regra de importar_extrato).
  IF NOT public.can_see_financials(v_uid) THEN
    RAISE EXCEPTION 'A conciliação é do financeiro.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_t FROM public.banco_transacoes WHERE id = p_transacao_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lançamento não encontrado'; END IF;
  IF v_t.conciliado AND v_t.caixa_movimento_id = p_caixa_movimento_id THEN
    RETURN jsonb_build_object('transacao_id', p_transacao_id, 'caixa_movimento_id', p_caixa_movimento_id, 'idempotent', true);
  END IF;

  SELECT * INTO v_m FROM public.caixa_movimentos WHERE id = p_caixa_movimento_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Movimento de caixa não encontrado'; END IF;
  IF round(abs(v_m.valor), 2) <> round(abs(v_t.valor), 2) THEN
    RAISE EXCEPTION 'Valores não batem: extrato % x caixa %', v_t.valor, v_m.valor;
  END IF;
  IF (v_m.tipo = 'entrada') IS DISTINCT FROM (v_t.tipo = 'credito') THEN
    RAISE EXCEPTION 'Entrada só se liga a entrada, e saída a saída.';
  END IF;
  IF NOT v_m.realizado THEN RAISE EXCEPTION 'Este movimento do caixa ainda é previsto.'; END IF;
  IF v_m.conta_id IS NOT NULL AND v_m.conta_id <> v_t.conta_id THEN
    RAISE EXCEPTION 'Este movimento do caixa é de outra conta bancária.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.banco_transacoes b WHERE b.caixa_movimento_id = p_caixa_movimento_id AND b.id <> p_transacao_id) THEN
    RAISE EXCEPTION 'Este movimento do caixa já está ligado a outro lançamento do banco.';
  END IF;
  -- As conciliações automáticas ligam a linha do extrato pela conta ou pelo pagamento, sem tocar em banco_transacoes.
  -- Aceitar aqui uma segunda linha igual do banco apagaria do caixa um dinheiro que saiu (ou entrou) de verdade.
  IF EXISTS (SELECT 1 FROM public.caixa_movimentos x
              WHERE x.origem = 'extrato' AND x.id <> v_m.id
                AND (x.conta_pagar_id = v_m.conta_pagar_id OR x.pagamento_id = v_m.pagamento_id)) THEN
    RAISE EXCEPTION 'Este movimento do caixa já está ligado a outro lançamento do banco.';
  END IF;

  IF v_t.caixa_movimento_id IS NOT NULL THEN
    SELECT * INTO v_auto FROM public.caixa_movimentos WHERE id = v_t.caixa_movimento_id FOR UPDATE;
    -- Só a linha que a importação criou, e que ninguém ligou a nada, pode dar lugar à verdadeira.
    IF v_auto.origem <> 'extrato' OR v_auto.pagamento_id IS NOT NULL OR v_auto.conta_pagar_id IS NOT NULL OR v_auto.os_id IS NOT NULL THEN
      RAISE EXCEPTION 'Este lançamento já está ligado a um movimento conferido.';
    END IF;
    v_trocou := true;
  END IF;

  UPDATE public.banco_transacoes SET conciliado = true, caixa_movimento_id = p_caixa_movimento_id WHERE id = p_transacao_id;
  -- A linha repetida sai do caixa; tg_auditar_caixa guarda a cópia inteira dela em logs_auditoria.
  IF v_trocou THEN DELETE FROM public.caixa_movimentos WHERE id = v_auto.id; END IF;

  INSERT INTO public.logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes)
  VALUES (v_uid, 'banco_transacoes', p_transacao_id, 'conciliado_a_mao',
          jsonb_build_object('caixa_movimento_id', p_caixa_movimento_id, 'movimento_repetido_removido', CASE WHEN v_trocou THEN v_auto.id END));
  RETURN jsonb_build_object('transacao_id', p_transacao_id, 'caixa_movimento_id', p_caixa_movimento_id, 'removeu_repetido', v_trocou);
END $function$;
REVOKE ALL ON FUNCTION public.conciliar_transacao(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.conciliar_transacao(uuid, uuid) TO authenticated, service_role;

-- ------------------------------------------------------------------ 3. baixa depois do estorno
-- Troca sobre o texto vivo (não atropela os PRs 539 e 540, que mexem em outros trechos de fechar_os). Sem achar o
-- trecho, para e nada é aplicado.
DO $m$
DECLARE r record; v_def text; v_novo text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('baixar_estoque_os',
$a$             where m.os_id = p_os_id and m.tipo='saida' and m.origem='baixa_os') then
    raise exception 'Estoque desta OS já foi baixado.';
  end if;
$a$,
$b$             where m.os_id = p_os_id and m.tipo='saida' and m.origem='baixa_os') then
    -- 22/12/2026: baixa toda estornada, em OS aberta, pode ser refeita. Estorno de só uma parte, ou OS encerrada, não.
    if exists (select 1 from public.movimentacoes_estoque m
                where m.os_id = p_os_id and m.tipo='saida' and m.origem='baixa_os'
                  and not exists (select 1 from public.movimentacoes_estoque e where e.movimentacao_origem_id = m.id and e.tipo='entrada'))
       or exists (select 1 from public.ordens_servico o where o.id = p_os_id and public.os_esta_encerrada(o.status)) then
      raise exception 'Estoque desta OS já foi baixado.';
    end if;
    perform public.liberar_reservas_da_os(p_os_id, 'baixa estornada');
    update public.estoque_reservas set status = 'liberada', liberada_em = now(), liberada_motivo = 'baixa estornada'
     where os_id = p_os_id and status = 'baixada';
    perform public.reservar_materiais_os_interno(p_os_id, v_uid);
  end if;
$b$, 'baixa estornada'),
    ('fechar_os',
$a$WHERE me.os_id = fechar_os.os_id AND me.tipo='saida' AND me.origem='baixa_os')$a$,
$b$WHERE me.os_id = fechar_os.os_id AND me.tipo='saida' AND me.origem='baixa_os'
                       AND NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque _e WHERE _e.movimentacao_origem_id = me.id AND _e.tipo='entrada'))$b$,
     '_e.movimentacao_origem_id = me.id')
  ) AS t(nome, de, para, marca)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT v_def FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace AND p.proname = r.nome;
    CONTINUE WHEN position(r.marca in v_def) > 0;
    v_novo := replace(v_def, r.de, r.para);
    IF v_novo = v_def THEN RAISE EXCEPTION 'trecho não encontrado em %', r.nome; END IF;
    EXECUTE v_novo;
  END LOOP;
END $m$;

-- 22/12/2026 — entrega e conclusão com saldo devedor, autorizadas pelo gestor.
-- APLICADA no banco vivo em 22/12/2026, a pedido do dono, direto pela consulta da Lovable (não está em drizzle/migrations).
--
-- A OS produzida e entregue ficava aberta porque fechar_os exige quitação. A liberação deixa entregar e concluir;
-- NÃO é pagamento: não toca em pagamentos, parcelas, contas nem caixa, e a dívida segue no "A receber".
-- Vale até o saldo que o gestor viu: se o saldo crescer (reajuste, estorno), precisa de outra.
-- A autorização 'saldo_devedor' de 14/11 (produzir sem entrada) continua como está.

CREATE TABLE IF NOT EXISTS public.os_liberacoes_de_saldo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  os_id uuid NOT NULL REFERENCES public.ordens_servico(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'solicitada' CHECK (status IN ('solicitada','aprovada','recusada')),
  motivo text NOT NULL,
  solicitado_por uuid NOT NULL REFERENCES public.usuarios(id),
  solicitado_em timestamptz NOT NULL DEFAULT now(),
  valor_total numeric(12,2) NOT NULL,
  valor_recebido numeric(12,2) NOT NULL,
  saldo numeric(12,2) NOT NULL,
  vencimento date,
  decidido_por uuid REFERENCES public.usuarios(id),
  decidido_em timestamptz,
  justificativa text
);
CREATE UNIQUE INDEX IF NOT EXISTS os_liberacoes_uma_pendente
  ON public.os_liberacoes_de_saldo (os_id) WHERE status = 'solicitada';
CREATE INDEX IF NOT EXISTS os_liberacoes_por_os ON public.os_liberacoes_de_saldo (os_id, solicitado_em DESC);

-- Ninguém lê nem grava direto: tem valor de venda. Só pelas funções abaixo.
ALTER TABLE public.os_liberacoes_de_saldo ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.os_liberacoes_de_saldo FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.os_liberacoes_de_saldo TO service_role;
DROP TRIGGER IF EXISTS tg_auditar_os_liberacoes ON public.os_liberacoes_de_saldo;
CREATE TRIGGER tg_auditar_os_liberacoes AFTER INSERT OR UPDATE OR DELETE ON public.os_liberacoes_de_saldo
  FOR EACH ROW EXECUTE FUNCTION public.tg_auditar();

-- Total, recebido (sem estornos), saldo e o vencimento mais antigo em aberto.
CREATE OR REPLACE FUNCTION public._os_saldo(p_os_id uuid)
 RETURNS TABLE(total numeric, recebido numeric, saldo numeric, vencimento date)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH t AS (SELECT COALESCE(o.valor_total,0)::numeric AS total FROM public.ordens_servico o WHERE o.id = p_os_id),
  r AS (SELECT COALESCE(sum(p.valor),0)::numeric AS recebido FROM public.pagamentos p
         WHERE p.os_id = p_os_id AND p.status::text IN ('pago','parcial') AND p.pagamento_estornado_id IS NULL
           AND NOT EXISTS (SELECT 1 FROM public.pagamentos e WHERE e.pagamento_estornado_id = p.id))
  SELECT t.total, r.recebido, GREATEST(t.total - r.recebido, 0),
         (SELECT min(pr.vencimento) FROM public.parcelas_receber pr
            JOIN public.contas_receber cr ON cr.id = pr.conta_id
           WHERE cr.os_id = p_os_id AND pr.status::text <> 'paga')
    FROM t, r
$function$;

CREATE OR REPLACE FUNCTION public.os_saldo_liberado(p_os_id uuid)
 RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.os_liberacoes_de_saldo l, public._os_saldo(p_os_id) s
     WHERE l.os_id = p_os_id AND l.status = 'aprovada' AND l.saldo >= s.saldo - 0.01)
$function$;

CREATE OR REPLACE FUNCTION public.pedir_liberacao_de_saldo(p_os_id uuid, p_motivo text)
 RETURNS uuid
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_motivo text := NULLIF(trim(p_motivo),''); v_fin text; v_status text;
        v_s record; v_id uuid;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff(v_uid) THEN
    RAISE EXCEPTION 'Sem permissão para pedir a liberação.' USING ERRCODE = '42501';
  END IF;
  IF v_motivo IS NULL OR length(v_motivo) < 10 THEN
    RAISE EXCEPTION 'Explique o motivo (pelo menos 10 letras).';
  END IF;
  SELECT o.finalidade::text, o.status::text INTO v_fin, v_status FROM public.ordens_servico o WHERE o.id = p_os_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OS não encontrada'; END IF;
  IF v_fin <> 'venda' OR v_status IN ('concluido','faturado','cancelado') THEN
    RAISE EXCEPTION 'Só uma OS de venda em aberto pede liberação.';
  END IF;
  SELECT * INTO v_s FROM public._os_saldo(p_os_id);
  IF v_s.saldo <= 0 THEN RAISE EXCEPTION 'Esta OS não tem saldo em aberto.'; END IF;
  IF public.os_saldo_liberado(p_os_id) THEN RAISE EXCEPTION 'O saldo desta OS já está liberado.'; END IF;
  IF EXISTS (SELECT 1 FROM public.os_liberacoes_de_saldo WHERE os_id = p_os_id AND status = 'solicitada') THEN
    RAISE EXCEPTION 'Já existe um pedido esperando o gestor.';
  END IF;
  INSERT INTO public.os_liberacoes_de_saldo(os_id, motivo, solicitado_por, valor_total, valor_recebido, saldo, vencimento)
  VALUES (p_os_id, v_motivo, v_uid, v_s.total, v_s.recebido, v_s.saldo, v_s.vencimento) RETURNING id INTO v_id;
  INSERT INTO public.eventos_negocio(entidade, entidade_id, os_id, tipo, titulo, descricao, usuario_id)
  VALUES ('os', p_os_id, p_os_id, 'liberacao_de_saldo_pedida', 'Pedida a liberação para entregar com saldo em aberto', v_motivo, v_uid);
  RETURN v_id;
END $function$;

-- Só o gestor decide (mesma regra das outras liberações), sempre com justificativa. O saldo gravado é o da decisão.
CREATE OR REPLACE FUNCTION public.decidir_liberacao_de_saldo(p_id uuid, p_aprovar boolean, p_justificativa text)
 RETURNS jsonb
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_just text := NULLIF(trim(p_justificativa),''); v_l public.os_liberacoes_de_saldo%ROWTYPE; v_s record;
BEGIN
  IF v_uid IS NULL OR NOT public.eh_gestor(v_uid) THEN
    RAISE EXCEPTION 'Só o gestor decide a liberação.' USING ERRCODE = '42501';
  END IF;
  IF p_aprovar IS NULL THEN RAISE EXCEPTION 'Diga se aprova ou recusa.'; END IF;
  IF v_just IS NULL OR length(v_just) < 10 THEN RAISE EXCEPTION 'Justifique a decisão (pelo menos 10 letras).'; END IF;
  SELECT * INTO v_l FROM public.os_liberacoes_de_saldo WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pedido não encontrado'; END IF;
  IF v_l.status <> 'solicitada' THEN RAISE EXCEPTION 'Este pedido já foi decidido.'; END IF;
  SELECT * INTO v_s FROM public._os_saldo(v_l.os_id);
  UPDATE public.os_liberacoes_de_saldo SET status = CASE WHEN p_aprovar THEN 'aprovada' ELSE 'recusada' END,
         decidido_por = v_uid, decidido_em = now(), justificativa = v_just,
         valor_total = v_s.total, valor_recebido = v_s.recebido, saldo = v_s.saldo, vencimento = v_s.vencimento
   WHERE id = p_id;
  INSERT INTO public.eventos_negocio(entidade, entidade_id, os_id, tipo, titulo, descricao, usuario_id)
  VALUES ('os', v_l.os_id, v_l.os_id,
          CASE WHEN p_aprovar THEN 'liberacao_de_saldo_aprovada' ELSE 'liberacao_de_saldo_recusada' END,
          CASE WHEN p_aprovar THEN 'Liberada a entrega com saldo em aberto; a dívida segue com o Financeiro'
               ELSE 'Recusada a entrega com saldo em aberto' END, v_just, v_uid);
  RETURN jsonb_build_object('id', p_id, 'aprovada', p_aprovar);
END $function$;

-- O que a tela mostra. Valores só para quem vê o financeiro, o gestor ou quem cuida desta OS.
CREATE OR REPLACE FUNCTION public.situacao_do_saldo_da_os(p_os_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid(); v_os record; v_s record; v_ve boolean; v_fin boolean;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff(v_uid) THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT o.numero, o.cliente_id, o.vendedor_id, o.responsavel_id, o.finalidade::text AS finalidade, o.status::text AS status, c.nome AS cliente
    INTO v_os FROM public.ordens_servico o LEFT JOIN public.clientes c ON c.id = o.cliente_id WHERE o.id = p_os_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO v_s FROM public._os_saldo(p_os_id);
  v_fin := public.can_see_financials(v_uid);
  v_ve := v_fin OR public.eh_gestor(v_uid) OR v_uid IS NOT DISTINCT FROM v_os.vendedor_id OR v_uid IS NOT DISTINCT FROM v_os.responsavel_id;
  RETURN jsonb_build_object(
    'numero', v_os.numero, 'cliente', v_os.cliente, 'finalidade', v_os.finalidade, 'status_os', v_os.status,
    've_valores', v_ve, 'pode_decidir', public.eh_gestor(v_uid),
    'tem_saldo', v_s.saldo > 0, 'liberado', public.os_saldo_liberado(p_os_id),
    'total', CASE WHEN v_ve THEN v_s.total END, 'recebido', CASE WHEN v_ve THEN v_s.recebido END,
    'saldo', CASE WHEN v_ve THEN v_s.saldo END, 'vencimento', v_s.vencimento,
    'vencido_do_cliente', CASE WHEN v_ve THEN (
        SELECT COALESCE(sum(pr.valor),0) FROM public.parcelas_receber pr JOIN public.contas_receber cr ON cr.id = pr.conta_id
         WHERE cr.cliente_id = v_os.cliente_id AND pr.status::text <> 'paga' AND pr.vencimento < public.hoje_br()) END,
    'pagamentos', CASE WHEN v_fin THEN (
        SELECT COALESCE(jsonb_agg(jsonb_build_object('valor', p.valor, 'data', p.data_pagamento, 'status', p.status::text,
                 'estorno', p.pagamento_estornado_id IS NOT NULL) ORDER BY p.created_at), '[]'::jsonb)
          FROM public.pagamentos p WHERE p.os_id = p_os_id) END,
    'pedidos', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', l.id, 'status', l.status, 'motivo', l.motivo,
                 'solicitante', s.nome, 'solicitado_em', l.solicitado_em, 'saldo', CASE WHEN v_ve THEN l.saldo END,
                 'autorizador', d.nome, 'decidido_em', l.decidido_em, 'justificativa', l.justificativa)
                 ORDER BY l.solicitado_em DESC), '[]'::jsonb)
          FROM public.os_liberacoes_de_saldo l
          LEFT JOIN public.usuarios s ON s.id = l.solicitado_por
          LEFT JOIN public.usuarios d ON d.id = l.decidido_por
         WHERE l.os_id = p_os_id));
END $function$;

-- A fila do gestor: pedidos ainda sem decisão, de OS aberta que continua com saldo. Sem valor nenhum: a equipe
-- toda vê a fila, como nas outras liberações. Quem decide abre o pedido e vê os valores pela função acima.
CREATE OR REPLACE FUNCTION public.liberacoes_de_saldo_pendentes()
 RETURNS TABLE(id uuid, os_id uuid, numero text, cliente text, solicitante text, solicitado_em timestamptz)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT l.id, l.os_id, o.numero::text, c.nome::text, u.nome::text, l.solicitado_em
    FROM public.os_liberacoes_de_saldo l
    JOIN public.ordens_servico o ON o.id = l.os_id
    LEFT JOIN public.clientes c ON c.id = o.cliente_id
    LEFT JOIN public.usuarios u ON u.id = l.solicitado_por
    CROSS JOIN LATERAL public._os_saldo(l.os_id) s
   WHERE public.is_staff(auth.uid()) AND l.status = 'solicitada' AND s.saldo > 0
     AND o.status::text NOT IN ('concluido','faturado','cancelado')
   ORDER BY l.solicitado_em
$function$;
REVOKE ALL ON FUNCTION public.liberacoes_de_saldo_pendentes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.liberacoes_de_saldo_pendentes() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public._os_saldo(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.os_saldo_liberado(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pedir_liberacao_de_saldo(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.decidir_liberacao_de_saldo(uuid, boolean, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.situacao_do_saldo_da_os(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public._os_saldo(uuid), public.os_saldo_liberado(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.pedir_liberacao_de_saldo(uuid, text), public.decidir_liberacao_de_saldo(uuid, boolean, text),
  public.situacao_do_saldo_da_os(uuid) TO authenticated, service_role;

-- As duas travas de dinheiro passam a aceitar a liberação. Troca sobre o texto vivo; sem achar o trecho, para.
DO $m$
DECLARE r record; v_def text; v_novo text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('fechar_os', $a$IF v_receita > 0 AND v_pago < v_receita$a$,
                  $b$IF v_receita > 0 AND v_pago < v_receita AND NOT public.os_saldo_liberado(fechar_os.os_id)$b$),
    ('os_bloqueios_para', $a$IF v_total_pago <= 0 AND v_os.finalidade = 'venda' AND NOT EXISTS ($a$,
                  $b$IF v_total_pago <= 0 AND v_os.finalidade = 'venda' AND NOT public.os_saldo_liberado(os_bloqueios_para.os_id) AND NOT EXISTS ($b$)
  ) AS t(nome, de, para)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT v_def FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace AND p.proname = r.nome;
    CONTINUE WHEN position('os_saldo_liberado' in v_def) > 0;
    v_novo := replace(v_def, r.de, r.para);
    IF v_novo = v_def THEN RAISE EXCEPTION 'trecho não encontrado em %', r.nome; END IF;
    EXECUTE v_novo;
  END LOOP;
END $m$;

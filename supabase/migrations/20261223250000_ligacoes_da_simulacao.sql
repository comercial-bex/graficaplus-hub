-- O que a simulação de ponta a ponta de 23/12/2026 achou solto entre os módulos. Pode rodar de novo.
-- 1. Saída registrada fecha a OS, seja quem for da equipe que registrou.
-- 2. Saldo pago depois da saída fecha a OS.
-- 3. Comissão de venda estornada ou cancelada deixa de valer, e volta se a OS voltar a ficar paga.
-- 4. OS cancelada para de cobrar o que faltava, e volta a cobrar se for reaberta.
-- 5. O lembrete das 9h cobra o print do Flexi e a comissão que ficou para conferir.

-- Se uma cópia de segurança estiver segurando as tabelas, desiste em vez de fazer a equipe esperar na fila.
SET lock_timeout = '3s';

-- ---------------------------------------------------------------- 1. fechar sozinha
-- `fechar_os` pede `os.close`, que operador e financeiro não têm. O fechamento automático decorre de um fato já
-- registrado (saída, pagamento), não de uma decisão da pessoa: passa pela mesma função e pelas mesmas travas.
DO $troca$
DECLARE v text; c_de constant text := 'v_uid := public.require_permission(''os.close'');';
BEGIN
  SELECT pg_get_functiondef('public.fechar_os(uuid)'::regprocedure) INTO v;
  IF position('bex.fechamento_automatico' IN v) > 0 THEN RETURN; END IF;
  IF position(c_de IN v) = 0 THEN RAISE EXCEPTION 'fechar_os mudou: reler a definição viva antes de trocar.'; END IF;
  EXECUTE replace(v, c_de,
    'IF current_setting(''bex.fechamento_automatico'', true) IS NOT DISTINCT FROM fechar_os.os_id::text
     AND public.is_staff(auth.uid()) THEN
    v_uid := auth.uid();
  ELSE
    v_uid := public.require_permission(''os.close'');
  END IF;');
END $troca$;

CREATE OR REPLACE FUNCTION public._os_fechar_automatico(p_os_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_res jsonb;
BEGIN
  PERFORM set_config('bex.fechamento_automatico', p_os_id::text, true);
  v_res := public.fechar_os(p_os_id);
  PERFORM set_config('bex.fechamento_automatico', '', true);
  RETURN v_res;
EXCEPTION WHEN OTHERS THEN
  -- Acessório: nunca derruba o registro da saída nem o do pagamento. O EXCEPTION também desfaz o set_config.
  RAISE WARNING 'A OS % não fechou sozinha: %', p_os_id, SQLERRM;
  RETURN jsonb_build_object('fechada', false, 'erro', SQLERRM);
END $$;
REVOKE ALL ON FUNCTION public._os_fechar_automatico(uuid) FROM PUBLIC, anon, authenticated;

DO $troca$
DECLARE v text; c_de constant text := 'v_res := public.fechar_os(NEW.os_id);';
BEGIN
  SELECT pg_get_functiondef('public.tg_entrega_conclui_a_os()'::regprocedure) INTO v;
  IF position('_os_fechar_automatico' IN v) > 0 THEN RETURN; END IF;
  IF position(c_de IN v) = 0 THEN RAISE EXCEPTION 'tg_entrega_conclui_a_os mudou: reler a definição viva.'; END IF;
  EXECUTE replace(v, c_de, 'v_res := public._os_fechar_automatico(NEW.os_id);');
END $troca$;

-- ---------------------------------------------------------------- 2. o saldo entrou depois da saída
CREATE OR REPLACE FUNCTION public.tg_os_paga_que_ja_saiu_fecha()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status_financeiro::text = 'pago' AND OLD.status_financeiro::text <> 'pago'
     AND NEW.finalidade::text = 'venda'
     AND NEW.status::text IN ('aguardando_retirada', 'aguardando_entrega', 'em_entrega', 'em_instalacao')
     AND public.os_saiu_fisicamente(NEW.id) THEN
    PERFORM public._os_fechar_automatico(NEW.id);
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.tg_os_paga_que_ja_saiu_fecha() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS zzz_os_paga_que_ja_saiu_fecha ON public.ordens_servico;
CREATE TRIGGER zzz_os_paga_que_ja_saiu_fecha AFTER UPDATE OF status_financeiro ON public.ordens_servico
  FOR EACH ROW EXECUTE FUNCTION public.tg_os_paga_que_ja_saiu_fecha();

-- ---------------------------------------------------------------- 3. comissão segue o pagamento
CREATE OR REPLACE FUNCTION public.tg_comissao_ao_pagar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_pct numeric; v_base numeric := COALESCE(NEW.valor_total, 0);
BEGIN
  IF OLD.status_financeiro::text = 'pago' AND NEW.status_financeiro::text <> 'pago' THEN
    -- Já com conta a pagar gerada, ou já paga, não muda sozinha: o lembrete das 9h avisa o financeiro.
    UPDATE public.comissoes SET status = 'cancelada', observacao = 'O pagamento da OS foi estornado.'
     WHERE os_id = NEW.id AND status = 'a_pagar' AND conta_pagar_id IS NULL;
    RETURN NEW;
  END IF;
  IF NEW.status_financeiro::text <> 'pago' OR OLD.status_financeiro::text = 'pago' THEN RETURN NEW; END IF;
  IF NEW.status::text = 'cancelado' THEN RETURN NEW; END IF;
  IF NEW.vendedor_id IS NULL OR v_base <= 0 THEN RETURN NEW; END IF;
  SELECT r.pct INTO v_pct FROM public.comissao_regras r WHERE r.usuario_id = NEW.vendedor_id AND r.ativa AND r.pct > 0;
  IF NOT FOUND THEN RETURN NEW; END IF;
  INSERT INTO public.comissoes (os_id, usuario_id, base, pct, valor)
  VALUES (NEW.id, NEW.vendedor_id, v_base, v_pct, round(v_base * v_pct / 100, 2))
  ON CONFLICT (os_id) DO UPDATE
    SET usuario_id = EXCLUDED.usuario_id, base = EXCLUDED.base, pct = EXCLUDED.pct, valor = EXCLUDED.valor,
        status = 'a_pagar', observacao = NULL
    WHERE comissoes.status = 'cancelada';
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tg_comissao_ao_pagar() FROM PUBLIC, anon, authenticated;

-- A conta da comissão foi cancelada: a comissão só volta para "a pagar" se a venda ainda está de pé.
DO $troca$
DECLARE v text; c_de constant text := 'UPDATE public.comissoes SET conta_pagar_id = NULL';
BEGIN
  SELECT pg_get_functiondef('public.tg_comissao_segue_a_conta()'::regprocedure) INTO v;
  IF position('venda ainda de pé' IN v) > 0 THEN RETURN; END IF;
  IF position(c_de IN v) = 0 THEN RAISE EXCEPTION 'tg_comissao_segue_a_conta mudou: reler a definição viva.'; END IF;
  EXECUTE replace(v, c_de, 'UPDATE public.comissoes SET conta_pagar_id = NULL,
           status = CASE WHEN EXISTS (SELECT 1 FROM public.ordens_servico o -- venda ainda de pé
                                       WHERE o.id = comissoes.os_id AND o.status_financeiro::text = ''pago''
                                         AND o.status::text <> ''cancelado'') THEN ''a_pagar'' ELSE ''cancelada'' END');
END $troca$;

-- ---------------------------------------------------------------- 4. OS cancelada para de cobrar
CREATE OR REPLACE FUNCTION public._recebido_na_parcela(p_parcela uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE(sum(p.valor), 0) FROM public.pagamentos p
   WHERE p.parcela_id = p_parcela AND p.status = 'pago' AND p.pagamento_estornado_id IS NULL
     AND NOT EXISTS (SELECT 1 FROM public.pagamentos e WHERE e.pagamento_estornado_id = p.id);
$$;
REVOKE ALL ON FUNCTION public._recebido_na_parcela(uuid) FROM PUBLIC, anon, authenticated;

-- A parcela em aberto passa a valer o que o cliente já pagou nela (quase sempre zero) e fica encerrada; o valor de
-- antes vai para eventos_negocio, de onde volta se a OS sair de "cancelado". Dinheiro recebido não é mexido.
CREATE OR REPLACE FUNCTION public.tg_os_cancelada_para_de_cobrar()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r record; v_rec numeric; v_antes jsonb := '[]'::jsonb; v_soma numeric := 0; v_desde timestamptz;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NULL; END IF;

  IF NEW.status::text = 'cancelado' THEN
    FOR r IN SELECT p.id, p.conta_id, p.valor FROM public.parcelas_receber p
               JOIN public.contas_receber c ON c.id = p.conta_id
              WHERE c.os_id = NEW.id AND p.status <> 'paga' ORDER BY p.parcela FOR UPDATE OF p LOOP
      v_rec := public._recebido_na_parcela(r.id);
      UPDATE public.parcelas_receber SET valor = v_rec, status = 'paga' WHERE id = r.id;
      UPDATE public.contas_receber SET valor_total = GREATEST(valor_total - (r.valor - v_rec), 0) WHERE id = r.conta_id;
      v_antes := v_antes || jsonb_build_object('parcela_id', r.id, 'valor', r.valor);
      v_soma := v_soma + r.valor - v_rec;
    END LOOP;
    IF v_soma > 0 THEN
      INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, cliente_id, tipo, titulo, dados_anteriores, dados_posteriores, usuario_id)
      VALUES ('ordens_servico', NEW.id, NEW.id, NEW.cliente_id, 'cobranca_encerrada', 'Cobrança encerrada com o cancelamento',
              jsonb_build_object('parcelas', v_antes), jsonb_build_object('deixou_de_cobrar', v_soma), auth.uid());
    END IF;
    UPDATE public.comissoes SET status = 'cancelada', observacao = 'A OS foi cancelada.'
     WHERE os_id = NEW.id AND status = 'a_pagar' AND conta_pagar_id IS NULL;

  ELSIF OLD.status::text = 'cancelado' THEN
    SELECT max(e.created_at) INTO v_desde FROM public.eventos_negocio e WHERE e.os_id = NEW.id AND e.tipo = 'cobranca_retomada';
    FOR r IN SELECT DISTINCT ON (x->>'parcela_id') (x->>'parcela_id')::uuid AS id, (x->>'valor')::numeric AS valor
               FROM public.eventos_negocio e, jsonb_array_elements(e.dados_anteriores->'parcelas') x
              WHERE e.os_id = NEW.id AND e.tipo = 'cobranca_encerrada' AND e.created_at > COALESCE(v_desde, '-infinity'::timestamptz)
              ORDER BY x->>'parcela_id', e.created_at LOOP
      v_rec := public._recebido_na_parcela(r.id);
      UPDATE public.contas_receber c SET valor_total = c.valor_total + (r.valor - p.valor)
        FROM public.parcelas_receber p WHERE p.id = r.id AND c.id = p.conta_id;
      UPDATE public.parcelas_receber SET valor = r.valor,
             status = CASE WHEN v_rec >= r.valor - 0.01 THEN 'paga' ELSE 'prevista' END WHERE id = r.id;
      v_soma := v_soma + r.valor - v_rec;
    END LOOP;
    IF v_soma > 0 THEN
      INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, cliente_id, tipo, titulo, dados_posteriores, usuario_id)
      VALUES ('ordens_servico', NEW.id, NEW.id, NEW.cliente_id, 'cobranca_retomada', 'Cobrança retomada',
              jsonb_build_object('voltou_a_cobrar', v_soma), auth.uid());
    END IF;
    IF NEW.status_financeiro::text = 'pago' THEN
      UPDATE public.comissoes SET status = 'a_pagar', observacao = NULL
       WHERE os_id = NEW.id AND status = 'cancelada' AND conta_pagar_id IS NULL;
    END IF;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.tg_os_cancelada_para_de_cobrar() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS tg_os_cancelada_para_de_cobrar ON public.ordens_servico;
CREATE TRIGGER tg_os_cancelada_para_de_cobrar AFTER UPDATE OF status ON public.ordens_servico
  FOR EACH ROW EXECUTE FUNCTION public.tg_os_cancelada_para_de_cobrar();

-- Devolver o dinheiro de uma OS cancelada (`estornar_pagamento`) reabria a parcela, e a OS voltava a cobrar.
CREATE OR REPLACE FUNCTION public.tg_parcela_de_os_cancelada_nao_reabre()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_os public.ordens_servico%ROWTYPE; v_rec numeric;
BEGIN
  IF OLD.status = 'paga' AND NEW.status <> 'paga' THEN
    SELECT o.* INTO v_os FROM public.contas_receber c JOIN public.ordens_servico o ON o.id = c.os_id WHERE c.id = NEW.conta_id;
    IF v_os.status::text = 'cancelado' THEN
      v_rec := public._recebido_na_parcela(NEW.id);
      INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, cliente_id, tipo, titulo, dados_anteriores, dados_posteriores, usuario_id)
      VALUES ('ordens_servico', v_os.id, v_os.id, v_os.cliente_id, 'cobranca_encerrada', 'Devolução em OS cancelada: nada volta a ser cobrado',
              jsonb_build_object('parcelas', jsonb_build_array(jsonb_build_object('parcela_id', NEW.id, 'valor', OLD.valor))),
              jsonb_build_object('deixou_de_cobrar', OLD.valor - v_rec), auth.uid());
      UPDATE public.contas_receber SET valor_total = GREATEST(valor_total - (OLD.valor - v_rec), 0) WHERE id = NEW.conta_id;
      NEW.valor := v_rec; NEW.status := 'paga';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tg_parcela_de_os_cancelada_nao_reabre() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS tg_parcela_de_os_cancelada_nao_reabre ON public.parcelas_receber;
CREATE TRIGGER tg_parcela_de_os_cancelada_nao_reabre BEFORE UPDATE OF status ON public.parcelas_receber
  FOR EACH ROW EXECUTE FUNCTION public.tg_parcela_de_os_cancelada_nao_reabre();

-- ---------------------------------------------------------------- 5. lembrete das 9h (só para a equipe)
CREATE OR REPLACE FUNCTION public._lembrete_do_flexi_e_comissao(p_para text)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_hoje date := public.hoje_br(); v_ate date; v_qtd int; v_lista text;
BEGIN
  IF p_para = 'financeiro' THEN
    SELECT count(*), string_agg('OS #' || o.numero, ', ' ORDER BY o.numero) INTO v_qtd, v_lista
      FROM public.comissoes c JOIN public.ordens_servico o ON o.id = c.os_id
     WHERE (o.status_financeiro::text <> 'pago' OR o.status::text = 'cancelado')
       AND c.status = 'a_pagar' AND c.conta_pagar_id IS NOT NULL;
    IF v_qtd = 0 THEN RETURN NULL; END IF;
    RETURN format(E'Comissão com conta a pagar aberta, mas a venda foi estornada ou cancelada: %s.\nConfira antes de pagar e cancele a conta se for o caso.', v_lista);
  END IF;
  SELECT max((j.impresso_em AT TIME ZONE 'America/Belem')::date) INTO v_ate FROM public.rip_jobs j;
  -- Só às segundas: é uma tarefa da semana, não do dia.
  IF v_ate IS NULL OR v_hoje - v_ate <= 7 OR extract(isodow FROM v_hoje) <> 1 THEN RETURN NULL; END IF;
  RETURN format(E'Impressões do Flexi lidas até %s, há %s.\nEnvie o print da fila do Flexi no sistema para o tempo e a metragem entrarem no custo das OS.',
    to_char(v_ate, 'DD/MM'), public._dias(v_hoje - v_ate));
END $$;
REVOKE ALL ON FUNCTION public._lembrete_do_flexi_e_comissao(text) FROM PUBLIC, anon, authenticated;

DO $troca$
DECLARE v text;
BEGIN
  SELECT pg_get_functiondef('public.lembretes_da_equipe()'::regprocedure) INTO v;
  IF position('_lembrete_do_flexi_e_comissao' IN v) > 0 THEN RETURN; END IF;
  IF position('v_lista := public._lembrete_das_ligacoes(''financeiro'');' IN v) = 0
     OR position('v_lista := public._lembrete_das_ligacoes(''operacao'');' IN v) = 0 THEN
    RAISE EXCEPTION 'lembretes_da_equipe mudou: reler a definição viva.';
  END IF;
  v := replace(v, 'v_lista := public._lembrete_das_ligacoes(''financeiro'');',
    'v_lista := nullif(concat_ws(E''\n\n'', public._lembrete_das_ligacoes(''financeiro''), public._lembrete_do_flexi_e_comissao(''financeiro'')), '''');');
  v := replace(v, 'v_lista := public._lembrete_das_ligacoes(''operacao'');',
    'v_lista := nullif(concat_ws(E''\n\n'', public._lembrete_das_ligacoes(''operacao''), public._lembrete_do_flexi_e_comissao(''operacao'')), '''');');
  EXECUTE v;
END $troca$;

RESET lock_timeout;

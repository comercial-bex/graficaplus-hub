-- 22/12/2026 — estorno que podia ser repetido e linha de estorno que virava dinheiro.
-- APLICADA no banco vivo em 22/12/2026, a pedido do dono, direto pela consulta da Lovable (não está em drizzle/migrations).
--
-- estornar_pagamento mantém o original 'pago' e grava a linha negativa 'cancelado' (decisão antiga, mantida:
-- não se reescreve histórico). Faltava: recusar o segundo estorno, recusar estorno de estorno, impedir que a
-- linha de estorno (ou o original já estornado) mude de situação ou valor, e tirar o estornado das contas que a
-- migração 20261028100000 não alcançou. Nenhum dado é alterado.

-- Um pagamento, um estorno. Se houver repetido, a criação falha e nada é aplicado.
CREATE UNIQUE INDEX IF NOT EXISTS pagamentos_um_estorno_por_pagamento
  ON public.pagamentos (pagamento_estornado_id) WHERE pagamento_estornado_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.estornar_pagamento(p_pagamento_id uuid, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_uid UUID; v_pag public.pagamentos%ROWTYPE; v_estorno UUID;
BEGIN
  IF NULLIF(trim(p_motivo),'') IS NULL THEN RAISE EXCEPTION 'Motivo obrigatório'; END IF;
  v_uid := public.require_permission('pagamentos.reverse');
  SELECT * INTO v_pag FROM public.pagamentos WHERE id=p_pagamento_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pagamento não encontrado'; END IF;
  IF v_pag.pagamento_estornado_id IS NOT NULL THEN RAISE EXCEPTION 'Esta linha já é um estorno'; END IF;
  IF v_pag.status <> 'pago' THEN RAISE EXCEPTION 'Somente pagamento confirmado pode ser estornado'; END IF;
  IF EXISTS (SELECT 1 FROM public.pagamentos e WHERE e.pagamento_estornado_id = p_pagamento_id) THEN
    RAISE EXCEPTION 'Este pagamento já foi estornado';
  END IF;
  INSERT INTO public.pagamentos(os_id, parcela_id, valor, data_pagamento, status, forma_pagamento,
                                taxa, observacoes, pagamento_estornado_id, registrado_por)
  VALUES (v_pag.os_id, v_pag.parcela_id, -v_pag.valor, public.hoje_br(), 'cancelado', v_pag.forma_pagamento,
          -COALESCE(v_pag.taxa,0), p_motivo, p_pagamento_id, v_uid) RETURNING id INTO v_estorno;
  IF v_pag.parcela_id IS NOT NULL THEN
    UPDATE public.parcelas_receber SET status='prevista' WHERE id=v_pag.parcela_id;
  END IF;
  INSERT INTO public.eventos_negocio(entidade, entidade_id, os_id, tipo, titulo, descricao,
                                     dados_anteriores, dados_posteriores, usuario_id)
  VALUES ('pagamento', p_pagamento_id, v_pag.os_id, 'pagamento_estornado', 'Pagamento estornado',
          p_motivo, to_jsonb(v_pag), jsonb_build_object('estorno_id', v_estorno), v_uid);
  IF v_pag.os_id IS NOT NULL THEN
    PERFORM public.recalcular_status_financeiro_os(v_pag.os_id);
  END IF;
  RETURN jsonb_build_object('pagamento_id', p_pagamento_id, 'estorno_id', v_estorno);
END $function$;

-- Vale para qualquer caminho: a tela "Marcar pago", a função de confirmação e a escrita direta na tabela.
CREATE OR REPLACE FUNCTION public.tg_pagamento_estorno_travado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status
     AND NEW.valor IS NOT DISTINCT FROM OLD.valor
     AND NEW.pagamento_estornado_id IS NOT DISTINCT FROM OLD.pagamento_estornado_id THEN
    RETURN NEW;
  END IF;
  IF OLD.pagamento_estornado_id IS NOT NULL THEN
    RAISE EXCEPTION 'Linha de estorno não pode ser alterada';
  END IF;
  IF EXISTS (SELECT 1 FROM public.pagamentos e WHERE e.pagamento_estornado_id = OLD.id) THEN
    RAISE EXCEPTION 'Este pagamento já foi estornado e não pode ser alterado';
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.tg_pagamento_estorno_travado() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tg_pagamento_estorno_travado ON public.pagamentos;
CREATE TRIGGER tg_pagamento_estorno_travado BEFORE UPDATE ON public.pagamentos
  FOR EACH ROW EXECUTE FUNCTION public.tg_pagamento_estorno_travado();

-- O estornado deixa de valer no fechamento da OS, na liberação para produção, na autorização de saldo e nos dois
-- relatórios. A troca é sobre o texto vivo; se um trecho não for achado, a migração para.
DO $m$
DECLARE
  r record; v_def text; v_novo text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('fechar_os', $a$pg.os_id = fechar_os.os_id AND pg.status='pago'$a$, 'pg.id'),
    ('os_bloqueios_para', $a$AND status IN ('parcial','pago') AND valor > 0$a$, 'pagamentos.id'),
    ('autorizar_saldo_devedor', $a$AND status IN ('parcial', 'pago') AND valor > 0$a$, 'pagamentos.id')
  ) AS t(nome, trecho, coluna)
  LOOP
    SELECT pg_get_functiondef(p.oid) INTO STRICT v_def FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace AND p.proname = r.nome;
    CONTINUE WHEN position('_r.pagamento_estornado_id = ' || r.coluna in v_def) > 0;
    v_novo := replace(v_def, r.trecho, r.trecho
      || ' AND NOT EXISTS (SELECT 1 FROM public.pagamentos _r WHERE _r.pagamento_estornado_id = ' || r.coluna || ')');
    IF v_novo = v_def THEN RAISE EXCEPTION 'trecho não encontrado em %', r.nome; END IF;
    EXECUTE v_novo;
  END LOOP;

  FOR r IN SELECT * FROM (VALUES
    ('rel_faturamento_por_periodo', $a$(status = 'pago'::status_pagamento)$a$),
    ('rel_lucro_por_os', $a$(p.status = 'pago'::status_pagamento)$a$)
  ) AS t(nome, trecho)
  LOOP
    v_def := pg_get_viewdef(('public.' || r.nome)::regclass);
    CONTINUE WHEN position('pagamento_estornado_id' in v_def) > 0;
    v_novo := replace(v_def, r.trecho,
      '(' || r.trecho || ' AND NOT EXISTS (SELECT 1 FROM public.pagamentos _r WHERE _r.pagamento_estornado_id = p.id))');
    IF v_novo = v_def THEN RAISE EXCEPTION 'trecho não encontrado em %', r.nome; END IF;
    EXECUTE format('CREATE OR REPLACE VIEW public.%I WITH (security_invoker = true) AS %s', r.nome, v_novo);
  END LOOP;
END $m$;

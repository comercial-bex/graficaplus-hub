-- =====================================================================================================
-- MANUTENÇÃO BLOQUEIA A MÁQUINA E O GASTO CHEGA AO CAIXA (22/12/2026). APLICADA no banco vivo em 22/12/2026, com o sim do dono.
--
-- O defeito: a manutenção era só um registro. A agenda continuava oferecendo a máquina parada e o gasto não
-- virava conta a pagar. A tabela manutencoes está vazia no banco vivo (22/12), então nada antigo muda.
--
-- Como fica:
--   1. Manutenção tem início e fim, e ocupa a máquina na MESMA maquinas_agenda das OS: a trava de
--      sobreposição, o agendamento automático e a TV da oficina já respeitam. A reserva é origem 'manual',
--      sem OS, que é o que a TV lê como "bloqueada".
--   2. OS já marcada naquele horário: a função devolve a lista e não grava nada. Se a pessoa confirmar, essas
--      reservas vão para o próximo horário livre depois da manutenção. OS rodando na máquina nunca é movida.
--   3. Concluir ou cancelar libera a agenda na hora. Ao concluir, o gasto vira conta a pagar em aberto
--      (categoria 'manutencao'); quem paga é o financeiro, pelo caminho de sempre. Se o gasto já foi lançado em
--      outro lugar (reembolso, compra, conta digitada), a pessoa diz isso e só o custo fica registrado.
--   4. Só se escreve pelas funções daqui, com manutencao.manage (admin e gestor). Todos da equipe continuam lendo.
-- Desfazer: docs/ensaio-comissao-e-manutencao/desfazer.sql
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.manutencoes
  ADD COLUMN conta_pagar_id uuid REFERENCES public.contas_pagar(id) ON DELETE SET NULL;
ALTER TABLE public.maquinas_agenda
  ADD COLUMN manutencao_id uuid UNIQUE REFERENCES public.manutencoes(id) ON DELETE CASCADE;
CREATE INDEX manutencoes_conta_pagar ON public.manutencoes (conta_pagar_id) WHERE conta_pagar_id IS NOT NULL;
COMMENT ON COLUMN public.manutencoes.conta_pagar_id IS 'A conta a pagar do gasto desta manutenção.';
COMMENT ON COLUMN public.maquinas_agenda.manutencao_id IS
  'Preenchido quando a reserva é o bloqueio de uma manutenção. Só as funções manutencao_* mexem nela.';

DROP POLICY IF EXISTS "manutencoes staff write" ON public.manutencoes;
DROP POLICY IF EXISTS "manutencoes: delete por permissao" ON public.manutencoes;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.manutencoes FROM anon, authenticated;

CREATE FUNCTION public._manutencao_exigir_permissao()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public.has_permission(v_uid, 'manutencao.manage') THEN
    RAISE EXCEPTION 'Registrar manutenção é com a gerência.' USING ERRCODE = '42501';
  END IF;
  RETURN v_uid;
END
$function$;
REVOKE ALL ON FUNCTION public._manutencao_exigir_permissao() FROM PUBLIC, anon, authenticated;

-- Criar (p_id nulo) ou mudar o horário e os dados de uma manutenção ainda aberta.
CREATE FUNCTION public.manutencao_salvar(
  p_id uuid, p_maquina_id uuid, p_tipo text, p_titulo text, p_inicio timestamptz, p_fim timestamptz,
  p_custo_previsto numeric DEFAULT 0, p_remarcar boolean DEFAULT false
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid       uuid := public._manutencao_exigir_permissao();
  v_id        uuid := p_id;
  v_m         public.manutencoes%ROWTYPE;
  v_nome      text;
  v_titulo    text := btrim(coalesce(p_titulo, ''));
  v_conflitos jsonb;
  v_ids       uuid[];
  v_bloqueio  text;
  v_novo      timestamptz;
  v_min       integer;
  v_movidas   jsonb := '[]'::jsonb;
  r           record;
BEGIN
  IF v_titulo = '' THEN RAISE EXCEPTION 'Escreva o que vai ser feito.'; END IF;
  IF p_tipo IS NULL OR p_tipo NOT IN ('preventiva', 'corretiva') THEN RAISE EXCEPTION 'Tipo de manutenção inválido.'; END IF;
  IF p_inicio IS NULL OR p_fim IS NULL OR p_fim <= p_inicio THEN
    RAISE EXCEPTION 'O fim tem que ser depois do início.';
  END IF;
  IF coalesce(p_custo_previsto, 0) < 0 THEN RAISE EXCEPTION 'O custo previsto não pode ser negativo.'; END IF;

  -- Trava a máquina: duas manutenções ao mesmo tempo não disputam o mesmo horário no meio da remarcação.
  SELECT nome INTO v_nome FROM public.maquinas WHERE id = p_maquina_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Máquina não encontrada.'; END IF;

  IF p_id IS NOT NULL THEN
    SELECT * INTO v_m FROM public.manutencoes WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Manutenção não encontrada.'; END IF;
    IF v_m.status NOT IN ('agendada', 'em_andamento') THEN
      RAISE EXCEPTION 'Esta manutenção já foi encerrada.';
    END IF;
    IF v_m.maquina_id <> p_maquina_id THEN
      RAISE EXCEPTION 'Para trocar de máquina, cancele esta manutenção e registre outra.';
    END IF;
  END IF;

  -- O que já ocupa a máquina nesse horário, menos o bloqueio desta própria manutenção.
  PERFORM 1 FROM public.maquinas_agenda a
   WHERE a.maquina_id = p_maquina_id AND a.status IN ('agendado', 'em_producao') FOR UPDATE;
  SELECT coalesce(jsonb_agg(jsonb_build_object('titulo', a.titulo, 'inicio', coalesce(a.inicio_previsto, a.inicio),
                                               'fim', coalesce(a.fim_previsto, a.fim),
                                               'pode_mover', a.status = 'agendado' AND a.os_id IS NOT NULL)
                            ORDER BY coalesce(a.inicio_previsto, a.inicio)), '[]'::jsonb),
         array_agg(a.id ORDER BY coalesce(a.inicio_previsto, a.inicio)),
         min(a.titulo) FILTER (WHERE a.status <> 'agendado' OR a.os_id IS NULL)
    INTO v_conflitos, v_ids, v_bloqueio
    FROM public.maquinas_agenda a
   WHERE a.maquina_id = p_maquina_id AND a.status IN ('agendado', 'em_producao')
     AND (p_id IS NULL OR a.manutencao_id IS DISTINCT FROM p_id)
     AND tstzrange(coalesce(a.inicio_previsto, a.inicio), coalesce(a.fim_previsto, a.fim), '[)')
         && tstzrange(p_inicio, p_fim, '[)');

  IF v_ids IS NOT NULL AND NOT coalesce(p_remarcar, false) THEN
    RETURN jsonb_build_object('gravado', false, 'conflitos', v_conflitos, 'pode_remarcar', v_bloqueio IS NULL);
  END IF;
  IF v_bloqueio IS NOT NULL THEN
    RAISE EXCEPTION 'A máquina está ocupada com "%", que não dá para mover por aqui. Termine ou mude essa reserva na agenda primeiro.', v_bloqueio;
  END IF;

  IF p_id IS NULL THEN
    INSERT INTO public.manutencoes
      (maquina_id, tipo, titulo, status, data_programada, inicio_previsto, fim_previsto, custo_previsto, created_by)
    VALUES (p_maquina_id, p_tipo, v_titulo, 'agendada', p_inicio, p_inicio, p_fim, coalesce(p_custo_previsto, 0), v_uid)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.manutencoes
       SET tipo = p_tipo, titulo = v_titulo, data_programada = p_inicio, inicio_previsto = p_inicio,
           fim_previsto = p_fim, custo_previsto = coalesce(p_custo_previsto, 0)
     WHERE id = p_id;
  END IF;

  -- As reservas das OS saem da frente, o bloqueio entra, e elas voltam no próximo horário livre. Tudo na
  -- mesma transação: ninguém vê a reserva cancelada, e se faltar horário nada muda.
  UPDATE public.maquinas_agenda SET status = 'cancelado' WHERE id = ANY(coalesce(v_ids, ARRAY[]::uuid[]));

  INSERT INTO public.maquinas_agenda
    (maquina_id, manutencao_id, titulo, inicio, fim, inicio_previsto, fim_previsto, minutos_previstos,
     status, origem, created_by)
  VALUES (p_maquina_id, v_id, 'Manutenção: ' || v_titulo, p_inicio, p_fim, p_inicio, p_fim,
          ceil(extract(epoch FROM p_fim - p_inicio) / 60)::int,
          CASE WHEN v_m.status = 'em_andamento' THEN 'em_producao' ELSE 'agendado' END, 'manual', v_uid)
  ON CONFLICT (manutencao_id) DO UPDATE
    SET titulo = EXCLUDED.titulo, inicio = EXCLUDED.inicio, fim = EXCLUDED.fim,
        inicio_previsto = EXCLUDED.inicio_previsto, fim_previsto = EXCLUDED.fim_previsto,
        minutos_previstos = EXCLUDED.minutos_previstos;

  FOR r IN
    SELECT a.id, a.titulo, coalesce(a.inicio_previsto, a.inicio) AS ini, coalesce(a.fim_previsto, a.fim) AS fim
      FROM public.maquinas_agenda a WHERE a.id = ANY(coalesce(v_ids, ARRAY[]::uuid[]))
     ORDER BY 3, 1
  LOOP
    v_min := greatest(1, ceil(extract(epoch FROM r.fim - r.ini) / 60)::int);
    v_novo := public.proximo_horario_livre_interno(p_maquina_id, v_min, greatest(p_fim, now()));
    IF v_novo IS NULL THEN
      RAISE EXCEPTION 'Não achei horário livre para "%" depois da manutenção. Mude essa reserva na agenda primeiro.', r.titulo;
    END IF;
    UPDATE public.maquinas_agenda
       SET status = 'agendado', inicio = v_novo, fim = v_novo + make_interval(mins => v_min),
           inicio_previsto = v_novo, fim_previsto = v_novo + make_interval(mins => v_min)
     WHERE id = r.id;
    v_movidas := v_movidas || jsonb_build_object('titulo', r.titulo, 'antes', r.ini, 'depois', v_novo);
  END LOOP;

  RETURN jsonb_build_object('gravado', true, 'id', v_id, 'movidas', v_movidas);
END
$function$;

CREATE FUNCTION public.manutencao_iniciar(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public._manutencao_exigir_permissao();
  UPDATE public.manutencoes SET status = 'em_andamento', data_inicio = now(), inicio_real = now()
   WHERE id = p_id AND status = 'agendada';
  IF NOT FOUND THEN RAISE EXCEPTION 'Só dá para iniciar uma manutenção agendada.'; END IF;
  UPDATE public.maquinas_agenda SET status = 'em_producao', inicio_real = now() WHERE manutencao_id = p_id;
  RETURN jsonb_build_object('id', p_id, 'status', 'em_andamento');
END
$function$;

CREATE FUNCTION public.manutencao_cancelar(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  PERFORM public._manutencao_exigir_permissao();
  UPDATE public.manutencoes SET status = 'cancelada' WHERE id = p_id AND status IN ('agendada', 'em_andamento');
  IF NOT FOUND THEN RAISE EXCEPTION 'Esta manutenção já foi encerrada.'; END IF;
  UPDATE public.maquinas_agenda SET status = 'cancelado' WHERE manutencao_id = p_id;
  RETURN jsonb_build_object('id', p_id, 'status', 'cancelada');
END
$function$;

-- O gasto de uma manutenção concluída. Também serve para a nota que chega depois.
CREATE FUNCTION public.manutencao_lancar_gasto(
  p_id uuid, p_valor numeric, p_fornecedor text, p_vencimento date, p_gerar_conta boolean DEFAULT true
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid   uuid := public._manutencao_exigir_permissao();
  v_m     public.manutencoes%ROWTYPE;
  v_maq   text;
  v_conta uuid;
BEGIN
  SELECT * INTO v_m FROM public.manutencoes WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Manutenção não encontrada.'; END IF;
  IF v_m.status <> 'concluida' THEN RAISE EXCEPTION 'O gasto entra depois de concluir a manutenção.'; END IF;
  IF p_valor IS NULL OR p_valor <= 0 THEN RAISE EXCEPTION 'Informe o valor gasto.'; END IF;
  IF EXISTS (SELECT 1 FROM public.contas_pagar WHERE id = v_m.conta_pagar_id AND status <> 'cancelada') THEN
    RAISE EXCEPTION 'O gasto desta manutenção já virou conta a pagar.';
  END IF;

  IF coalesce(p_gerar_conta, true) THEN
    IF p_vencimento IS NULL THEN RAISE EXCEPTION 'Informe o vencimento da conta.'; END IF;
    SELECT nome INTO v_maq FROM public.maquinas WHERE id = v_m.maquina_id;
    INSERT INTO public.contas_pagar
      (descricao, fornecedor, categoria, valor, vencimento, status, created_by, observacoes)
    VALUES ('Manutenção ' || coalesce(v_maq, 'de máquina') || ': ' || v_m.titulo,
            nullif(btrim(coalesce(p_fornecedor, '')), ''), 'manutencao', round(p_valor, 2), p_vencimento, 'aberta', v_uid,
            'Gerada ao lançar o gasto da manutenção, em Máquinas e manutenção.')
    RETURNING id INTO v_conta;
  END IF;
  UPDATE public.manutencoes SET custo_real = round(p_valor, 2), conta_pagar_id = v_conta WHERE id = p_id;
  RETURN jsonb_build_object('id', p_id, 'conta_pagar_id', v_conta, 'valor', round(p_valor, 2));
END
$function$;

CREATE FUNCTION public.manutencao_concluir(
  p_id uuid, p_valor numeric, p_fornecedor text DEFAULT NULL, p_vencimento date DEFAULT NULL,
  p_gerar_conta boolean DEFAULT true
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_inicio timestamptz;
BEGIN
  PERFORM public._manutencao_exigir_permissao();
  IF coalesce(p_valor, 0) < 0 THEN RAISE EXCEPTION 'O valor gasto não pode ser negativo.'; END IF;
  UPDATE public.manutencoes SET status = 'concluida', data_conclusao = now(), fim_real = now()
   WHERE id = p_id AND status IN ('agendada', 'em_andamento')
  RETURNING inicio_real INTO v_inicio;
  IF NOT FOUND THEN RAISE EXCEPTION 'Esta manutenção já foi encerrada.'; END IF;
  -- Reserva concluída sai da trava: a máquina fica livre na hora, mesmo antes do fim previsto.
  UPDATE public.maquinas_agenda
     SET status = 'concluido', fim_real = now(),
         minutos_reais = CASE WHEN v_inicio IS NULL THEN 0
                              ELSE greatest(0, round(extract(epoch FROM now() - v_inicio) / 60))::int END
   WHERE manutencao_id = p_id;
  IF coalesce(p_valor, 0) > 0 THEN
    RETURN public.manutencao_lancar_gasto(p_id, p_valor, p_fornecedor, p_vencimento, p_gerar_conta);
  END IF;
  RETURN jsonb_build_object('id', p_id, 'conta_pagar_id', NULL, 'valor', 0);
END
$function$;

REVOKE ALL ON FUNCTION public.manutencao_salvar(uuid, uuid, text, text, timestamptz, timestamptz, numeric, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.manutencao_iniciar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.manutencao_cancelar(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.manutencao_lancar_gasto(uuid, numeric, text, date, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.manutencao_concluir(uuid, numeric, text, date, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manutencao_salvar(uuid, uuid, text, text, timestamptz, timestamptz, numeric, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manutencao_iniciar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manutencao_cancelar(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manutencao_lancar_gasto(uuid, numeric, text, date, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manutencao_concluir(uuid, numeric, text, date, boolean) TO authenticated;

COMMIT;

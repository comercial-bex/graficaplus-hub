CREATE FUNCTION public.liberar_reservas_da_os(p_os_id uuid, p_motivo text)
 RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r record; n int := 0; v_det jsonb := '[]'::jsonb;
BEGIN
  FOR r IN SELECT * FROM public.estoque_reservas e
            WHERE e.os_id = p_os_id AND e.status IN ('reservada','parcial')
            ORDER BY e.material_id, e.lote_id FOR UPDATE LOOP
    UPDATE public.material_lotes
       SET quantidade_reservada = greatest(quantidade_reservada - greatest(r.quantidade - r.quantidade_baixada,0),0)
     WHERE id = r.lote_id;
    UPDATE public.estoque_reservas SET status='liberada', liberada_em=now(), liberada_motivo=p_motivo WHERE id = r.id;
    v_det := v_det || jsonb_build_object('reserva_id', r.id, 'material_id', r.material_id,
                                         'quantidade', r.quantidade - r.quantidade_baixada);
    n := n + 1;
  END LOOP;
  IF n > 0 THEN
    PERFORM public.registrar_evento_os(p_os_id,'os',p_os_id,'reserva_liberada','Reserva de material liberada',
                                       p_motivo, jsonb_build_object('reservas', v_det));
  END IF;
  RETURN n;
END $function$;

CREATE FUNCTION public.materiais_faltantes_da_os(p_os_id uuid) RETURNS text LANGUAGE sql STABLE AS $function$
  SELECT string_agg(m.nome, ', ') FROM public.os_materiais_previstos mp JOIN public.materiais m ON m.id = mp.material_id
   WHERE mp.os_id = p_os_id AND NOT EXISTS (SELECT 1 FROM public.estoque_reservas r WHERE r.os_id = mp.os_id AND r.material_id = mp.material_id AND r.status IN ('reservada','parcial'))
$function$;

CREATE FUNCTION public.os_material_sem_baixa_texto(p_os_id uuid) RETURNS text LANGUAGE sql STABLE AS $function$ SELECT NULL::text $function$;

CREATE FUNCTION public.reservar_materiais_os_interno(p_os_id uuid, p_uid uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r RECORD; l RECORD; v_restante NUMERIC; v_reservado NUMERIC; v_faltantes JSONB := '[]'::jsonb;
BEGIN
  FOR r IN SELECT * FROM public.os_materiais_previstos WHERE os_id = p_os_id LOOP
    IF EXISTS (
      SELECT 1 FROM public.estoque_reservas
       WHERE os_id = p_os_id AND material_id = r.material_id
         AND COALESCE(os_item_id,'00000000-0000-0000-0000-000000000000'::uuid)
           = COALESCE(r.os_item_id,'00000000-0000-0000-0000-000000000000'::uuid) AND status <> 'liberada'
    ) THEN CONTINUE; END IF;
    v_restante := r.quantidade;
    FOR l IN SELECT * FROM public.material_lotes
              WHERE material_id = r.material_id AND (quantidade - quantidade_reservada) > 0
              ORDER BY validade NULLS LAST, created_at FOR UPDATE LOOP
      EXIT WHEN v_restante <= 0;
      v_reservado := LEAST(v_restante, l.quantidade - l.quantidade_reservada);
      UPDATE public.material_lotes SET quantidade_reservada = quantidade_reservada + v_reservado WHERE id = l.id;
      INSERT INTO public.estoque_reservas(os_id, os_item_id, tarefa_id, material_id, lote_id, quantidade, status, created_by)
      VALUES (p_os_id, r.os_item_id, r.tarefa_id, r.material_id, l.id, v_reservado,
              CASE WHEN v_reservado < r.quantidade THEN 'parcial' ELSE 'reservada' END, p_uid);
      v_restante := v_restante - v_reservado;
    END LOOP;
    IF v_restante > 0 THEN
      v_faltantes := v_faltantes || jsonb_build_object('material_id', r.material_id, 'faltante', v_restante);
    END IF;
  END LOOP;
  RETURN jsonb_build_object('os_id', p_os_id, 'faltantes', v_faltantes);
END;
$function$;

CREATE FUNCTION public.tg_os_marca_estoque_baixado() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v boolean;
BEGIN
  v := EXISTS (SELECT 1 FROM public.movimentacoes_estoque s
                WHERE s.os_id = NEW.os_id AND s.tipo='saida' AND s.origem='baixa_os'
                  AND NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque e
                                   WHERE e.movimentacao_origem_id = s.id AND e.tipo='entrada'));
  UPDATE public.ordens_servico SET estoque_baixado = v WHERE id = NEW.os_id AND estoque_baixado IS DISTINCT FROM v;
  RETURN NULL;
END $function$;
CREATE TRIGGER tg_os_marca_estoque_baixado AFTER INSERT ON public.movimentacoes_estoque FOR EACH ROW
  WHEN (new.os_id IS NOT NULL AND new.origem = ANY (ARRAY['baixa_os'::text, 'estorno_os'::text])) EXECUTE FUNCTION public.tg_os_marca_estoque_baixado();

CREATE FUNCTION public.tg_apontamento_alimenta_agenda() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare v_agenda uuid;
begin
  v_agenda := new.agenda_id;
  if v_agenda is null and new.maquina_id is not null and new.os_id is not null then
    select a.id into v_agenda from public.maquinas_agenda a
    where a.maquina_id = new.maquina_id
      and a.os_id = new.os_id
      and a.status in ('agendado','em_producao')
    order by coalesce(a.inicio_previsto, a.inicio) nulls last limit 1;
    if v_agenda is not null then new.agenda_id := v_agenda; end if;
  end if;
  if v_agenda is null then return new; end if;
  if new.finalizado_em is not null then
    update public.maquinas_agenda set status='concluido',
      inicio_real=coalesce(inicio_real, new.iniciado_em), fim_real=new.finalizado_em,
      minutos_reais=greatest(0, round(extract(epoch from (new.finalizado_em - coalesce(inicio_real, new.iniciado_em)))/60))::int
     where id=v_agenda;
  else
    update public.maquinas_agenda set status='em_producao',
      inicio_real=coalesce(inicio_real, new.iniciado_em) where id=v_agenda;
  end if;
  return new;
end $function$;
CREATE TRIGGER tg_apontamento_agenda BEFORE INSERT OR UPDATE OF finalizado_em ON public.apontamentos_producao FOR EACH ROW EXECUTE FUNCTION public.tg_apontamento_alimenta_agenda();

-- Resumo de fechar_os: só a conta que a migração troca. Devolve se a OS ainda precisa de baixa.
CREATE FUNCTION public.fechar_os(os_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  RETURN to_jsonb(EXISTS (SELECT 1 FROM public.os_materiais_previstos mp WHERE mp.os_id = fechar_os.os_id)
     AND NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque me
                     WHERE me.os_id = fechar_os.os_id AND me.tipo='saida' AND me.origem='baixa_os'));
END $function$;

CREATE FUNCTION public.estornar_baixa_estoque_os(p_movimentacao_origem_id uuid, p_motivo text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid; m record; v_new uuid; v_custo uuid; v_valor numeric;
BEGIN
  IF NULLIF(trim(p_motivo),'') IS NULL THEN RAISE EXCEPTION 'Motivo obrigatório'; END IF;
  v_uid := public.require_permission('estoque.reverse');
  SELECT * INTO m FROM public.movimentacoes_estoque WHERE id = p_movimentacao_origem_id AND tipo = 'saida' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Movimentação de saída não encontrada'; END IF;
  IF m.origem IS DISTINCT FROM 'baixa_os' THEN
    RAISE EXCEPTION 'Por aqui só se estorna baixa de material de OS. Esta saída veio de "%".', coalesce(m.origem, 'sem origem');
  END IF;
  IF EXISTS (SELECT 1 FROM public.movimentacoes_estoque WHERE movimentacao_origem_id = p_movimentacao_origem_id AND tipo = 'entrada') THEN
    RAISE EXCEPTION 'Movimentação já estornada';
  END IF;
  UPDATE public.material_lotes SET quantidade = quantidade + m.quantidade WHERE id = m.lote_id;
  INSERT INTO public.movimentacoes_estoque
    (material_id, lote_id, tipo, quantidade, unidade, custo_unitario_snapshot,
     os_id, os_item_id, tarefa_id, usuario_id, origem, movimentacao_origem_id, motivo)
  VALUES (m.material_id, m.lote_id, 'entrada', m.quantidade, m.unidade, m.custo_unitario_snapshot,
          m.os_id, m.os_item_id, m.tarefa_id, v_uid, 'estorno_os', p_movimentacao_origem_id, p_motivo)
  RETURNING id INTO v_new;
  INSERT INTO public.custos_operacionais_os
    (os_id, os_item_id, tarefa_id, categoria, origem, quantidade, valor_unitario, usuario_id)
  VALUES (m.os_id, m.os_item_id, m.tarefa_id, 'material', 'estorno_baixa',
          -m.quantidade, coalesce(m.custo_unitario_snapshot, 0), v_uid)
  RETURNING id, total INTO v_custo, v_valor;
  RETURN jsonb_build_object('movimentacao_id', v_new, 'custo_estornado', v_valor);
END; $function$;

CREATE FUNCTION public.baixar_estoque_os(p_os_id uuid, p_consumos jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid; r record; l record; v_qtd numeric; v_movs jsonb := '[]'::jsonb; v_mov uuid;
  v_reservas int; v_pedido numeric; v_restante numeric; v_total_baixado numeric := 0; v_depois boolean := false; v_status_os text;
begin
  v_uid := public.require_permission('estoque.exit');
  perform 1 from public.ordens_servico o where o.id = p_os_id for update;
  if not found then raise exception 'OS não encontrada'; end if;
  if exists (select 1 from public.movimentacoes_estoque m
             where m.os_id = p_os_id and m.tipo='saida' and m.origem='baixa_os') then
    raise exception 'Estoque desta OS já foi baixado.';
  end if;

  select o.status::text into v_status_os from public.ordens_servico o where o.id = p_os_id;
  if v_status_os in ('concluido','faturado','cancelado') then
    v_depois := true;
    perform public.reservar_materiais_os_interno(p_os_id, v_uid);
  end if;

  select count(*) into v_reservas from public.estoque_reservas res
   where res.os_id = p_os_id and res.status in ('reservada','parcial');
  if v_reservas = 0 then
    raise exception 'Nao da para baixar: falta material no estoque. %', public.materiais_faltantes_da_os(p_os_id);
  end if;

  for r in select * from public.estoque_reservas res
           where res.os_id = p_os_id and res.status in ('reservada','parcial')
           order by res.material_id for update
  loop
    v_restante := r.quantidade - r.quantidade_baixada;
    if v_restante <= 0 then continue; end if;
    if p_consumos is not null then
      select coalesce(sum((c->>'quantidade')::numeric),0) into v_pedido
        from jsonb_array_elements(p_consumos) c
       where (c->>'material_id')::uuid = r.material_id;
      select coalesce(sum((m->>'quantidade')::numeric),0) into v_total_baixado
        from jsonb_array_elements(v_movs) m
       where (m->>'material_id')::uuid = r.material_id;
      v_qtd := least(v_restante, greatest(v_pedido - v_total_baixado, 0));
    else
      v_qtd := v_restante;
    end if;
    if v_qtd <= 0 then continue; end if;
    select * into l from public.material_lotes ml where ml.id = r.lote_id for update;
    if l.quantidade < v_qtd then raise exception 'O lote tem % e a baixa pede %.', l.quantidade, v_qtd; end if;
    update public.material_lotes
       set quantidade = quantidade - v_qtd,
           quantidade_reservada = greatest(quantidade_reservada - v_qtd, 0)
     where id = r.lote_id;
    update public.estoque_reservas
       set quantidade_baixada = quantidade_baixada + v_qtd,
           status = case when quantidade_baixada + v_qtd >= quantidade then 'baixada' else 'parcial' end
     where id = r.id;
    insert into public.movimentacoes_estoque
      (material_id, lote_id, tipo, quantidade, unidade, custo_unitario_snapshot,
       os_id, os_item_id, tarefa_id, usuario_id, origem, motivo)
    values (r.material_id, r.lote_id,'saida', v_qtd, l.unidade, l.custo_unitario_snapshot,
            p_os_id, r.os_item_id, r.tarefa_id, v_uid,'baixa_os','Baixa transacional da OS')
    returning id into v_mov;
    insert into public.custos_operacionais_os
      (os_id, os_item_id, tarefa_id, categoria, origem, quantidade, valor_unitario, usuario_id)
    values (p_os_id, r.os_item_id, r.tarefa_id,'material','baixa_estoque', v_qtd, l.custo_unitario_snapshot, v_uid);
    v_movs := v_movs || jsonb_build_object('movimentacao_id', v_mov,'material_id', r.material_id,'quantidade', v_qtd);
  end loop;
  if jsonb_array_length(v_movs) = 0 then raise exception 'Nenhuma quantidade foi informada para baixa.'; end if;
  return jsonb_build_object('os_id', p_os_id, 'movimentacoes', v_movs);
end; $function$;

CREATE FUNCTION public.os_bloqueios_para(os_id uuid, novo_status status_os)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_os public.ordens_servico%ROWTYPE;
  v_bloqueios jsonb := '[]'::jsonb;
  v_faltando TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_staff(auth.uid()) THEN
    RAISE EXCEPTION 'Usuário sem permissão para consultar a OS.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_os FROM public.ordens_servico WHERE id = os_bloqueios_para.os_id;
  IF v_os.status = novo_status THEN
    RETURN '[]'::jsonb;
  END IF;
  IF public.status_os_exige_validacoes_producao(novo_status) AND novo_status NOT IN ('concluido', 'faturado') THEN
    IF NOT EXISTS (SELECT 1 FROM public.arquivos WHERE arquivos.os_id = os_bloqueios_para.os_id AND final_producao = true) THEN
      v_bloqueios := v_bloqueios || jsonb_build_object('codigo', 'sem_arquivo_final', 'titulo', 'Sem arquivo final de produção');
    END IF;
    SELECT string_agg(m.nome || ' (falta ' || ROUND(omo.quantidade - m.estoque, 2) || ')', ', ') INTO v_faltando
    FROM public.os_materiais_obrigatorios omo JOIN public.materiais m ON m.id = omo.material_id
    WHERE omo.os_id = os_bloqueios_para.os_id AND m.estoque < omo.quantidade;
    IF v_faltando IS NOT NULL THEN
      v_bloqueios := v_bloqueios || jsonb_build_object('codigo', 'material_insuficiente', 'titulo', 'Material obrigatório em falta', 'resolver', 'Sem saldo de: ' || v_faltando || '. Dê entrada no estoque ou compre.');
    END IF;
  END IF;
  RETURN v_bloqueios;
END;
$function$;

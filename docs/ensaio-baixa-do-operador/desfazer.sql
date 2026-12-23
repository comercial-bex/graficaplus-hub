-- Volta ao que era antes da migração 20261223120000: o texto vivo das duas funções trocadas e o fim das novas.
BEGIN;
CREATE OR REPLACE FUNCTION public.baixar_estoque_os(p_os_id uuid, p_consumos jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid; r record; l record; v_qtd numeric; v_movs jsonb := '[]'::jsonb; v_mov uuid;
  v_reservas int; v_pedido numeric; v_restante numeric; v_total_baixado numeric := 0; v_depois boolean := false; v_est numeric; v_status_os text;
begin
  v_uid := public.require_permission('estoque.exit');
  perform 1 from public.ordens_servico o where o.id = p_os_id for update;
  if not found then raise exception 'OS não encontrada'; end if;
  if exists (select 1 from public.movimentacoes_estoque m
             where m.os_id = p_os_id and m.tipo='saida' and m.origem='baixa_os') then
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

  select o.status::text into v_status_os from public.ordens_servico o where o.id = p_os_id;
  if v_status_os in ('concluido','faturado','cancelado') then
    v_depois := true;
    perform public.reservar_materiais_os_interno(p_os_id, v_uid);
  end if;

  select count(*) into v_reservas from public.estoque_reservas res
   where res.os_id = p_os_id and res.status in ('reservada','parcial');
  if v_reservas = 0 then
    -- A mensagem antiga mandava "gerar a previsao e reservar", que e o que a
    -- conversao JA faz sozinha. O motivo real, quase sempre, e outro: nao ha
    -- material no estoque para reservar. Dizer QUAL e QUANTO poupa o operador
    -- de procurar o defeito no lugar errado.
    DECLARE v_falta text;
    BEGIN
      v_falta := public.materiais_faltantes_da_os(p_os_id);
      IF v_falta IS NOT NULL THEN
        raise exception 'Nao da para baixar: falta material no estoque. %', v_falta
          using errcode = 'P0001',
                hint = 'De entrada no estoque desses materiais e tente de novo.';
      END IF;
      raise exception 'Nao ha material reservado para esta OS, e nada consta como faltando. Confira a ficha do produto: sem receita, nao ha o que baixar.'
        using errcode = 'P0001';
    END;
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
    if not found then raise exception 'Lote do material não encontrado.'; end if;
    if l.quantidade < v_qtd then
      raise exception 'O lote de % tem % e a baixa pede %.',
        (select nome from public.materiais where id = r.material_id), l.quantidade, v_qtd;
    end if;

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
    values (p_os_id, r.os_item_id, r.tarefa_id,'material','baixa_estoque', v_qtd,
            l.custo_unitario_snapshot, v_uid);

    v_movs := v_movs || jsonb_build_object('movimentacao_id', v_mov,'material_id', r.material_id,'quantidade', v_qtd);
  end loop;

  if jsonb_array_length(v_movs) = 0 then
    raise exception 'Nenhuma quantidade foi informada para baixa. Ajuste os valores e confirme de novo.'
      using errcode = 'P0001';
  end if;

  if v_depois then
    select coalesce(sum(co.total),0) into v_est from public.custos_operacionais_os co
     where co.os_id = p_os_id and co.categoria = 'material' and co.origem = 'fechamento_assistido';
    if v_est > 0 and public.os_material_sem_baixa_texto(p_os_id) is not null then
      select least(v_est, coalesce(round(sum((x->>'quantidade')::numeric * coalesce(p.c,0)),2),0)) into v_est
        from jsonb_array_elements(v_movs) x
        left join (select mp.material_id, sum(mp.quantidade*coalesce(mp.custo_unitario_previsto,0))/nullif(sum(mp.quantidade),0) c
                     from public.os_materiais_previstos mp where mp.os_id = p_os_id group by mp.material_id) p
          on p.material_id = (x->>'material_id')::uuid;
    end if;
    if v_est > 0 then
      insert into public.custos_operacionais_os (os_id, categoria, origem, quantidade, valor_unitario, usuario_id)
      values (p_os_id, 'material', 'fechamento_assistido', -1, v_est, v_uid);
    end if;
    if v_status_os <> 'cancelado' then
      update public.ordens_servico o
         set custo_real = coalesce(v.custo_realizado,0), margem_real = coalesce(v.margem_realizada,0),
             fechamento_estimativas = coalesce((select jsonb_agg(e.x order by e.n)
                   from jsonb_array_elements(coalesce(o.fechamento_estimativas,'[]'::jsonb)) with ordinality e(x,n)
                  where (e.x #>> '{}') not like 'Estoque sem baixa:%'), '[]'::jsonb) || to_jsonb(
               'Baixa de estoque registrada em ' || to_char(public.hoje_br(),'DD/MM/YYYY') || ', depois do fechamento.'
               || coalesce(' Ainda sem baixa: ' || public.os_material_sem_baixa_texto(p_os_id) || '.', ''))
        from public.vw_resultado_os v
       where o.id = p_os_id and v.os_id = o.id;
    end if;
    perform public.liberar_reservas_da_os(p_os_id, 'sobra da baixa');
  end if;

  update public.ordens_servico set status_producao='material_baixado' where id = p_os_id;
  perform public.registrar_evento_os(p_os_id,'os',p_os_id,'baixa_estoque','Baixa de estoque',null,
                                     jsonb_build_object('movimentacoes', v_movs));
  return jsonb_build_object('os_id', p_os_id, 'movimentacoes', v_movs, 'sem_baixa', public.os_material_sem_baixa_texto(p_os_id));
end; $function$;
CREATE OR REPLACE FUNCTION public.lembretes_da_equipe()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Belem')::date;
  v_qtd int;
  v_total numeric;
  v_lista text;
  v_fin text := '';
  v_op text := '';
  v_nfin int := 0;
  v_nop int := 0;
  v_enf_fin int := 0;
  v_enf_op int := 0;
  v_ctx jsonb;
BEGIN
  -- ===================== FINANCEIRO =====================

  -- 1. Contas a pagar vencidas.
  SELECT count(*), coalesce(sum(l.valor), 0),
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT cp.valor,
           row_number() OVER (ORDER BY cp.vencimento, cp.id) AS ordem,
           format('%s · %s · %s · venceu há %s',
             coalesce(nullif(btrim(cp.fornecedor), ''), 'sem fornecedor'),
             left(coalesce(nullif(btrim(cp.descricao), ''), 'sem descrição'), 100),
             public._reais(cp.valor),
             public._dias(v_hoje - cp.vencimento)) AS linha
    FROM public.contas_pagar cp
    WHERE cp.status::text IN ('aberta', 'atrasada') AND cp.vencimento < v_hoje
  ) l;
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Contas a pagar vencidas: %s, somando %s.\n%s%s\nSe já foi paga, registre o pagamento em Caixa e contas a pagar.',
      v_qtd, public._reais(v_total), v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nfin := v_nfin + 1;
  END IF;

  -- 2. Parcelas a receber vencidas.
  SELECT count(*), coalesce(sum(l.valor), 0),
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT p.valor,
           row_number() OVER (ORDER BY p.vencimento, p.id) AS ordem,
           format('OS #%s · %s · parcela %s · %s · venceu há %s',
             coalesce(os.numero::text, 'sem OS'),
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             p.parcela, public._reais(p.valor),
             public._dias(v_hoje - p.vencimento)) AS linha
    FROM public.parcelas_receber p
    JOIN public.contas_receber cr ON cr.id = p.conta_id
    LEFT JOIN public.ordens_servico os ON os.id = cr.os_id
    LEFT JOIN public.clientes c ON c.id = cr.cliente_id
    WHERE p.status <> 'paga' AND p.vencimento < v_hoje
  ) l;
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Parcelas a receber vencidas: %s, somando %s.\n%s%s\nAbra Contas a receber, dê baixa no que já entrou e cobre o resto.',
      v_qtd, public._reais(v_total), v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nfin := v_nfin + 1;
  END IF;

  -- Reembolsos (15/10/2026): os verdes para aprovar e o total da sexta.
  SELECT count(*), coalesce(sum(r.valor), 0),
         string_agg(format('nº %s · %s · %s · %s', r.numero, split_part(btrim(u.nome), ' ', 1),
           left(r.descricao, 60), public._reais(r.valor)), E'\n' ORDER BY r.created_at)
    INTO v_qtd, v_total, v_lista
    FROM public.reembolsos r JOIN public.usuarios u ON u.id = r.solicitante_id
   WHERE r.status = 'aguardando' AND r.cor IN ('verde', 'empresa');
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Reembolsos para aprovar: %s, somando %s.\n%s\nConfira a foto do comprovante em Financeiro › Reembolsos.',
      v_qtd, public._reais(v_total), v_lista));
    v_nfin := v_nfin + 1;
  END IF;
  SELECT count(*), coalesce(sum(cp.valor), 0),
         string_agg(format('%s · %s · vence %s', cp.fornecedor, public._reais(cp.valor), to_char(cp.vencimento, 'DD/MM')),
           E'\n' ORDER BY cp.vencimento)
    INTO v_qtd, v_total, v_lista
    FROM public.contas_pagar cp
   WHERE cp.categoria = 'reembolso' AND cp.status = 'aberta' AND cp.vencimento >= v_hoje;
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Reembolsos aprovados a pagar: %s.\n%s\nPague em Caixa e contas a pagar; os reembolsos viram pagos sozinhos.',
      public._reais(v_total), v_lista));
    v_nfin := v_nfin + 1;
  END IF;

  -- 3. Comprovantes do portal para conferir.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY pc.created_at, pc.id) AS ordem,
           format('%s · enviado há %s',
             coalesce(nullif(btrim(c.nome), ''), 'cliente'),
             public._dias(v_hoje - (pc.created_at AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.portal_comprovantes pc
    LEFT JOIN public.clientes c ON c.id = pc.cliente_id
    WHERE pc.situacao = 'a_conferir'
  ) l;
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Comprovantes de pagamento enviados pelo cliente a conferir: %s.\n%s%s\nAbra o cliente, aba Portal, confira o pagamento e dê a baixa onde for o caso.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nfin := v_nfin + 1;
  END IF;

  -- 4. Comissões a pagar.
  SELECT count(*), coalesce(sum(l.valor), 0),
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT co.valor,
           row_number() OVER (ORDER BY co.created_at, co.id) AS ordem,
           format('OS #%s · %s', coalesce(os.numero::text, 'sem OS'), public._reais(co.valor)) AS linha
    FROM public.comissoes co
    LEFT JOIN public.ordens_servico os ON os.id = co.os_id
    WHERE co.status = 'a_pagar' AND co.conta_pagar_id IS NULL
  ) l;
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Comissões a pagar: %s, somando %s.\n%s%s\nNo fechamento, gere a conta a pagar em Pagamentos e comissões.',
      v_qtd, public._reais(v_total), v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nfin := v_nfin + 1;
  END IF;

  -- 5. Trabalhos entregues sem nenhuma cobrança.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.numero) AS ordem,
           format('OS #%s · %s · %s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 50)) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.finalidade = 'venda' AND os.status::text IN ('concluido', 'faturado')
      AND NOT EXISTS (SELECT 1 FROM public.contas_receber cr WHERE cr.os_id = os.id)
  ) l;
  IF v_qtd > 0 THEN
    v_fin := concat_ws(E'\n\n', nullif(v_fin, ''), format(
      E'Trabalhos entregues sem nenhuma cobrança: %s.\n%s%s\nGere a cobrança a partir da OS.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nfin := v_nfin + 1;
  END IF;

  -- ===================== OPERAÇÃO =====================

  -- 1. A fila de produção de hoje (a mais urgente primeiro).
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.prazo_entrega NULLS LAST, os.numero) AS ordem,
           format('OS #%s · %s · %s · %s%s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40),
             initcap(replace(os.status::text, '_', ' ')),
             CASE WHEN os.prazo_entrega IS NOT NULL THEN ' · prazo ' || to_char(os.prazo_entrega, 'DD/MM') ELSE '' END) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.status::text IN ('aguardando_producao', 'producao', 'em_producao', 'em_impressao',
                              'em_corte', 'em_acabamento', 'em_uv', 'em_laser_cnc', 'em_3d')
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Fila de produção: %s OS.\n%s%s\nComece pela de menor prazo.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 2. Peças prontas esperando retirada ou entrega.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.updated_at, os.numero) AS ordem,
           format('OS #%s · %s · %s · pronta há %s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40),
             public._dias(v_hoje - (os.updated_at AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.status::text IN ('aguardando_retirada', 'aguardando_entrega')
      AND NOT (
        os.status::text = 'aguardando_entrega'
        AND (COALESCE(os.precisa_entrega, false) OR COALESCE(os.precisa_instalacao, false))
        AND NOT EXISTS (SELECT 1 FROM public.entregas_instalacoes e WHERE e.os_id = os.id AND e.status <> 'cancelada')
      )
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Prontas esperando retirada ou entrega: %s.\n%s%s\nAvise o cliente para retirar ou programe a entrega.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 3. Peças prontas que pedem entrega ou instalação e não têm nada agendado.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.updated_at, os.numero) AS ordem,
           format('OS #%s · %s · %s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40)) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.status::text IN ('aguardando_entrega', 'em_entrega', 'em_instalacao')
      AND (COALESCE(os.precisa_entrega, false) OR COALESCE(os.precisa_instalacao, false))
      AND NOT EXISTS (SELECT 1 FROM public.entregas_instalacoes e WHERE e.os_id = os.id AND e.status <> 'cancelada')
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Prontas que pedem entrega ou instalação e não têm nada agendado: %s.\n%s%s\nAbra Entregas e agende: o cliente está esperando.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 4. Artes esperando o aceite do cliente há mais de 2 dias.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.updated_at, os.numero) AS ordem,
           format('OS #%s · %s · %s · esperando o cliente há %s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40),
             public._dias(v_hoje - (os.updated_at AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.status::text = 'aguardando_aprovacao_arte' AND os.updated_at < now() - interval '2 days'
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Artes esperando o aceite do cliente há mais de 2 dias: %s.\n%s%s\nA produção não começa sem o aceite: reenvie o link ou confirme por telefone.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 5. Orçamentos enviados sem resposta há mais de 7 dias.
  SELECT count(*), coalesce(sum(l.valor), 0),
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT o.valor_total AS valor,
           row_number() OVER (ORDER BY coalesce(o.enviado_em, o.created_at), o.numero) AS ordem,
           format('#%s · %s · %s · %s · enviado há %s', o.numero,
             coalesce(nullif(btrim(c.nome), ''), nullif(btrim(o.contato_nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(o.titulo), ''), 'sem título'), 40),
             public._reais(o.valor_total),
             public._dias(v_hoje - (coalesce(o.enviado_em, o.created_at) AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.orcamentos o
    LEFT JOIN public.clientes c ON c.id = o.cliente_id
    WHERE o.status::text = 'enviado' AND coalesce(o.enviado_em, o.created_at) < now() - interval '7 days'
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Orçamentos enviados sem resposta há mais de 7 dias: %s, somando %s.\n%s%s\nLigue ou mande mensagem antes de expirar.',
      v_qtd, public._reais(v_total), v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 6. Orçamentos sem nenhum item (o 3D tem os itens no orçamento 3D).
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY o.created_at, o.numero) AS ordem,
           format('#%s · %s · %s · %s há %s', o.numero,
             coalesce(nullif(btrim(c.nome), ''), nullif(btrim(o.contato_nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(o.titulo), ''), 'sem título'), 40),
             o.status::text,
             public._dias(v_hoje - (o.created_at AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.orcamentos o
    LEFT JOIN public.clientes c ON c.id = o.cliente_id
    WHERE o.status::text NOT IN ('convertido', 'rejeitado', 'expirado')
      AND NOT EXISTS (SELECT 1 FROM public.orcamento_itens i WHERE i.orcamento_id = o.id)
      AND NOT EXISTS (SELECT 1 FROM public.orcamentos_3d t WHERE t.orcamento_id = o.id)
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Orçamentos sem nenhum item: %s.\n%s%s\nAbra e acrescente os itens, ou rejeite se foi engano.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 7. Materiais no mínimo ou abaixo (com saldo).
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY (m.estoque / nullif(m.estoque_minimo, 0)) NULLS LAST, m.nome) AS ordem,
           format('%s · %s %s (mínimo %s)', m.nome,
             replace(trim_scale(round(m.estoque, 2))::text, '.', ','),
             coalesce(m.unidade, ''),
             replace(trim_scale(round(coalesce(m.estoque_minimo, 0), 2))::text, '.', ',')) AS linha
    FROM public.materiais m
    WHERE coalesce(m.estoque, 0) > 0 AND coalesce(m.estoque, 0) <= coalesce(m.estoque_minimo, 0)
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Materiais no mínimo ou abaixo: %s.\n%s%s\nRepor antes de faltar no meio de um trabalho.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;


  -- 8. OS com o prazo vencido (qualquer etapa, menos as encerradas).
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.prazo_entrega, os.numero) AS ordem,
           format('OS #%s · %s · %s · %s · prazo venceu há %s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40),
             initcap(replace(os.status::text, '_', ' ')),
             public._dias(v_hoje - (os.prazo_entrega AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.finalidade = 'venda' AND os.status::text NOT IN ('concluido', 'faturado', 'cancelado')
      AND os.prazo_entrega < public.hoje_br()
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'OS com o prazo vencido: %s.\n%s%s\nFale com o cliente, combine um novo prazo ou leve a OS adiante no quadro.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 9. Paradas no atendimento ou na criação há mais de 3 dias.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY p.desde, p.numero) AS ordem,
           format('OS #%s · %s · %s · %s há %s', p.numero, p.cliente, p.titulo, p.etapa,
                  public._dias(v_hoje - (p.desde AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM (
      SELECT os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente') AS cliente,
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40) AS titulo,
             initcap(replace(os.status::text, '_', ' ')) AS etapa,
             coalesce((SELECT max(h.mudou_em) FROM public.os_status_historico h WHERE h.os_id = os.id), os.created_at) AS desde,
             os.prazo_entrega
      FROM public.ordens_servico os
      LEFT JOIN public.clientes c ON c.id = os.cliente_id
      WHERE os.finalidade = 'venda'
        AND os.status::text IN ('entrada', 'aguardando_briefing', 'briefing_ok', 'design', 'arte_rejeitada', 'arte_aprovada')
    ) p
    WHERE p.desde < now() - interval '3 days' AND (p.prazo_entrega IS NULL OR p.prazo_entrega >= public.hoje_br())
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'OS paradas no atendimento ou na criação há mais de 3 dias: %s.\n%s%s\nTerminou o briefing ou a arte? Mova no quadro; o cliente é avisado a cada etapa.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 10. Arte marcada como aprovada sem o aceite do cliente registrado.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY os.numero) AS ordem,
           format('OS #%s · %s · %s', os.numero,
             coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
             left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40)) AS linha
    FROM public.ordens_servico os
    LEFT JOIN public.clientes c ON c.id = os.cliente_id
    WHERE os.finalidade = 'venda' AND os.status::text = 'arte_aprovada'
      AND NOT public.arte_aprovada_da_os(os.id)
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Arte marcada como aprovada, mas sem o aceite do cliente registrado: %s.\n%s%s\nEnvie a arte para o cliente aprovar pelo link (e anexe o arquivo final): sem isso a OS não entra na fila de produção.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 11. Parceiros que entraram sozinhos e ainda não têm atendente.
  SELECT count(*), 0::numeric,
         string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
    INTO v_qtd, v_total, v_lista
  FROM (
    SELECT row_number() OVER (ORDER BY pa.created_at) AS ordem,
           format('%s · cadastrou-se há %s', coalesce(nullif(btrim(pa.marca_nome), ''), c.nome, 'parceiro'),
             public._dias(v_hoje - (pa.created_at AT TIME ZONE 'America/Belem')::date)) AS linha
    FROM public.parceiros pa
    LEFT JOIN public.clientes c ON c.id = pa.cliente_id
    WHERE pa.status = 'ativo' AND pa.responsavel_id IS NULL AND pa.usuario_id IS NOT NULL
  ) l;
  IF v_qtd > 0 THEN
    v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
      E'Parceiros novos sem atendente: %s.\n%s%s\nEm Parceiros, toque em "Assumir" e chame no WhatsApp: o primeiro pedido dele só sai com atendente.',
      v_qtd, v_lista,
      CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
    v_nop := v_nop + 1;
  END IF;

  -- 12. OS em produção que ninguém começou numa máquina (laço do chão, 21/11/2026).
  --     "Em produção" sem máquina na OS, sem apontamento aberto e sem job de impressão 3D: a TV mostra a máquina
  --     parada e o tempo de ninguém fica registrado. Sub-bloco com EXCEPTION próprio: se falhar, o resto sai igual.
  BEGIN
    SELECT count(*), 0::numeric,
           string_agg(l.linha, E'\n' ORDER BY l.ordem) FILTER (WHERE l.ordem <= 8)
      INTO v_qtd, v_total, v_lista
    FROM (
      SELECT row_number() OVER (ORDER BY os.prazo_entrega NULLS LAST, os.numero) AS ordem,
             format('OS #%s · %s · %s · parada em produção há %s', os.numero,
               coalesce(nullif(btrim(c.nome), ''), 'sem cliente'),
               left(coalesce(nullif(btrim(os.titulo), ''), 'sem título'), 40),
               public._dias(v_hoje - (os.updated_at AT TIME ZONE 'America/Belem')::date)) AS linha
      FROM public.ordens_servico os
      LEFT JOIN public.clientes c ON c.id = os.cliente_id
      WHERE os.finalidade = 'venda' AND os.status::text = 'em_producao'
        AND os.maquina_id IS NULL
        AND NOT EXISTS (SELECT 1 FROM public.apontamentos_producao a WHERE a.os_id = os.id AND a.finalizado_em IS NULL)
        AND NOT EXISTS (SELECT 1 FROM public.producao_3d_jobs j WHERE j.os_id = os.id)
    ) l;
    IF v_qtd > 0 THEN
      v_op := concat_ws(E'\n\n', nullif(v_op, ''), format(
        E'Em produção, mas ninguém começou numa máquina: %s.\n%s%s\nAbra a OS e use "Começar na máquina": é assim que a TV e o quadro mostram o que está rodando.',
        v_qtd, v_lista,
        CASE WHEN v_qtd > 8 THEN format(E'\n… e mais %s', v_qtd - 8) ELSE '' END));
      v_nop := v_nop + 1;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'lembretes_da_equipe: o bloco "em produção sem máquina" falhou: %', SQLERRM;
  END;

  -- Silêncio quando não há nada: nem "tudo certo" todo dia.
  IF v_nfin > 0 THEN
    v_ctx := jsonb_build_object('resumo', v_fin, 'link', 'https://bexprint.com.br/dashboard',
                                'blocos', v_nfin, 'dia', v_hoje);
    v_enf_fin := public.enqueue_automacoes('lembrete_financeiro', 'equipe', NULL, v_ctx);
  END IF;
  IF v_nop > 0 THEN
    v_ctx := jsonb_build_object('resumo', v_op, 'link', 'https://bexprint.com.br/dashboard',
                                'blocos', v_nop, 'dia', v_hoje);
    v_enf_op := public.enqueue_automacoes('lembrete_operacao', 'equipe', NULL, v_ctx);
  END IF;

  RETURN jsonb_build_object(
    'financeiro', jsonb_build_object('blocos', v_nfin, 'enfileirados', v_enf_fin),
    'operacao', jsonb_build_object('blocos', v_nop, 'enfileirados', v_enf_op)
  );
END;
$function$;
DROP FUNCTION public.fila_das_maquinas();
DROP FUNCTION public._lembrete_das_ligacoes(text);
DROP FUNCTION public.material_previsto_para_baixa(uuid);
DROP FUNCTION public.pode_baixar_material_da_os(uuid);
NOTIFY pgrst, 'reload schema';
COMMIT;

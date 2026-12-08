-- Encerrar a OS libera a reserva de material (onda "reservas presas", 08/12/2026).
-- Idempotente. Sem BEGIN/COMMIT. Nada é apagado, nenhum preço ou orçamento muda, nenhum saldo é criado.

ALTER TABLE public.estoque_reservas
  ADD COLUMN IF NOT EXISTS liberada_em timestamptz,
  ADD COLUMN IF NOT EXISTS liberada_motivo text;

-- 1. O que a OS previa e não saiu do estoque
CREATE OR REPLACE FUNCTION public.os_material_sem_baixa(p_os_id uuid)
RETURNS TABLE(material_id uuid, material text, unidade text, falta numeric, custo_unitario numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  WITH prev AS (
    SELECT p.material_id, sum(p.quantidade) q,
           sum(p.quantidade*coalesce(p.custo_unitario_previsto,0))/nullif(sum(p.quantidade),0) c
      FROM public.os_materiais_previstos p WHERE p.os_id = p_os_id GROUP BY p.material_id
  ), baix AS (
    SELECT m.material_id,
           sum(CASE WHEN m.tipo='saida' AND m.origem='baixa_os' THEN m.quantidade
                    WHEN m.tipo='entrada' AND m.origem='estorno_os' THEN -m.quantidade ELSE 0 END) q
      FROM public.movimentacoes_estoque m WHERE m.os_id = p_os_id GROUP BY m.material_id
  )
  SELECT prev.material_id, mt.nome, mt.unidade, prev.q - coalesce(baix.q,0), coalesce(prev.c,0)
    FROM prev JOIN public.materiais mt ON mt.id = prev.material_id
    LEFT JOIN baix ON baix.material_id = prev.material_id
   WHERE prev.q - coalesce(baix.q,0) > 0.0001
$f$;

CREATE OR REPLACE FUNCTION public.os_material_sem_baixa_texto(p_os_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT string_agg(format('%s %s %s', s.material,
           replace(trim(to_char(s.falta,'FM999999990.00')),'.',','), s.unidade), '; ' ORDER BY s.material)
    FROM public.os_material_sem_baixa(p_os_id) s
$f$;

-- 2. Liberar a reserva (a linha fica, com status 'liberada')
CREATE OR REPLACE FUNCTION public.liberar_reservas_da_os(p_os_id uuid, p_motivo text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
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
END $f$;

REVOKE ALL ON FUNCTION public.os_material_sem_baixa(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.os_material_sem_baixa_texto(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.liberar_reservas_da_os(uuid, text) FROM PUBLIC, anon, authenticated;

-- 3. Toda porta que encerra a OS libera
CREATE OR REPLACE FUNCTION public.tg_os_libera_reservas()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text IN ('concluido','faturado','cancelado') THEN
    PERFORM public.liberar_reservas_da_os(NEW.id,
      CASE WHEN NEW.status::text='cancelado' THEN 'OS cancelada' ELSE 'OS encerrada' END);
  END IF;
  RETURN NULL;
END $f$;
REVOKE ALL ON FUNCTION public.tg_os_libera_reservas() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS tg_os_libera_reservas ON public.ordens_servico;
CREATE TRIGGER tg_os_libera_reservas AFTER UPDATE OF status ON public.ordens_servico
  FOR EACH ROW EXECUTE FUNCTION public.tg_os_libera_reservas();

-- 4. estoque_baixado passa a dizer a verdade
CREATE OR REPLACE FUNCTION public.tg_os_marca_estoque_baixado()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v boolean;
BEGIN
  v := EXISTS (SELECT 1 FROM public.movimentacoes_estoque s
                WHERE s.os_id = NEW.os_id AND s.tipo='saida' AND s.origem='baixa_os'
                  AND NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque e
                                   WHERE e.movimentacao_origem_id = s.id AND e.tipo='entrada'));
  UPDATE public.ordens_servico SET estoque_baixado = v WHERE id = NEW.os_id AND estoque_baixado IS DISTINCT FROM v;
  RETURN NULL;
END $f$;
REVOKE ALL ON FUNCTION public.tg_os_marca_estoque_baixado() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS tg_os_marca_estoque_baixado ON public.movimentacoes_estoque;
CREATE TRIGGER tg_os_marca_estoque_baixado AFTER INSERT ON public.movimentacoes_estoque
  FOR EACH ROW WHEN (NEW.os_id IS NOT NULL AND NEW.origem IN ('baixa_os','estorno_os'))
  EXECUTE FUNCTION public.tg_os_marca_estoque_baixado();

-- 5. Reserva manual não vale para OS encerrada
CREATE OR REPLACE FUNCTION public.reservar_materiais_os(p_os_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_uid uuid; v_status text;
BEGIN
  v_uid := public.require_permission('estoque.reserve');
  SELECT status::text INTO v_status FROM public.ordens_servico WHERE id = p_os_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OS não encontrada'; END IF;
  IF v_status IN ('concluido','faturado','cancelado') THEN
    RAISE EXCEPTION 'OS encerrada não reserva material. Se o material foi usado, registre a baixa.';
  END IF;
  RETURN public.reservar_materiais_os_interno(p_os_id, v_uid);
END $f$;

-- 6. Reserva liberada não impede reservar de novo
DO $m$
DECLARE d text := pg_get_functiondef('public.reservar_materiais_os_interno(uuid,uuid)'::regprocedure);
  k text := $k$= COALESCE(r.os_item_id,'00000000-0000-0000-0000-000000000000'::uuid)$k$;
BEGIN
  IF position($k$status <> 'liberada'$k$ in d) > 0 THEN RETURN; END IF;
  IF position(k in d) = 0 THEN RAISE EXCEPTION 'reservar_materiais_os_interno mudou: revisar migração'; END IF;
  EXECUTE replace(d, k, k || $k$ AND status <> 'liberada'$k$);
END $m$;

-- 7. Baixa depois de encerrar: só o saldo livre, sem contar o custo duas vezes
DO $m$
DECLARE d text := pg_get_functiondef('public.baixar_estoque_os(uuid,jsonb)'::regprocedure);
  k1 text := 'v_total_baixado numeric := 0;';
  k2 text := '  select count(*) into v_reservas from public.estoque_reservas res';
  k3 text := $k$  update public.ordens_servico set status_producao='material_baixado' where id = p_os_id;$k$;
  k4 text := $k$return jsonb_build_object('os_id', p_os_id, 'movimentacoes', v_movs);$k$;
BEGIN
  IF position('v_depois' in d) > 0 THEN RETURN; END IF;
  IF position(k1 in d)=0 OR position(k2 in d)=0 OR position(k3 in d)=0 OR position(k4 in d)=0 THEN
    RAISE EXCEPTION 'baixar_estoque_os mudou: revisar migração';
  END IF;
  d := replace(d, k1, k1 || ' v_depois boolean := false; v_est numeric; v_status_os text;');
  d := replace(d, k2, $n$  select o.status::text into v_status_os from public.ordens_servico o where o.id = p_os_id;
  if v_status_os in ('concluido','faturado','cancelado') then
    v_depois := true;
    perform public.reservar_materiais_os_interno(p_os_id, v_uid);
  end if;

$n$ || k2);
  d := replace(d, k3, $n$  if v_depois then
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

$n$ || k3);
  d := replace(d, k4, $n$return jsonb_build_object('os_id', p_os_id, 'movimentacoes', v_movs, 'sem_baixa', public.os_material_sem_baixa_texto(p_os_id));$n$);
  EXECUTE d;
END $m$;

-- 8. Estorno desfaz também o ajuste da estimativa
DO $m$
DECLARE d text := pg_get_functiondef('public.estornar_baixa_estoque_os(uuid,text)'::regprocedure);
  k text := $k$  PERFORM public.registrar_evento_os(m.os_id, 'movimentacoes_estoque', v_new, 'estorno_estoque',$k$;
BEGIN
  IF position('estimativa_restaurada' in d) > 0 THEN RETURN; END IF;
  IF position(k in d) = 0 THEN RAISE EXCEPTION 'estornar_baixa_estoque_os mudou: revisar migração'; END IF;
  d := replace(d, k, $n$  IF EXISTS (SELECT 1 FROM public.custos_operacionais_os co WHERE co.os_id = m.os_id AND co.categoria='material'
               AND co.origem='fechamento_assistido' AND co.total < 0) THEN
    IF NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque s WHERE s.os_id = m.os_id AND s.tipo='saida' AND s.origem='baixa_os'
                     AND NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque e WHERE e.movimentacao_origem_id = s.id AND e.tipo='entrada')) THEN
      INSERT INTO public.custos_operacionais_os (os_id, categoria, origem, quantidade, valor_unitario, usuario_id)
      SELECT m.os_id, 'material', 'estimativa_restaurada', 1, x.v, v_uid
        FROM (SELECT coalesce(-sum(co.total) FILTER (WHERE co.origem='fechamento_assistido' AND co.total < 0),0)
                   - coalesce(sum(co.total) FILTER (WHERE co.origem='estimativa_restaurada'),0) AS v
                FROM public.custos_operacionais_os co WHERE co.os_id = m.os_id AND co.categoria='material') x
       WHERE x.v > 0;
    END IF;
    UPDATE public.ordens_servico o SET custo_real = coalesce(v.custo_realizado,0), margem_real = coalesce(v.margem_realizada,0)
      FROM public.vw_resultado_os v WHERE o.id = m.os_id AND v.os_id = o.id AND o.status::text IN ('concluido','faturado');
  END IF;

$n$ || k);
  EXECUTE d;
END $m$;

-- 9. fechar_os diz o motivo certo, o que ficou sem baixa, e não baixa sozinha em OS já fechada
DO $m$
DECLARE d text := pg_get_functiondef('public.fechar_os(uuid)'::regprocedure);
  k0 text := 'v_suaves text[] := ARRAY[]::text[];';
  ini int; fim int;
BEGIN
  IF position('v_pendente' in d) > 0 THEN RETURN; END IF;
  ini := position($k$  IF 'materiais_baixados' = ANY(v_suaves) THEN$k$ in d);
  fim := position('  -- Máquina e mão de obra:' in d);
  IF ini = 0 OR fim <= ini OR position(k0 in d) = 0 THEN RAISE EXCEPTION 'fechar_os mudou: revisar migração'; END IF;
  d := substr(d, 1, ini - 1) || $n$  IF 'materiais_baixados' = ANY(v_suaves) THEN
    -- OS que já estava fechada (concluído para faturado) não baixa estoque sozinha.
    SELECT o7.status::text IN ('concluido','faturado') INTO v_ja_fechada FROM public.ordens_servico o7 WHERE o7.id = fechar_os.os_id;
    IF v_ja_fechada THEN
      v_motivo_baixa := 'a OS já estava fechada sem baixa';
    ELSE
      BEGIN
        PERFORM public.baixar_estoque_os(fechar_os.os_id);
        v_baixa_agora := true;
      EXCEPTION WHEN OTHERS THEN
        v_motivo_baixa := CASE WHEN public.has_permission(v_uid, 'estoque.exit')
          THEN 'o estoque não permitiu a baixa' ELSE 'quem fechou não tem permissão de baixar estoque' END;
      END;
    END IF;
    v_pendente := public.os_material_sem_baixa_texto(fechar_os.os_id);
    IF v_baixa_agora THEN
      v_estimativas := v_estimativas || to_jsonb('Material baixado pela reserva (a quantidade planejada, não pesada).'::text);
      SELECT round(coalesce(sum(s.falta * s.custo_unitario),0),2) INTO v_valor_mat
        FROM public.os_material_sem_baixa(fechar_os.os_id) s;
    ELSE
      SELECT round(COALESCE(SUM(mp.quantidade * COALESCE(mp.custo_unitario_previsto, 0)), 0), 2) INTO v_valor_mat
        FROM public.os_materiais_previstos mp WHERE mp.os_id = fechar_os.os_id;
    END IF;
    IF v_valor_mat > 0 AND NOT EXISTS (SELECT 1 FROM public.custos_operacionais_os co
         WHERE co.os_id = fechar_os.os_id AND co.categoria = 'material' AND co.origem = 'fechamento_assistido') THEN
      INSERT INTO public.custos_operacionais_os (os_id, categoria, origem, quantidade, valor_unitario, usuario_id)
      VALUES (fechar_os.os_id, 'material', 'fechamento_assistido', 1, v_valor_mat, v_uid);
    END IF;
    IF NOT v_baixa_agora THEN
      v_estimativas := v_estimativas || to_jsonb(('Material pelo previsto (' || public._reais(v_valor_mat) || '): '
        || v_motivo_baixa || '.')::text);
    END IF;
    IF v_pendente IS NOT NULL THEN
      -- Depois de uma baixa (mesmo parcial) a OS não aceita outra: não mandar "registrar a baixa".
      v_estimativas := v_estimativas || to_jsonb(('Estoque sem baixa: ' || v_pendente
        || CASE WHEN v_baixa_agora THEN '. Essa diferença se acerta no inventário.'
                ELSE '. Esse material não está mais reservado. Se foi usado, registre a baixa.' END)::text);
    END IF;
  END IF;

$n$ || substr(d, fim);
  d := replace(d, k0, k0 || E'\n        v_baixa_agora boolean := false; v_motivo_baixa text; v_pendente text; v_ja_fechada boolean;');
  EXECUTE d;
END $m$;

-- 10. Acerto do que já está preso e da marca de baixa
SELECT public.liberar_reservas_da_os(o.id,
         CASE WHEN o.status::text='cancelado' THEN 'OS cancelada' ELSE 'OS encerrada' END)
  FROM public.ordens_servico o
 WHERE o.status::text IN ('concluido','faturado','cancelado')
   AND EXISTS (SELECT 1 FROM public.estoque_reservas r WHERE r.os_id = o.id AND r.status IN ('reservada','parcial'));

UPDATE public.ordens_servico o SET estoque_baixado = true
 WHERE o.estoque_baixado IS DISTINCT FROM true
   AND EXISTS (SELECT 1 FROM public.movimentacoes_estoque s
                WHERE s.os_id = o.id AND s.tipo='saida' AND s.origem='baixa_os'
                  AND NOT EXISTS (SELECT 1 FROM public.movimentacoes_estoque e
                                   WHERE e.movimentacao_origem_id = s.id AND e.tipo='entrada'));

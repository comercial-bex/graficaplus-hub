-- Fila "Aprovados esperando OS" (tela de Orçamentos): a tela precisa filtrar por sem_os_motivo,
-- o mesmo filtro de pendencias_do_sistema() e do lembrete. A tabela orcamentos tem GRANT por coluna
-- e esta coluna ficou de fora. É só o motivo escrito pela equipe (sem custo nem preço); as linhas
-- continuam limitadas pelas políticas de leitura da tabela. Nada para anon. Pode rodar de novo.
GRANT SELECT (sem_os_motivo) ON public.orcamentos TO authenticated;

-- Data real da entrega (08/12/2026): ordens_servico.data_entrega_real não tinha quem gravasse.
-- Grava quando a peça sai de fato (os_saiu_fisicamente: há entrega, retirada ou instalação concluída e
-- nenhuma ainda marcada ou em rota). Vale para o "Cliente retirou" e para a tela de Entregas.
-- Não preenche OS antiga, não muda status e não manda mensagem. Desfazer a única baixa limpa a data.
CREATE OR REPLACE FUNCTION public.tg_entrega_grava_data_real()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NULL; END IF;
  END IF;
  -- Acessório: a baixa da entrega vale mesmo que a data não grave, mas com aviso no log.
  BEGIN
    IF public.os_saiu_fisicamente(NEW.os_id) THEN
      UPDATE public.ordens_servico o
         SET data_entrega_real = COALESCE((SELECT max(e.data_realizada) FROM public.entregas_instalacoes e
                                            WHERE e.os_id = NEW.os_id AND e.status = 'concluida'), now())
       WHERE o.id = NEW.os_id AND o.data_entrega_real IS NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF OLD.status = 'concluida' THEN
        UPDATE public.ordens_servico o SET data_entrega_real = NULL
         WHERE o.id = NEW.os_id AND o.data_entrega_real IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM public.entregas_instalacoes e
                            WHERE e.os_id = NEW.os_id AND e.status = 'concluida');
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'data real da entrega não gravada (OS %): % [%]', NEW.os_id, SQLERRM, SQLSTATE;
  END;
  RETURN NULL;
END $f$;

DROP TRIGGER IF EXISTS tg_entrega_grava_data_real ON public.entregas_instalacoes;
CREATE TRIGGER tg_entrega_grava_data_real AFTER INSERT OR UPDATE OF status ON public.entregas_instalacoes
  FOR EACH ROW EXECUTE FUNCTION public.tg_entrega_grava_data_real();

REVOKE ALL ON FUNCTION public.tg_entrega_grava_data_real() FROM PUBLIC, anon, authenticated;

-- Transferir carteira (08/12/2026). Idempotente. Aplicar não muda nenhum dado: só cria funções.
-- Quem transfere é uma pessoa (admin ou gestor), pela tela /transferir-carteira, depois de ver a lista.
-- Leva: clientes, orçamentos em rascunho ou enviados, leads em aberto, conversas abertas ou pendentes e tarefas não
-- concluídas. Orçamento aprovado, convertido, recusado ou vencido, OS e histórico ficam com quem fez. Preço não muda.

-- A lista única do que é "carteira": a prévia, a contagem e a transferência leem daqui.
CREATE OR REPLACE FUNCTION public._carteira_itens(p_de uuid)
RETURNS TABLE (tipo text, id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
  SELECT 'clientes', c.id FROM public.clientes c WHERE c.vendedor_id = p_de
  UNION ALL
  SELECT 'orcamentos', o.id FROM public.orcamentos o
   WHERE o.vendedor_id = p_de AND o.status::text IN ('rascunho', 'enviado')
  UNION ALL
  SELECT 'leads', l.id FROM public.leads l
   WHERE l.responsavel_id = p_de AND l.status IN ('novo', 'em_atendimento', 'orcamento')
  UNION ALL
  SELECT 'conversas', w.id FROM public.whatsapp_conversas w
   WHERE w.status::text IN ('aberta', 'pendente')
     AND (w.responsavel_id = p_de OR w.atribuido_para = p_de
          OR EXISTS (SELECT 1 FROM public.whatsapp_atendimentos a
                      WHERE a.conversa_id = w.id AND a.fechado_em IS NULL AND a.responsavel_id = p_de))
  UNION ALL
  SELECT 'tarefas', t.id FROM public.os_tarefas t
   WHERE t.responsavel_id = p_de AND t.status NOT IN ('concluida', 'cancelada')
$f$;

CREATE OR REPLACE FUNCTION public._carteira_exigir_gestor()
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR public.usuario_desativado(v_uid)
     OR NOT (public.has_role(v_uid, 'admin'::public.app_role) OR public.has_role(v_uid, 'gestor'::public.app_role)) THEN
    RAISE EXCEPTION 'Só administrador ou gestor transfere carteira.' USING ERRCODE = '42501';
  END IF;
  RETURN v_uid;
END $f$;

-- Pode receber: da equipe, ativa, sem bloqueio no login e que faz orçamento.
CREATE OR REPLACE FUNCTION public._carteira_pode_receber(p_usuario uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
  SELECT COALESCE(
    public.is_staff(p_usuario)
    AND public.has_permission(p_usuario, 'orcamentos.create')
    AND NOT EXISTS (SELECT 1 FROM auth.users a WHERE a.id = p_usuario AND a.banned_until > now()),
    false)
$f$;

CREATE OR REPLACE FUNCTION public.carteira_pessoas()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
BEGIN
  PERFORM public._carteira_exigir_gestor();
  RETURN (
    SELECT COALESCE(jsonb_agg(to_jsonb(p) ORDER BY p.nome), '[]'::jsonb)
      FROM (
        SELECT u.id, u.nome,
               (u.ativo IS FALSE OR COALESCE(a.banned_until > now(), false)) AS bloqueado,
               a.last_sign_in_at AS ultimo_acesso,
               public._carteira_pode_receber(u.id) AS pode_receber,
               n.clientes, n.orcamentos, n.leads, n.conversas, n.tarefas
          FROM public.usuarios u
          LEFT JOIN auth.users a ON a.id = u.id
          CROSS JOIN LATERAL (
            SELECT count(*) FILTER (WHERE i.tipo = 'clientes') AS clientes,
                   count(*) FILTER (WHERE i.tipo = 'orcamentos') AS orcamentos,
                   count(*) FILTER (WHERE i.tipo = 'leads') AS leads,
                   count(*) FILTER (WHERE i.tipo = 'conversas') AS conversas,
                   count(*) FILTER (WHERE i.tipo = 'tarefas') AS tarefas,
                   count(*) AS total
              FROM public._carteira_itens(u.id) i
          ) n
         WHERE n.total > 0 OR public._carteira_pode_receber(u.id)
      ) p
  );
END $f$;

-- A lista para conferir. A "assinatura" amarra o botão de confirmar ao que foi visto.
CREATE OR REPLACE FUNCTION public.carteira_previa(p_de uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
BEGIN
  PERFORM public._carteira_exigir_gestor();
  RETURN (
    WITH i AS MATERIALIZED (SELECT * FROM public._carteira_itens(p_de))
    SELECT jsonb_build_object(
      'assinatura', (SELECT md5(COALESCE(string_agg(i.tipo || ':' || i.id::text, ',' ORDER BY i.tipo, i.id), '')) FROM i),
      'clientes', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome) ORDER BY c.nome), '[]'::jsonb)
                     FROM i JOIN public.clientes c ON c.id = i.id WHERE i.tipo = 'clientes'),
      'orcamentos', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                              'id', o.id, 'nome', 'Nº ' || o.numero || ' · ' || COALESCE(c.nome, o.contato_nome, o.titulo),
                              'situacao', o.status) ORDER BY o.numero), '[]'::jsonb)
                       FROM i JOIN public.orcamentos o ON o.id = i.id
                       LEFT JOIN public.clientes c ON c.id = o.cliente_id WHERE i.tipo = 'orcamentos'),
      'leads', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', l.id, 'nome', l.nome, 'situacao', l.status) ORDER BY l.nome), '[]'::jsonb)
                  FROM i JOIN public.leads l ON l.id = i.id WHERE i.tipo = 'leads'),
      'conversas', (SELECT COALESCE(jsonb_agg(jsonb_build_object(
                             'id', w.id, 'nome', COALESCE(c.nome, w.nome_contato, w.telefone), 'situacao', w.status)
                             ORDER BY w.ultima_mensagem_at DESC NULLS LAST), '[]'::jsonb)
                      FROM i JOIN public.whatsapp_conversas w ON w.id = i.id
                      LEFT JOIN public.clientes c ON c.id = w.cliente_id WHERE i.tipo = 'conversas'),
      'tarefas', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.titulo, 'situacao', t.status) ORDER BY t.prazo NULLS LAST), '[]'::jsonb)
                    FROM i JOIN public.os_tarefas t ON t.id = i.id WHERE i.tipo = 'tarefas')
    )
  );
END $f$;

-- Troca o vendedor de UM orçamento aberto. Se um gatilho fosse mexer no valor junto, desfaz só este e devolve false.
CREATE OR REPLACE FUNCTION public._carteira_trocar_vendedor_do_orcamento(p_id uuid, p_de uuid, p_para uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE v_antes record; v_depois record;
BEGIN
  SELECT valor_subtotal, valor_total, desconto_valor, desconto_percentual INTO v_antes
    FROM public.orcamentos
   WHERE id = p_id AND vendedor_id = p_de AND status::text IN ('rascunho', 'enviado')
     FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;

  UPDATE public.orcamentos SET vendedor_id = p_para WHERE id = p_id
  RETURNING valor_subtotal, valor_total, desconto_valor, desconto_percentual INTO v_depois;

  IF v_depois IS DISTINCT FROM v_antes THEN
    RAISE EXCEPTION 'valor mudaria' USING ERRCODE = 'CT001';
  END IF;
  RETURN true;
EXCEPTION WHEN SQLSTATE 'CT001' THEN
  RETURN false;
END $f$;

CREATE OR REPLACE FUNCTION public.transferir_carteira(p_de uuid, p_para uuid, p_assinatura text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid := public._carteira_exigir_gestor();
  v_assinatura text;
  v_clientes uuid[];
  v_orcamentos uuid[] := '{}';
  v_fora int[] := '{}';
  v_leads uuid[];
  v_tarefas uuid[];
  v_conversas jsonb := '[]'::jsonb;
  v_quantos jsonb;
  v_log uuid;
  r record;
BEGIN
  IF p_de IS NULL OR p_para IS NULL OR p_de = p_para THEN
    RAISE EXCEPTION 'Escolha duas pessoas diferentes.';
  END IF;
  IF NOT public._carteira_pode_receber(p_para) THEN
    RAISE EXCEPTION 'Quem recebe precisa estar ativo na equipe e poder fazer orçamento.';
  END IF;

  -- Uma transferência por vez: dois cliques ou duas pessoas não se atravessam.
  PERFORM pg_advisory_xact_lock(hashtext('transferir_carteira'));

  SELECT md5(COALESCE(string_agg(i.tipo || ':' || i.id::text, ',' ORDER BY i.tipo, i.id), '')) INTO v_assinatura
    FROM public._carteira_itens(p_de) i;
  IF v_assinatura IS DISTINCT FROM p_assinatura THEN
    RAISE EXCEPTION 'A carteira mudou desde que a lista foi aberta. Confira a lista de novo.';
  END IF;

  FOR r IN
    SELECT o.id, o.numero FROM public._carteira_itens(p_de) i JOIN public.orcamentos o ON o.id = i.id
     WHERE i.tipo = 'orcamentos'
  LOOP
    IF public._carteira_trocar_vendedor_do_orcamento(r.id, p_de, p_para) THEN
      v_orcamentos := v_orcamentos || r.id;
    ELSE
      v_fora := v_fora || r.numero;
    END IF;
  END LOOP;

  FOR r IN
    SELECT w.id, w.responsavel_id, w.atribuido_para,
           (SELECT a.id FROM public.whatsapp_atendimentos a
             WHERE a.conversa_id = w.id AND a.fechado_em IS NULL AND a.responsavel_id = p_de LIMIT 1) AS atendimento
      FROM public._carteira_itens(p_de) i JOIN public.whatsapp_conversas w ON w.id = i.id
     WHERE i.tipo = 'conversas'
       FOR UPDATE OF w
  LOOP
    UPDATE public.whatsapp_conversas
       SET responsavel_id = CASE WHEN responsavel_id = p_de THEN p_para ELSE responsavel_id END,
           atribuido_para = CASE WHEN atribuido_para = p_de THEN p_para ELSE atribuido_para END
     WHERE id = r.id;
    UPDATE public.whatsapp_atendimentos SET responsavel_id = p_para WHERE id = r.atendimento;
    INSERT INTO public.whatsapp_conversa_eventos (conversa_id, tipo, de_usuario, para_usuario, detalhe)
    VALUES (r.id, 'transferida', v_uid, p_para, jsonb_build_object('motivo', 'carteira'));
    v_conversas := v_conversas || jsonb_build_object(
      'id', r.id,
      'responsavel', COALESCE(r.responsavel_id = p_de, false),
      'atribuido', COALESCE(r.atribuido_para = p_de, false),
      'atendimento', r.atendimento);
  END LOOP;

  WITH m AS (
    UPDATE public.clientes SET vendedor_id = p_para WHERE vendedor_id = p_de RETURNING id
  ) SELECT COALESCE(array_agg(id), '{}') INTO v_clientes FROM m;

  WITH m AS (
    UPDATE public.leads SET responsavel_id = p_para
     WHERE responsavel_id = p_de AND status IN ('novo', 'em_atendimento', 'orcamento') RETURNING id
  ) SELECT COALESCE(array_agg(id), '{}') INTO v_leads FROM m;

  WITH m AS (
    UPDATE public.os_tarefas SET responsavel_id = p_para
     WHERE responsavel_id = p_de AND status NOT IN ('concluida', 'cancelada') RETURNING id
  ) SELECT COALESCE(array_agg(id), '{}') INTO v_tarefas FROM m;

  v_quantos := jsonb_build_object(
    'clientes', cardinality(v_clientes), 'orcamentos', cardinality(v_orcamentos), 'leads', cardinality(v_leads),
    'conversas', jsonb_array_length(v_conversas), 'tarefas', cardinality(v_tarefas));

  IF cardinality(v_clientes) + cardinality(v_orcamentos) + cardinality(v_leads)
     + jsonb_array_length(v_conversas) + cardinality(v_tarefas) = 0 THEN
    RAISE EXCEPTION 'Não há nada para transferir desta pessoa.';
  END IF;

  INSERT INTO public.logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes)
  VALUES (v_uid, 'carteira', p_de, 'carteira_transferida', jsonb_build_object(
    'de', p_de, 'para', p_para,
    'de_nome', (SELECT nome FROM public.usuarios WHERE id = p_de),
    'para_nome', (SELECT nome FROM public.usuarios WHERE id = p_para),
    'quantos', v_quantos,
    'itens', jsonb_build_object('clientes', v_clientes, 'orcamentos', v_orcamentos, 'leads', v_leads,
                                'conversas', v_conversas, 'tarefas', v_tarefas),
    'orcamentos_fora', v_fora))
  RETURNING id INTO v_log;

  RETURN jsonb_build_object('ok', true, 'registro', v_log, 'quantos', v_quantos, 'orcamentos_fora', v_fora);
END $f$;

-- Desfaz uma transferência: volta só o que AINDA está com quem recebeu e continua em aberto. O que quem recebeu
-- aprovou, ganhou, perdeu, resolveu ou concluiu já é histórico dele e fica.
CREATE OR REPLACE FUNCTION public.desfazer_transferencia_de_carteira(p_registro uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid := public._carteira_exigir_gestor();
  v_d jsonb;
  v_de uuid;
  v_para uuid;
  v_clientes int;
  v_orcamentos int := 0;
  v_leads int;
  v_conversas int := 0;
  v_tarefas int;
  v_quantos jsonb;
  v_n int;
  v_m int;
  r record;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('transferir_carteira'));

  SELECT detalhes INTO v_d FROM public.logs_auditoria WHERE id = p_registro AND acao = 'carteira_transferida';
  IF NOT FOUND THEN RAISE EXCEPTION 'Transferência não encontrada.'; END IF;
  IF EXISTS (SELECT 1 FROM public.logs_auditoria
              WHERE acao = 'carteira_transferencia_desfeita' AND detalhes->>'registro' = p_registro::text) THEN
    RAISE EXCEPTION 'Esta transferência já foi desfeita.';
  END IF;
  v_de := (v_d->>'de')::uuid;
  v_para := (v_d->>'para')::uuid;

  FOR r IN SELECT x::uuid AS id FROM jsonb_array_elements_text(v_d->'itens'->'orcamentos') x LOOP
    IF public._carteira_trocar_vendedor_do_orcamento(r.id, v_para, v_de) THEN
      v_orcamentos := v_orcamentos + 1;
    END IF;
  END LOOP;

  FOR r IN
    SELECT (x->>'id')::uuid AS id, (x->>'responsavel')::boolean AS responsavel,
           (x->>'atribuido')::boolean AS atribuido, (x->>'atendimento')::uuid AS atendimento
      FROM jsonb_array_elements(v_d->'itens'->'conversas') x
  LOOP
    UPDATE public.whatsapp_conversas
       SET responsavel_id = CASE WHEN r.responsavel AND responsavel_id = v_para THEN v_de ELSE responsavel_id END,
           atribuido_para = CASE WHEN r.atribuido AND atribuido_para = v_para THEN v_de ELSE atribuido_para END
     WHERE id = r.id AND status::text IN ('aberta', 'pendente')
       AND ((r.responsavel AND responsavel_id = v_para) OR (r.atribuido AND atribuido_para = v_para));
    GET DIAGNOSTICS v_n = ROW_COUNT;
    UPDATE public.whatsapp_atendimentos SET responsavel_id = v_de
     WHERE id = r.atendimento AND fechado_em IS NULL AND responsavel_id = v_para;
    GET DIAGNOSTICS v_m = ROW_COUNT;
    IF v_n + v_m > 0 THEN
      v_conversas := v_conversas + 1;
      INSERT INTO public.whatsapp_conversa_eventos (conversa_id, tipo, de_usuario, para_usuario, detalhe)
      VALUES (r.id, 'transferida', v_uid, v_de, jsonb_build_object('motivo', 'carteira_desfeita'));
    END IF;
  END LOOP;

  UPDATE public.clientes SET vendedor_id = v_de
   WHERE vendedor_id = v_para
     AND id IN (SELECT x::uuid FROM jsonb_array_elements_text(v_d->'itens'->'clientes') x);
  GET DIAGNOSTICS v_clientes = ROW_COUNT;

  UPDATE public.leads SET responsavel_id = v_de
   WHERE responsavel_id = v_para AND status IN ('novo', 'em_atendimento', 'orcamento')
     AND id IN (SELECT x::uuid FROM jsonb_array_elements_text(v_d->'itens'->'leads') x);
  GET DIAGNOSTICS v_leads = ROW_COUNT;

  UPDATE public.os_tarefas SET responsavel_id = v_de
   WHERE responsavel_id = v_para AND status NOT IN ('concluida', 'cancelada')
     AND id IN (SELECT x::uuid FROM jsonb_array_elements_text(v_d->'itens'->'tarefas') x);
  GET DIAGNOSTICS v_tarefas = ROW_COUNT;

  v_quantos := jsonb_build_object('clientes', v_clientes, 'orcamentos', v_orcamentos, 'leads', v_leads,
                                  'conversas', v_conversas, 'tarefas', v_tarefas);

  INSERT INTO public.logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes)
  VALUES (v_uid, 'carteira', v_de, 'carteira_transferencia_desfeita',
          jsonb_build_object('registro', p_registro, 'de', v_para, 'para', v_de, 'quantos', v_quantos));

  RETURN jsonb_build_object('ok', true, 'quantos', v_quantos);
END $f$;

-- O desfazer confia no registro: só as funções acima podem gravá-lo (a equipe pode inserir outros registros).
CREATE OR REPLACE FUNCTION public.tg_registro_de_carteira_so_pelo_sistema()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $f$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'O registro de transferência de carteira é gravado só pelo sistema.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $f$;

DROP TRIGGER IF EXISTS tg_registro_de_carteira_so_pelo_sistema ON public.logs_auditoria;
CREATE TRIGGER tg_registro_de_carteira_so_pelo_sistema
  BEFORE INSERT ON public.logs_auditoria
  FOR EACH ROW
  WHEN (NEW.acao IN ('carteira_transferida', 'carteira_transferencia_desfeita'))
  EXECUTE FUNCTION public.tg_registro_de_carteira_so_pelo_sistema();

REVOKE ALL ON FUNCTION public._carteira_itens(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._carteira_exigir_gestor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._carteira_pode_receber(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._carteira_trocar_vendedor_do_orcamento(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_registro_de_carteira_so_pelo_sistema() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.carteira_pessoas() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.carteira_previa(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.transferir_carteira(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.desfazer_transferencia_de_carteira(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.carteira_pessoas() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.carteira_previa(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.transferir_carteira(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.desfazer_transferencia_de_carteira(uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

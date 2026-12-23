-- Avisos de orçamento no grupo da equipe: o que já foi avisado e continua parado volta num aviso só por dia.
--
-- APLICADA no banco vivo em 23/12/2026, direto pela consulta da Lovable (não está em drizzle/migrations).
--
-- Antes, cada pendência urgente repetia o próprio aviso a cada 24 horas. Em 30 dias foram 300 avisos no grupo sobre
-- 15 orçamentos (7 de cada 10 mensagens do grupo). O aviso novo se perdia no meio da repetição.
--
-- Agora: pendência nova, que mudou, ou cujo aviso falhou continua saindo na hora, em aviso próprio. O lembrete do que
-- não foi resolvido vai junto, num resumo, na primeira rodada do dia (urgente todo dia, o resto a cada 7 dias).
-- O dia é o de Belém, e não mais 24 horas corridas, para tudo cair na mesma rodada.
--
-- Resumo que o WhatsApp recusou volta como resumo, e não como um aviso para cada linha.
--
-- Só muda a função do aviso interno: destino, detecção, tabela e agendamento ficam iguais. Nada vai a cliente.
-- Desfazer: recriar a função como está em 20261115180000_precos_pendentes_e_alertas_de_integridade.sql.
CREATE OR REPLACE FUNCTION public.alerta_integridade_orcamentos(p_enfileirar boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $f$
DECLARE
  v_uid uuid := auth.uid();
  v_grupo text := public.grupo_equipe_destino();
  v_limite constant integer := 15;
  v_tel text[];
  v_mencao text := '';
  r record;
  v_novos integer;
  v_dobrar boolean;
  v_alerta uuid;
  v_fila uuid;
  v_chave text;
  v_texto text;
  v_cab text;
  v_acao text;
  v_resumo_ids uuid[] := ARRAY[]::uuid[];
  v_resumo_linhas text[] := ARRAY[]::text[];
  v_individuais integer := 0;
  v_no_resumo_agora boolean;
  v_no_resumo integer := 0;
  v_quietos integer := 0;
  v_nao_enviados integer := 0;
  v_lista jsonb := '[]'::jsonb;
  v_por_tipo jsonb;
  v_total integer;
  v_urgentes integer;
  v_resumo_fila uuid;
  v_n integer;
  v_plano jsonb;
  v_chaves text[];
  v_resumo_hashes text[] := ARRAY[]::text[];
BEGIN
  IF v_uid IS NOT NULL THEN
    IF NOT public.pode_ver_custo(v_uid) THEN
      RAISE EXCEPTION 'Só quem vê custo e margem consulta este alerta.' USING ERRCODE = '42501';
    END IF;
    IF p_enfileirar THEN
      RAISE EXCEPTION 'Só o agendamento envia o aviso. Pela tela, a consulta é só leitura.' USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Telefones do gestor para citar no grupo (55 + 10 ou 11 dígitos).
  SELECT COALESCE(array_agg(DISTINCT n), ARRAY[]::text[]) INTO v_tel
  FROM (
    SELECT CASE WHEN length(d) IN (10, 11) THEN '55' || d ELSE d END AS n
    FROM (SELECT regexp_replace(u.telefone, '\D', '', 'g') AS d
            FROM public.usuarios u JOIN public.user_roles ur ON ur.user_id = u.id
           WHERE ur.role = 'gestor'::public.app_role AND u.ativo IS NOT FALSE AND NULLIF(btrim(u.telefone), '') IS NOT NULL) x
    WHERE length(d) IN (10, 11, 12, 13)
  ) y;
  IF cardinality(v_tel) > 0 THEN
    SELECT string_agg('@' || t, ' ') INTO v_mencao FROM unnest(v_tel) t;
  END IF;
  v_cab := 'ATENCAO GERENTE' || CASE WHEN v_mencao <> '' THEN ' ' || v_mencao ELSE '' END;

  IF p_enfileirar THEN
    -- O que foi enfileirado e saiu: confirma. O que a fila deu por falho ou cancelado: volta a ser aviso a enviar.
    UPDATE public.alertas_integridade a
       SET status = 'confirmado', confirmado_em = now()
      FROM public.notificacoes_fila f
     WHERE f.id = a.fila_id AND a.status = 'enfileirado' AND f.status = 'enviado';
    UPDATE public.alertas_integridade a
       SET status = 'aviso_nao_enviado', reenvios = a.reenvios + 1,
           ultimo_erro = 'a fila marcou o aviso como ' || f.status
      FROM public.notificacoes_fila f
     WHERE f.id = a.fila_id AND a.status = 'enfileirado' AND f.status IN ('falhou', 'cancelado');
  END IF;

  -- Plano da rodada, em memória (nada de tabela temporária: serve também a consulta em transação de leitura).
  -- Novo, mudou (inclui virar urgente: rascunho que foi enviado), reenviar e lembrete pedem aviso; o resto fica quieto.
  SELECT COALESCE(jsonb_agg(to_jsonb(p)), '[]'::jsonb) INTO v_plano
  FROM (
    SELECT a.tipo, a.chave, a.orcamento_id, a.produto_id, a.numero, a.cliente, a.urgente, a.linha, a.estado,
           md5(a.estado::text) || CASE WHEN a.urgente THEN 'u' ELSE '' END AS h, al.id AS alerta_id,
           CASE WHEN al.id IS NULL THEN 'novo'
                WHEN al.estado_hash <> md5(a.estado::text) || CASE WHEN a.urgente THEN 'u' ELSE '' END THEN 'mudou'
                WHEN al.status = 'aviso_nao_enviado' THEN CASE WHEN al.em_resumo THEN 'lembrete' ELSE 'reenviar' END
                WHEN al.avisado_em IS NULL
                     OR (al.avisado_em AT TIME ZONE 'America/Belem')::date <= public.hoje_br() - CASE WHEN a.urgente THEN 1 ELSE 7 END THEN 'lembrete'
                ELSE 'quieto' END AS acao,
           COALESCE(al.reenvios, 0) AS reenvios
    FROM public._integridade_achados() a
    LEFT JOIN public.alertas_integridade al ON al.chave = a.chave AND al.resolvido_em IS NULL
  ) p;

  SELECT count(*) FILTER (WHERE x.acao IN ('novo', 'mudou', 'reenviar')), count(*), count(*) FILTER (WHERE x.urgente),
         COALESCE(array_agg(x.chave), ARRAY[]::text[])
    INTO v_novos, v_total, v_urgentes, v_chaves
    FROM jsonb_to_recordset(v_plano) AS x(chave text, urgente boolean, acao text);
  -- Passou de 15 avisos novos: os que não são urgentes viram um aviso-resumo. Lembrete não urgente sempre vai no resumo.
  v_dobrar := v_novos > v_limite;

  IF p_enfileirar THEN
    -- O que sumiu dos achados está resolvido. Fica o rastro, não o aviso.
    UPDATE public.alertas_integridade a
       SET status = 'resolvido', resolvido_em = now()
     WHERE a.resolvido_em IS NULL AND a.chave <> ALL (v_chaves);
  END IF;

  FOR r IN SELECT * FROM jsonb_to_recordset(v_plano) AS x(tipo text, chave text, orcamento_id uuid, produto_id uuid,
                 numero integer, cliente text, urgente boolean, linha text, estado jsonb, h text, alerta_id uuid,
                 acao text, reenvios integer)
            ORDER BY x.urgente DESC, x.numero NULLS LAST, x.chave LOOP
    v_alerta := r.alerta_id;
    v_acao := r.acao;
    -- Não urgente em rodada grande ou lembrete vai no resumo. Passou do limite de avisos próprios: o resto também,
    -- para um defeito em massa (custo de produto mudou) não virar dezenas de mensagens.
    v_no_resumo_agora := v_acao <> 'quieto'
      AND (v_acao = 'lembrete' OR (NOT r.urgente AND v_dobrar) OR v_individuais >= v_limite);
    v_texto := v_cab || E'\n' ||
      CASE WHEN r.numero IS NOT NULL THEN format('Orçamento %s · %s', r.numero, r.cliente) ELSE 'Cadastro de produto' END ||
      E'\n' || r.linha || E'\nConfira e autorize agora: ' ||
      CASE WHEN r.orcamento_id IS NOT NULL THEN 'https://bexprint.com.br/orcamentos/' || r.orcamento_id
           ELSE 'https://bexprint.com.br/produtos' END;

    IF p_enfileirar THEN
      IF v_alerta IS NULL THEN
        INSERT INTO public.alertas_integridade (tipo, chave, orcamento_id, produto_id, urgente, estado_hash, texto, detalhes)
        VALUES (r.tipo, r.chave, r.orcamento_id, r.produto_id, r.urgente, r.h, v_texto, r.estado)
        RETURNING id INTO v_alerta;
      ELSE
        UPDATE public.alertas_integridade
           SET urgente = r.urgente, estado_hash = r.h, texto = v_texto, detalhes = r.estado, ultimo_visto_em = now()
         WHERE id = v_alerta;
      END IF;
    END IF;

    IF v_acao = 'quieto' THEN
      v_quietos := v_quietos + 1;
    ELSIF v_no_resumo_agora THEN
      v_no_resumo := v_no_resumo + 1;
      IF p_enfileirar THEN
        v_resumo_ids := v_resumo_ids || v_alerta;
        v_resumo_hashes := v_resumo_hashes || (r.chave || r.h || ':' || r.reenvios);
      END IF;
      v_resumo_linhas := v_resumo_linhas ||
        (CASE WHEN r.numero IS NOT NULL THEN format('Orçamento %s · %s: ', r.numero, r.cliente) ELSE 'Produto: ' END || r.linha);
    ELSE
      v_individuais := v_individuais + 1;
      IF p_enfileirar THEN
        v_chave := 'grupo_equipe:integridade:' || v_alerta || ':' || r.h || ':' || public.hoje_br() || ':' || r.reenvios;
        v_fila := public.enfileirar_notificacao('whatsapp', v_grupo, NULL, 'aviso_grupo_equipe', 'orcamento',
                    COALESCE(r.orcamento_id, v_alerta), 'aviso_grupo_equipe',
                    jsonb_build_object('texto', v_texto, 'mencionar', to_jsonb(v_tel)), v_chave);
        IF v_fila IS NULL THEN
          -- NULL = grupo desligado, destino inválido, ou esta chave já foi enfileirada hoje. Separa os dois.
          SELECT f.id INTO v_fila FROM public.notificacoes_fila f WHERE f.idempotency_key = v_chave;
        END IF;
        IF v_fila IS NULL THEN
          v_nao_enviados := v_nao_enviados + 1;
          UPDATE public.alertas_integridade
             SET status = 'aviso_nao_enviado', ultimo_erro = 'grupo da equipe desligado ou destino inválido', em_resumo = false
           WHERE id = v_alerta;
        ELSE
          UPDATE public.alertas_integridade
             SET status = 'enfileirado', fila_id = v_fila, avisado_em = now(), em_resumo = false, ultimo_erro = NULL
           WHERE id = v_alerta;
        END IF;
      END IF;
    END IF;

    v_lista := v_lista || jsonb_build_object(
      'tipo', r.tipo, 'orcamento', r.numero, 'orcamento_id', r.orcamento_id, 'produto_id', r.produto_id,
      'cliente', r.cliente, 'urgente', r.urgente, 'acao', v_acao,
      'vai_em', CASE WHEN v_acao = 'quieto' THEN 'nenhum'
                     WHEN v_no_resumo_agora THEN 'resumo' ELSE 'aviso_proprio' END,
      'texto', r.linha);
  END LOOP;

  -- Um aviso só para tudo que não é urgente (ou que é lembrete). Até 25 linhas, o resto vira contagem.
  IF cardinality(v_resumo_ids) > 0 THEN
    v_texto := v_cab || E'\nResumo de ' || cardinality(v_resumo_ids) || E' pendências de conferência:\n' ||
      array_to_string(v_resumo_linhas[1:25], E'\n') ||
      CASE WHEN cardinality(v_resumo_linhas) > 25 THEN E'\ne mais ' || (cardinality(v_resumo_linhas) - 25) || ' pendências.' ELSE '' END ||
      E'\nConfira e autorize: https://bexprint.com.br/orcamentos';
    v_chave := 'grupo_equipe:integridade:resumo:' ||
      md5((SELECT string_agg(h, ',' ORDER BY h) FROM unnest(v_resumo_hashes) h)) || ':' || public.hoje_br();
    v_resumo_fila := public.enfileirar_notificacao('whatsapp', v_grupo, NULL, 'aviso_grupo_equipe', 'orcamento',
                       v_resumo_ids[1], 'aviso_grupo_equipe',
                       jsonb_build_object('texto', v_texto, 'mencionar', to_jsonb(v_tel)), v_chave);
    IF v_resumo_fila IS NULL THEN
      SELECT f.id INTO v_resumo_fila FROM public.notificacoes_fila f WHERE f.idempotency_key = v_chave;
    END IF;
    IF v_resumo_fila IS NULL THEN
      v_nao_enviados := v_nao_enviados + cardinality(v_resumo_ids);
      UPDATE public.alertas_integridade
         SET status = 'aviso_nao_enviado', ultimo_erro = 'grupo da equipe desligado ou destino inválido', em_resumo = true
       WHERE id = ANY (v_resumo_ids);
    ELSE
      UPDATE public.alertas_integridade
         SET status = 'enfileirado', fila_id = v_resumo_fila, avisado_em = now(), em_resumo = true, ultimo_erro = NULL
       WHERE id = ANY (v_resumo_ids);
    END IF;
  END IF;

  IF p_enfileirar AND v_nao_enviados > 0 THEN
    RAISE WARNING 'alerta de integridade: % aviso(s) não enviado(s): grupo da equipe desligado ou inválido', v_nao_enviados;
  END IF;

  SELECT COALESCE(jsonb_object_agg(t.tipo, t.n), '{}'::jsonb) INTO v_por_tipo
    FROM (SELECT x.tipo, count(*) AS n FROM jsonb_to_recordset(v_plano) AS x(tipo text) GROUP BY x.tipo) t;
  SELECT count(*) INTO v_n FROM public.precos_propostas WHERE status = 'pendente';

  RETURN jsonb_build_object(
    'modo', CASE WHEN p_enfileirar THEN 'enviando' ELSE 'seco' END,
    'rodada_em', now(),
    'grupo_ativo', v_grupo IS NOT NULL,
    'mencionando', to_jsonb(v_tel),
    'total_achados', v_total,
    'urgentes', v_urgentes,
    'por_tipo', v_por_tipo,
    'plano', jsonb_build_object('avisos_proprios', v_individuais, 'itens_no_resumo', v_no_resumo,
                                'avisos_do_resumo', CASE WHEN v_no_resumo > 0 THEN 1 ELSE 0 END,
                                'quietos', v_quietos, 'novos_ou_mudados', v_novos, 'limite_para_resumir', v_limite,
                                'resumiu', v_dobrar),
    'nao_enviados', v_nao_enviados,
    'propostas_de_preco_pendentes', v_n,
    'achados', v_lista);
END $f$;

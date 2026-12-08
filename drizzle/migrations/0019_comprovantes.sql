-- Conferência de comprovante do orçamento. Idempotente. Não mexe em preço, orçamento, parcela nem pagamento, e não altera linha existente.

CREATE OR REPLACE FUNCTION public.conferir_comprovante_do_orcamento(p_id uuid, p_conferido boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid;
  v_marcar boolean := COALESCE(p_conferido, true);
  v_orc uuid;
  v_cliente uuid;
BEGIN
  v_uid := public.require_permission('pagamentos.confirm');

  -- Só muda quem está no estado oposto: o segundo clique não troca quem conferiu nem quando.
  UPDATE public.orcamento_comprovantes
     SET conferido_em  = CASE WHEN v_marcar THEN now() END,
         conferido_por = CASE WHEN v_marcar THEN v_uid END
   WHERE id = p_id AND (conferido_em IS NULL) = v_marcar
  RETURNING orcamento_id INTO v_orc;

  IF NOT FOUND THEN
    IF EXISTS (SELECT 1 FROM public.orcamento_comprovantes WHERE id = p_id) THEN
      RETURN jsonb_build_object('ok', true, 'mudou', false);
    END IF;
    RAISE EXCEPTION 'Comprovante não encontrado.';
  END IF;

  SELECT cliente_id INTO v_cliente FROM public.orcamentos WHERE id = v_orc;

  INSERT INTO public.eventos_negocio (entidade, entidade_id, cliente_id, tipo, titulo, usuario_id)
  VALUES ('orcamento', v_orc, v_cliente,
          CASE WHEN v_marcar THEN 'comprovante_conferido' ELSE 'comprovante_conferencia_desfeita' END,
          CASE WHEN v_marcar THEN 'Comprovante conferido' ELSE 'Conferência do comprovante desfeita' END,
          v_uid);

  INSERT INTO public.logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes)
  VALUES (v_uid, 'orcamento_comprovantes', p_id, 'conferir_comprovante',
          jsonb_build_object('conferido', v_marcar));

  RETURN jsonb_build_object('ok', true, 'mudou', true);
END $f$;

-- p_orcamento_id nulo: orçamentos com comprovante a conferir. Só para quem tem financeiro.read.
-- p_orcamento_id preenchido: todos os comprovantes daquele orçamento. Sem financeiro.read,
-- vem só pagamento_registrado (sim/não) e pagamentos nulo.
CREATE OR REPLACE FUNCTION public.comprovantes_para_conferir(p_orcamento_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid := auth.uid();
  v_fin boolean;
BEGIN
  v_fin := v_uid IS NOT NULL AND public.has_permission(v_uid, 'financeiro.read');

  IF v_uid IS NULL OR NOT (v_fin OR (p_orcamento_id IS NOT NULL AND public.has_permission(v_uid, 'pagamentos.confirm'))) THEN
    RAISE EXCEPTION 'Seu perfil não vê a conferência de comprovantes.' USING ERRCODE = '42501';
  END IF;

  RETURN (
    WITH alvo AS (
      SELECT o.id, o.numero, o.cliente_id, o.contato_nome,
             COALESCE(o.os_id, (SELECT s.id FROM public.ordens_servico s WHERE s.orcamento_id = o.id LIMIT 1)) AS os,
             o.condicao_pagamento->'pix_recebido' AS pix,
             min(c.created_at) AS desde
        FROM public.orcamento_comprovantes c
        JOIN public.orcamentos o ON o.id = c.orcamento_id
       WHERE CASE WHEN p_orcamento_id IS NULL THEN c.conferido_em IS NULL
                  ELSE c.orcamento_id = p_orcamento_id END
       GROUP BY o.id
    )
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
             'orcamento_id', a.id,
             'numero', a.numero,
             'cliente', COALESCE(cl.nome, a.contato_nome),
             'os_numero', os.numero,
             'pix_marcado', a.pix,
             'pagamento_registrado', pg.lista <> '[]'::jsonb,
             'pagamentos', CASE WHEN v_fin THEN pg.lista END,
             'comprovantes', (
               SELECT jsonb_agg(jsonb_build_object(
                        'id', c.id, 'nome', c.nome, 'origem', c.origem, 'created_at', c.created_at,
                        'conferido_em', c.conferido_em, 'conferido_por_nome', u.nome)
                        ORDER BY c.created_at DESC)
                 FROM public.orcamento_comprovantes c
                 LEFT JOIN public.usuarios u ON u.id = c.conferido_por
                WHERE c.orcamento_id = a.id
                  AND (p_orcamento_id IS NOT NULL OR c.conferido_em IS NULL)
             )
           ) ORDER BY a.desde), '[]'::jsonb)
      FROM alvo a
      LEFT JOIN public.clientes cl ON cl.id = a.cliente_id
      LEFT JOIN public.ordens_servico os ON os.id = a.os
      CROSS JOIN LATERAL (
        SELECT COALESCE(jsonb_agg(jsonb_build_object('valor', g.valor, 'data', g.data_pagamento, 'forma', g.forma_pagamento)
                                  ORDER BY g.data_pagamento, g.created_at), '[]'::jsonb) AS lista
          FROM public.pagamentos g
         WHERE g.status = 'pago'
           AND g.pagamento_estornado_id IS NULL
           AND NOT EXISTS (SELECT 1 FROM public.pagamentos e WHERE e.pagamento_estornado_id = g.id)
           AND (g.parcela_id IN (SELECT p.id
                                   FROM public.parcelas_receber p
                                   JOIN public.contas_receber r ON r.id = p.conta_id
                                  WHERE r.orcamento_id = a.id OR r.os_id = a.os)
                OR (g.parcela_id IS NULL AND g.os_id = a.os))
      ) pg
  );
END $f$;

REVOKE ALL ON FUNCTION public.conferir_comprovante_do_orcamento(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.comprovantes_para_conferir(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.conferir_comprovante_do_orcamento(uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.comprovantes_para_conferir(uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

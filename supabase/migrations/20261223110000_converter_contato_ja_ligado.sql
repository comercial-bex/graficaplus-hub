-- Desde 20261223100000 um contato pode estar ligado ao cliente e seguir ABERTO. "Converter" devolvia "já virou cliente"
-- só por existir o vínculo, e o contato ficava sem caminho para abrir o orçamento. Agora só o contato encerrado
-- (ganho ou perdido) volta sem fazer nada; o aberto usa o cliente já ligado. O resto é o texto vivo de 23/12/2026.
CREATE OR REPLACE FUNCTION public.converter_lead_em_cliente(p_lead_id uuid, p_dados jsonb, p_criar_orcamento boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_uid UUID; v_lead public.leads%ROWTYPE; v_cliente_id UUID; v_orcamento_id UUID; v_existing UUID;
BEGIN
  v_uid := public.require_permission('leads.convert');
  SELECT * INTO v_lead FROM public.leads WHERE id = p_lead_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Lead não encontrado'; END IF;

  IF v_lead.cliente_id IS NOT NULL AND v_lead.status IN ('ganho', 'perdido') THEN
    RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', v_lead.cliente_id,
                              'orcamento_id', NULL, 'idempotent', true);
  END IF;

  v_existing := COALESCE(v_lead.cliente_id, NULLIF(p_dados->>'cliente_id','')::uuid);
  IF v_existing IS NULL THEN
    SELECT id INTO v_existing FROM public.clientes
    WHERE (documento_normalizado IS NOT NULL
           AND documento_normalizado = public.normalize_document(COALESCE(p_dados->>'documento', v_lead.documento)))
       OR (telefone_normalizado IS NOT NULL
           AND telefone_normalizado = COALESCE(
                 v_lead.telefone_normalizado,
                 public.normalize_whatsapp_phone(COALESCE(v_lead.telefone, v_lead.telefone_original))))
    LIMIT 1;
  END IF;

  IF v_existing IS NULL THEN
    INSERT INTO public.clientes (nome, razao_social, documento, email, telefone, vendedor_id, created_by, observacoes)
    VALUES (COALESCE(p_dados->>'nome', v_lead.nome),
            COALESCE(p_dados->>'empresa', v_lead.empresa),
            COALESCE(p_dados->>'documento', v_lead.documento),
            public.normalize_email(COALESCE(p_dados->>'email', v_lead.email)),
            COALESCE(p_dados->>'telefone', v_lead.telefone, v_lead.telefone_original),
            v_lead.responsavel_id, v_uid,
            format('Criado por conversão de lead (origem: %s)', coalesce(v_lead.origem,'não informada')))
    RETURNING id INTO v_cliente_id;
  ELSE
    v_cliente_id := v_existing;
  END IF;

  UPDATE public.leads
     SET cliente_id = v_cliente_id, convertido_em = now(), status = 'ganho', etapa = 'convertido'
   WHERE id = p_lead_id;

  -- A conversa do lead passa a ser do cliente (14/10/2026): ficava "sem cliente
  -- vinculado" até a próxima mensagem dele.
  UPDATE public.whatsapp_conversas SET cliente_id = v_cliente_id
   WHERE cliente_id IS NULL AND (lead_id = p_lead_id OR id = v_lead.conversa_id);

  IF p_criar_orcamento THEN
    INSERT INTO public.orcamentos (cliente_id, lead_id, vendedor_id, titulo, descricao, created_by, conversa_id, valor_total)
    VALUES (v_cliente_id, p_lead_id, v_lead.responsavel_id,
            COALESCE(v_lead.interesse,'Orçamento do lead'), v_lead.interesse,
            v_uid, v_lead.conversa_id, COALESCE(v_lead.valor_potencial,0))
    RETURNING id INTO v_orcamento_id;
  END IF;

  INSERT INTO public.eventos_negocio(entidade, entidade_id, cliente_id, tipo, titulo, dados_posteriores, usuario_id)
  VALUES ('lead', p_lead_id, v_cliente_id, 'lead_convertido', 'Lead convertido em cliente',
          jsonb_build_object('cliente_id', v_cliente_id, 'orcamento_id', v_orcamento_id,
                             'origem', v_lead.origem, 'campanha', v_lead.campanha), v_uid);

  RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', v_cliente_id,
                            'orcamento_id', v_orcamento_id,
                            'cliente_existente', v_existing is not null);
END;
$function$;

NOTIFY pgrst, 'reload schema';

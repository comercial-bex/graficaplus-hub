-- Volta ao que era antes das migrações 20261223100000 e 20261223110000. As notas guardadas e os motivos do extrato se perdem: exporte antes.
BEGIN;
CREATE OR REPLACE VIEW public.vw_fluxo_caixa WITH (security_invoker = true) AS
 SELECT CASE WHEN p.status = 'pago'::status_pagamento OR p.pagamento_estornado_id IS NOT NULL THEN COALESCE(p.data_pagamento, p.data_vencimento)
             ELSE COALESCE(p.data_vencimento, p.data_pagamento) END AS data,
    'entrada'::text AS tipo, 'pagamento'::text AS origem, p.valor,
    p.status = 'pago'::status_pagamento OR p.pagamento_estornado_id IS NOT NULL AS realizado, p.os_id,
    COALESCE(p.forma_pagamento, 'nao_informado'::text) AS categoria FROM public.pagamentos p
UNION ALL SELECT cp.vencimento, 'saida'::text, 'conta_pagar'::text, cp.valor, cp.status = 'paga'::status_conta_pagar, cp.os_id, cp.categoria FROM public.contas_pagar cp
UNION ALL SELECT cm.data, cm.tipo, cm.origem, cm.valor, cm.realizado, cm.os_id, COALESCE(cm.categoria, 'geral'::text)
   FROM public.caixa_movimentos cm WHERE cm.pagamento_id IS NULL AND cm.conta_pagar_id IS NULL;
DROP FUNCTION public.classificar_linha_do_extrato(uuid, text);
ALTER TABLE public.caixa_movimentos DROP COLUMN motivo_extrato;
DROP FUNCTION public.ligar_lead_ao_cliente(uuid, uuid);
DROP FUNCTION public.leads_que_ja_sao_clientes();
DROP FUNCTION public._leads_que_ja_sao_clientes();
CREATE OR REPLACE FUNCTION public.marcar_lead_perdido(p_lead_id uuid, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_lead public.leads%rowtype;
begin
  v_uid := public.require_permission('leads.update');
  if coalesce(trim(p_motivo), '') = '' then
    raise exception 'Diga por que o lead foi perdido — é o dado que evita perder o próximo pelo mesmo motivo.';
  end if;

  select * into v_lead from public.leads where id = p_lead_id for update;
  if not found then raise exception 'Lead não encontrado'; end if;
  if v_lead.cliente_id is not null then
    raise exception 'Este lead já virou cliente; não dá para marcar como perdido.';
  end if;

  update public.leads
     set status = 'perdido', etapa = 'perdido', motivo_perda = trim(p_motivo)
   where id = p_lead_id;

  insert into public.eventos_negocio(entidade, entidade_id, tipo, titulo, dados_posteriores, usuario_id)
  values ('lead', p_lead_id, 'lead_perdido', 'Lead perdido',
          jsonb_build_object('motivo', trim(p_motivo), 'origem', v_lead.origem), v_uid);

  return jsonb_build_object('lead_id', p_lead_id, 'status', 'perdido');
end;
$function$;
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

  IF v_lead.cliente_id IS NOT NULL THEN
    RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', v_lead.cliente_id,
                              'orcamento_id', NULL, 'idempotent', true);
  END IF;

  v_existing := NULLIF(p_dados->>'cliente_id','')::uuid;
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
DROP TRIGGER zz_os_concluida_grava_saida ON public.ordens_servico;
DROP FUNCTION public.tg_os_concluida_grava_saida();
DROP FUNCTION public.registrar_nota_fiscal_da_os(uuid, text, text, date, numeric, text, text, text);
DROP FUNCTION public.cancelar_nota_fiscal_da_os(uuid, text);
DROP TABLE public.os_notas_fiscais;
NOTIFY pgrst, 'reload schema';
COMMIT;

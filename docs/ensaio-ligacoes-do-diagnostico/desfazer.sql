-- Volta ao que era antes da migração 20261223100000. As notas guardadas e os motivos do extrato se perdem: exporte antes.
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
DROP TRIGGER zz_os_concluida_grava_saida ON public.ordens_servico;
DROP FUNCTION public.tg_os_concluida_grava_saida();
DROP FUNCTION public.registrar_nota_fiscal_da_os(uuid, text, text, date, numeric, text, text, text);
DROP FUNCTION public.cancelar_nota_fiscal_da_os(uuid, text);
DROP TABLE public.os_notas_fiscais;
NOTIFY pgrst, 'reload schema';
COMMIT;

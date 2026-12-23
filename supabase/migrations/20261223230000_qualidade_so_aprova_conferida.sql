-- Qualidade só aprova peça conferida (23/12/2026)
--
-- Das 36 inspeções registradas, todas aprovaram e 13 não tinham nenhum item da lista marcado. O dono aprovou a trava
-- no diagnóstico: "Aprovado" pede ao menos um item conferido; liberar por exceção é "Aprovado com ressalva", com o
-- motivo escrito. Quem diz se há lista a conferir é o cadastro (qualidade_checklists), não as respostas recebidas:
-- chamada sem resposta nenhuma também é recusada. Só passa sem item quando não existe lista com itens.
-- As inspeções antigas ficam como estão. Não manda mensagem nem muda status.
-- Desfazer: recriar registrar_inspecao sem os dois IF marcados com 23/12.
CREATE OR REPLACE FUNCTION public.registrar_inspecao(p_os_id uuid, p_resultado text, p_respostas jsonb DEFAULT '[]'::jsonb, p_fotos jsonb DEFAULT '[]'::jsonb, p_observacao text DEFAULT NULL::text, p_os_item_id uuid DEFAULT NULL::uuid, p_checklist_id uuid DEFAULT NULL::uuid)
 RETURNS qualidade_inspecoes
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid; v_inspecao public.qualidade_inspecoes%rowtype;
  v_respostas jsonb := case when jsonb_typeof(p_respostas) = 'array' then p_respostas else '[]'::jsonb end;
begin
  v_uid := public.require_permission('qualidade.manage');
  if p_resultado not in ('aprovado','aprovado_com_ressalva','reprovado','retrabalho') then
    raise exception 'Resultado inválido.'; end if;
  if p_resultado in ('reprovado','retrabalho') and coalesce(length(btrim(p_observacao)),0) < 3 then
    raise exception 'Descreva o que reprovou para a produção saber o que refazer.'; end if;
  -- 23/12: aprovado pede item conferido
  if p_resultado = 'aprovado'
     and not exists (select 1 from jsonb_array_elements(v_respostas) r where r->>'ok' = 'true')
     and (jsonb_array_length(v_respostas) > 0
          or exists (select 1 from public.qualidade_checklists c
                      where (c.id = p_checklist_id or (p_checklist_id is null and c.ativo))
                        and case when jsonb_typeof(c.itens) = 'array' then jsonb_array_length(c.itens) else 0 end > 0)) then
    raise exception 'Marque o que você conferiu na peça. Para liberar sem conferir, use Aprovado com ressalva e escreva o motivo.'; end if;
  -- 23/12: ressalva pede motivo
  if p_resultado = 'aprovado_com_ressalva' and coalesce(length(btrim(p_observacao)),0) < 3 then
    raise exception 'Escreva na observação qual é a ressalva.'; end if;
  if not exists (select 1 from public.ordens_servico o where o.id = p_os_id) then
    raise exception 'OS não encontrada'; end if;
  insert into public.qualidade_inspecoes
    (os_id, os_item_id, checklist_id, responsavel_id, data, respostas, fotos, observacao, resultado)
  values (p_os_id, p_os_item_id, p_checklist_id, v_uid, clock_timestamp(),
          v_respostas, coalesce(p_fotos,'[]'::jsonb),
          nullif(btrim(p_observacao),''), p_resultado)
  returning * into v_inspecao;
  if p_resultado in ('reprovado','retrabalho') then
    perform set_config('app.avancar_os_status','on', true);
    update public.ordens_servico o set status='retrabalho'
     where o.id = p_os_id and o.status not in ('concluido','faturado','cancelado');
    perform set_config('app.avancar_os_status','off', true);
  end if;
  return v_inspecao;
end; $function$;

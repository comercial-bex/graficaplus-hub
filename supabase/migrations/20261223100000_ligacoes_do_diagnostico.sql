-- Ligações que faltavam, do diagnóstico de 23/12/2026. Nenhum registro antigo muda sozinho e nada aqui
-- coloca mensagem em fila. Do que já existia, só mudam a visão vw_fluxo_caixa e uma condição de marcar_lead_perdido.
--   1. Linha do extrato que não é venda nem conta do sistema ganha um motivo (de onde veio o dinheiro).
--   2. Contato (lead) que já é cliente passa a ser ligado ao cadastro, com a pessoa confirmando.
--   3. OS de venda concluída grava a data real de saída quando ninguém registrou antes.
--   4. Nota fiscal emitida fora do sistema fica guardada na OS.

-- ---------------------------------------------------------------- 1. motivo da linha do extrato
ALTER TABLE public.caixa_movimentos ADD COLUMN IF NOT EXISTS motivo_extrato text;
ALTER TABLE public.caixa_movimentos DROP CONSTRAINT IF EXISTS caixa_movimentos_motivo_extrato_check;
ALTER TABLE public.caixa_movimentos ADD CONSTRAINT caixa_movimentos_motivo_extrato_check CHECK (
  motivo_extrato IS NULL
  OR (tipo = 'entrada' AND motivo_extrato IN
      ('venda_ja_registrada', 'venda_fora_do_sistema', 'aporte_do_socio', 'emprestimo', 'devolucao', 'rendimento', 'transferencia', 'outro'))
  OR (tipo = 'saida' AND motivo_extrato IN
      ('conta_ja_registrada', 'compra_sem_conta', 'despesa_sem_conta', 'retirada_do_socio', 'emprestimo', 'tarifa', 'imposto', 'devolucao', 'transferencia', 'outro')));
COMMENT ON COLUMN public.caixa_movimentos.motivo_extrato IS
  'De onde veio (ou para onde foi) uma linha do extrato sem pagamento nem conta ligada. Escrito por classificar_linha_do_extrato.';

CREATE OR REPLACE FUNCTION public.classificar_linha_do_extrato(p_movimento_id uuid, p_motivo text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_uid uuid; m public.caixa_movimentos%ROWTYPE;
BEGIN
  v_uid := public.require_permission('pagamentos.confirm');
  IF NOT public.can_see_financials(v_uid) THEN
    RAISE EXCEPTION 'Dizer a origem do dinheiro é do financeiro.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO m FROM public.caixa_movimentos WHERE id = p_movimento_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Movimento não encontrado.' USING ERRCODE = 'P0002'; END IF;
  IF m.origem <> 'extrato' THEN RAISE EXCEPTION 'Só linha de extrato recebe motivo.'; END IF;
  IF m.pagamento_id IS NOT NULL OR m.conta_pagar_id IS NOT NULL THEN
    RAISE EXCEPTION 'Esta linha já está ligada a um registro do sistema.';
  END IF;
  -- A lista de motivos é a do CHECK da coluna.
  UPDATE public.caixa_movimentos SET motivo_extrato = NULLIF(btrim(p_motivo), '') WHERE id = p_movimento_id;
  RETURN jsonb_build_object('movimento_id', p_movimento_id, 'motivo', NULLIF(btrim(p_motivo), ''));
EXCEPTION WHEN check_violation THEN
  RAISE EXCEPTION 'Este motivo não serve para esta linha.' USING ERRCODE = '22023';
END $$;
REVOKE ALL ON FUNCTION public.classificar_linha_do_extrato(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.classificar_linha_do_extrato(uuid, text) TO authenticated, service_role;

-- "Já registrada" é o mesmo dinheiro de um pagamento ou de uma conta (cartão que junta vendas, por exemplo): somar a
-- linha do banco contaria duas vezes. É a única diferença em relação à visão anterior.
CREATE OR REPLACE VIEW public.vw_fluxo_caixa WITH (security_invoker = true) AS
 SELECT CASE
            WHEN p.status = 'pago'::status_pagamento OR p.pagamento_estornado_id IS NOT NULL THEN COALESCE(p.data_pagamento, p.data_vencimento)
            ELSE COALESCE(p.data_vencimento, p.data_pagamento)
        END AS data,
    'entrada'::text AS tipo,
    'pagamento'::text AS origem,
    p.valor,
    p.status = 'pago'::status_pagamento OR p.pagamento_estornado_id IS NOT NULL AS realizado,
    p.os_id,
    COALESCE(p.forma_pagamento, 'nao_informado'::text) AS categoria
   FROM public.pagamentos p
UNION ALL
 SELECT cp.vencimento AS data, 'saida'::text AS tipo, 'conta_pagar'::text AS origem, cp.valor,
    cp.status = 'paga'::status_conta_pagar AS realizado, cp.os_id, cp.categoria
   FROM public.contas_pagar cp
UNION ALL
 SELECT cm.data, cm.tipo, cm.origem, cm.valor, cm.realizado, cm.os_id, COALESCE(cm.categoria, 'geral'::text) AS categoria
   FROM public.caixa_movimentos cm
  WHERE cm.pagamento_id IS NULL AND cm.conta_pagar_id IS NULL
    AND COALESCE(cm.motivo_extrato, '') NOT IN ('venda_ja_registrada', 'conta_ja_registrada');

-- ---------------------------------------------------------------- 2. contato que já é cliente
-- Uma sugestão só aparece quando aponta para UM cliente: o do orçamento aprovado deste contato ou, sem isso, o único
-- cadastro ativo com o mesmo telefone. Dois cadastros com o mesmo número ficam para a pessoa resolver em Clientes.
CREATE OR REPLACE FUNCTION public._leads_que_ja_sao_clientes()
RETURNS TABLE (lead_id uuid, cliente_id uuid, cliente_nome text, motivo text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH abertos AS (
    SELECT l.id, l.telefone_normalizado AS tel FROM public.leads l
     WHERE l.cliente_id IS NULL AND l.status NOT IN ('ganho', 'perdido')
  ), por_orcamento AS (
    SELECT a.id, min(o.cliente_id::text)::uuid AS cli FROM abertos a
      JOIN public.orcamentos o ON o.lead_id = a.id AND o.cliente_id IS NOT NULL AND o.status::text IN ('aprovado', 'convertido')
     GROUP BY a.id HAVING count(DISTINCT o.cliente_id) = 1
  ), telefones AS (
    SELECT c.id AS cli, t.tel FROM public.clientes c
     CROSS JOIN LATERAL (VALUES (c.telefone_normalizado), (public.normalize_whatsapp_phone(c.whatsapp_principal))) t(tel)
     WHERE c.ativo AND length(t.tel) >= 10
  ), por_telefone AS (
    SELECT a.id, min(t.cli::text)::uuid AS cli FROM abertos a JOIN telefones t ON t.tel = a.tel
     WHERE length(a.tel) >= 10 AND NOT public._wa_telefone_da_equipe(a.tel)
     GROUP BY a.id HAVING count(DISTINCT t.cli) = 1
  )
  SELECT a.id, c.id, c.nome, CASE WHEN po.cli IS NOT NULL THEN 'orcamento_aprovado' ELSE 'mesmo_telefone' END
    FROM abertos a
    LEFT JOIN por_orcamento po ON po.id = a.id
    LEFT JOIN por_telefone pt ON pt.id = a.id
    JOIN public.clientes c ON c.id = COALESCE(po.cli, pt.cli)
$$;
REVOKE ALL ON FUNCTION public._leads_que_ja_sao_clientes() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.leads_que_ja_sao_clientes()
RETURNS TABLE (lead_id uuid, cliente_id uuid, cliente_nome text, motivo text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  PERFORM public.require_permission('leads.read');
  PERFORM public.require_permission('clientes.read');
  RETURN QUERY SELECT * FROM public._leads_que_ja_sao_clientes();
END $$;
REVOKE ALL ON FUNCTION public.leads_que_ja_sao_clientes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.leads_que_ja_sao_clientes() TO authenticated, service_role;

-- Liga o contato ao cliente SUGERIDO (o par é conferido de novo aqui). Com orçamento aprovado o contato vira ganho,
-- pela mesma função que já faz isso nos orçamentos novos; pelo telefone, ele segue aberto no estágio em que está.
CREATE OR REPLACE FUNCTION public.ligar_lead_ao_cliente(p_lead_id uuid, p_cliente_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_uid uuid; v_lead public.leads%ROWTYPE; v_motivo text;
BEGIN
  v_uid := public.require_permission('leads.convert');
  SELECT * INTO v_lead FROM public.leads WHERE id = p_lead_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contato não encontrado.' USING ERRCODE = 'P0002'; END IF;
  IF v_lead.cliente_id = p_cliente_id THEN
    RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', p_cliente_id, 'idempotent', true);
  END IF;
  SELECT s.motivo INTO v_motivo FROM public._leads_que_ja_sao_clientes() s
   WHERE s.lead_id = p_lead_id AND s.cliente_id = p_cliente_id;
  IF v_motivo IS NULL THEN
    RAISE EXCEPTION 'Este contato e este cliente não batem mais. Atualize a tela e confira.';
  END IF;

  IF v_motivo = 'orcamento_aprovado' THEN
    PERFORM public._lead_avancar_pelos_orcamentos(p_lead_id);
  END IF;
  UPDATE public.leads SET cliente_id = p_cliente_id WHERE id = p_lead_id AND cliente_id IS NULL;

  INSERT INTO public.eventos_negocio (entidade, entidade_id, cliente_id, tipo, titulo, dados_anteriores, dados_posteriores, usuario_id)
  VALUES ('lead', p_lead_id, p_cliente_id, 'lead_ligado_ao_cliente', 'Contato ligado ao cliente que já existia',
          jsonb_build_object('status', v_lead.status), jsonb_build_object('cliente_id', p_cliente_id, 'motivo', v_motivo), v_uid);
  RETURN jsonb_build_object('lead_id', p_lead_id, 'cliente_id', p_cliente_id, 'motivo', v_motivo);
END $$;
REVOKE ALL ON FUNCTION public.ligar_lead_ao_cliente(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ligar_lead_ao_cliente(uuid, uuid) TO authenticated, service_role;

-- Ligado pelo telefone, o contato segue aberto e pode ser perdido. A recusa, que olhava o vínculo, passa a olhar o
-- estágio: até aqui todo contato ligado estava em 'ganho' (8 de 8 em 23/12/2026). O resto é o texto vivo.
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
  if v_lead.status = 'ganho' then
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

-- ---------------------------------------------------------------- 3. data real de saída
-- "Já foi entregue" conclui a OS, mas a data de saída só era gravada quando existia uma linha em Entregas. O valor
-- que já existe nunca é trocado, e OS concluída antes desta migração fica como está. BEFORE: só completa a linha que
-- está sendo gravada, sem outro UPDATE (que acordaria os avisos).
CREATE OR REPLACE FUNCTION public.tg_os_concluida_grava_saida()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status::text = 'concluido' AND OLD.status::text <> 'concluido'
     AND NEW.finalidade::text = 'venda' AND NEW.data_entrega_real IS NULL THEN
    NEW.data_entrega_real := now();
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tg_os_concluida_grava_saida() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS zz_os_concluida_grava_saida ON public.ordens_servico;
CREATE TRIGGER zz_os_concluida_grava_saida BEFORE UPDATE OF status ON public.ordens_servico
  FOR EACH ROW EXECUTE FUNCTION public.tg_os_concluida_grava_saida();

-- ---------------------------------------------------------------- 4. nota fiscal guardada na OS
-- O sistema NÃO emite nota: guarda o número e o arquivo da que foi emitida fora. Nada se apaga: nota errada é
-- cancelada com motivo. O arquivo fica no bucket "comprovantes", que só o financeiro lê, na pasta notas-fiscais/.
CREATE TABLE IF NOT EXISTS public.os_notas_fiscais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  os_id uuid NOT NULL REFERENCES public.ordens_servico(id) ON DELETE RESTRICT,
  tipo text NOT NULL CHECK (tipo IN ('nfe', 'nfse', 'nfce')),
  numero text NOT NULL CHECK (btrim(numero) <> ''),
  serie text,
  chave text CHECK (chave IS NULL OR chave ~ '^[0-9]{44}$'),
  emitida_em date NOT NULL,
  valor numeric(12, 2) NOT NULL CHECK (valor > 0),
  arquivo_caminho text CHECK (arquivo_caminho IS NULL OR arquivo_caminho LIKE 'notas-fiscais/%'),
  registrada_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  registrada_em timestamptz NOT NULL DEFAULT now(),
  cancelada_em timestamptz,
  cancelada_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  motivo_cancelamento text
);
CREATE INDEX IF NOT EXISTS os_notas_fiscais_os_idx ON public.os_notas_fiscais (os_id);
CREATE UNIQUE INDEX IF NOT EXISTS os_notas_fiscais_sem_repetir
  ON public.os_notas_fiscais (tipo, COALESCE(serie, ''), numero) WHERE cancelada_em IS NULL;
ALTER TABLE public.os_notas_fiscais ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.os_notas_fiscais FROM anon, authenticated;
GRANT SELECT ON public.os_notas_fiscais TO authenticated;
DROP POLICY IF EXISTS "nota fiscal: quem ve o financeiro le" ON public.os_notas_fiscais;
CREATE POLICY "nota fiscal: quem ve o financeiro le" ON public.os_notas_fiscais FOR SELECT TO authenticated
  USING (public.can_see_financials((SELECT auth.uid())));

CREATE OR REPLACE FUNCTION public.registrar_nota_fiscal_da_os(
  p_os_id uuid, p_tipo text, p_numero text, p_emitida_em date, p_valor numeric,
  p_serie text DEFAULT NULL, p_chave text DEFAULT NULL, p_arquivo text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_uid uuid; v_id uuid; v_finalidade text; v_outra int;
BEGIN
  v_uid := public.require_permission('pagamentos.create');
  IF NOT public.can_see_financials(v_uid) THEN
    RAISE EXCEPTION 'Guardar nota fiscal é do financeiro.' USING ERRCODE = '42501';
  END IF;
  SELECT o.finalidade::text INTO v_finalidade FROM public.ordens_servico o WHERE o.id = p_os_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'OS não encontrada.' USING ERRCODE = 'P0002'; END IF;
  IF v_finalidade <> 'venda' THEN RAISE EXCEPTION 'OS interna não tem nota de venda.'; END IF;
  IF p_emitida_em > public.hoje_br() THEN RAISE EXCEPTION 'A data de emissão não pode ser no futuro.'; END IF;
  INSERT INTO public.os_notas_fiscais (os_id, tipo, numero, serie, chave, emitida_em, valor, arquivo_caminho, registrada_por)
  VALUES (p_os_id, p_tipo, btrim(p_numero), NULLIF(btrim(p_serie), ''), NULLIF(regexp_replace(COALESCE(p_chave, ''), '\D', '', 'g'), ''),
          p_emitida_em, round(p_valor, 2), NULLIF(btrim(p_arquivo), ''), v_uid)
  RETURNING id INTO v_id;
  INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, tipo, titulo, dados_posteriores, usuario_id)
  VALUES ('nota_fiscal', v_id, p_os_id, 'nota_fiscal_guardada', 'Nota fiscal guardada na OS',
          jsonb_build_object('tipo', p_tipo, 'numero', btrim(p_numero)), v_uid);
  RETURN jsonb_build_object('id', v_id);
EXCEPTION
  WHEN unique_violation THEN
    SELECT o.numero INTO v_outra FROM public.os_notas_fiscais n JOIN public.ordens_servico o ON o.id = n.os_id
     WHERE n.tipo = p_tipo AND COALESCE(n.serie, '') = COALESCE(NULLIF(btrim(p_serie), ''), '') AND n.numero = btrim(p_numero)
       AND n.cancelada_em IS NULL LIMIT 1;
    RAISE EXCEPTION 'Esta nota já está guardada na OS nº %.', v_outra USING ERRCODE = '23505';
  WHEN check_violation THEN
    RAISE EXCEPTION 'Confira os dados da nota: número, valor maior que zero e, se informar a chave, os 44 números dela.' USING ERRCODE = '22023';
END $$;
REVOKE ALL ON FUNCTION public.registrar_nota_fiscal_da_os(uuid, text, text, date, numeric, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_nota_fiscal_da_os(uuid, text, text, date, numeric, text, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cancelar_nota_fiscal_da_os(p_nota_id uuid, p_motivo text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_uid uuid; v_os uuid;
BEGIN
  v_uid := public.require_permission('pagamentos.create');
  IF NOT public.can_see_financials(v_uid) THEN
    RAISE EXCEPTION 'Nota fiscal é do financeiro.' USING ERRCODE = '42501';
  END IF;
  IF NULLIF(btrim(p_motivo), '') IS NULL THEN RAISE EXCEPTION 'Diga o motivo.'; END IF;
  UPDATE public.os_notas_fiscais SET cancelada_em = now(), cancelada_por = v_uid, motivo_cancelamento = btrim(p_motivo)
   WHERE id = p_nota_id AND cancelada_em IS NULL RETURNING os_id INTO v_os;
  IF v_os IS NULL THEN RAISE EXCEPTION 'Nota não encontrada ou já cancelada.' USING ERRCODE = 'P0002'; END IF;
  INSERT INTO public.eventos_negocio (entidade, entidade_id, os_id, tipo, titulo, descricao, usuario_id)
  VALUES ('nota_fiscal', p_nota_id, v_os, 'nota_fiscal_cancelada', 'Nota fiscal marcada como cancelada', btrim(p_motivo), v_uid);
  RETURN jsonb_build_object('id', p_nota_id);
END $$;
REVOKE ALL ON FUNCTION public.cancelar_nota_fiscal_da_os(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancelar_nota_fiscal_da_os(uuid, text) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';

-- lead_acompanha_o_orcamento
-- Idempotente. NÃO retroage: nenhum UPDATE de dados fora de corpo de função.

-- 1) Qual lead é deste orçamento. Só responde quando há UM candidato.
CREATE OR REPLACE FUNCTION public._lead_do_orcamento(
  p_conversa uuid, p_cliente uuid, p_contato text, p_criado_em timestamptz)
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_fonte int; v_tels text[]; v_ids uuid[];
BEGIN
  -- ordem de confiança: 1 conversa, 2 telefone do contato avulso, 3 telefones do cliente
  FOR v_fonte IN 1..3 LOOP
    IF v_fonte = 1 THEN
      v_tels := ARRAY(SELECT w.telefone_normalizado FROM public.whatsapp_conversas w WHERE w.id = p_conversa);
    ELSIF v_fonte = 2 THEN
      v_tels := ARRAY[public.normalize_whatsapp_phone(p_contato)];
    ELSE
      v_tels := ARRAY(
        SELECT c.telefone_normalizado FROM public.clientes c WHERE c.id = p_cliente
        UNION SELECT public.normalize_whatsapp_phone(c.whatsapp_principal) FROM public.clientes c WHERE c.id = p_cliente
        UNION SELECT public.normalize_whatsapp_phone(cc.telefone) FROM public.cliente_contatos cc WHERE cc.cliente_id = p_cliente);
    END IF;
    v_tels := ARRAY(SELECT DISTINCT t FROM unnest(v_tels) AS t
                     WHERE length(t) >= 10 AND NOT public._wa_telefone_da_equipe(t));

    v_ids := ARRAY(
      SELECT l.id FROM public.leads l
       WHERE (l.telefone_normalizado = ANY (v_tels)
              OR (v_fonte = 1 AND l.id = (SELECT w.lead_id FROM public.whatsapp_conversas w WHERE w.id = p_conversa)))
         AND l.status IN ('novo', 'em_atendimento', 'orcamento')
         AND (l.cliente_id IS NULL OR l.cliente_id = p_cliente)
         AND l.created_at <= coalesce(p_criado_em, now()) + interval '1 day'
         AND NOT public._wa_telefone_da_equipe(l.telefone_normalizado));

    IF cardinality(v_ids) = 1 THEN RETURN v_ids[1]; END IF;
    IF cardinality(v_ids) > 1 THEN RETURN NULL; END IF;  -- dúvida: não chuta
  END LOOP;
  RETURN NULL;
END $f$;

-- 2) Avança a etapa. Só para a frente; ganho e perdido não são mexidos.
CREATE OR REPLACE FUNCTION public._lead_avancar_pelos_orcamentos(p_lead_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_lead public.leads%ROWTYPE; v_orc record;
BEGIN
  SELECT * INTO v_lead FROM public.leads WHERE id = p_lead_id FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.orcamentos WHERE lead_id = p_lead_id) THEN RETURN v_lead.status; END IF;

  -- comportamento que já existia: com orçamento, deixa de ser temporário
  IF v_lead.temporario THEN
    UPDATE public.leads SET temporario = false WHERE id = p_lead_id;
  END IF;
  IF v_lead.status IN ('ganho', 'perdido') THEN RETURN v_lead.status; END IF;

  SELECT o.id, o.cliente_id, o.aprovado_em INTO v_orc
    FROM public.orcamentos o
   WHERE o.lead_id = p_lead_id AND o.status::text IN ('aprovado', 'convertido') AND o.cliente_id IS NOT NULL
   ORDER BY o.aprovado_em NULLS LAST, o.created_at LIMIT 1;

  IF v_orc.id IS NOT NULL THEN
    UPDATE public.leads
       SET status = 'ganho', etapa = 'ganho',
           cliente_id = coalesce(cliente_id, v_orc.cliente_id),
           convertido_em = coalesce(convertido_em, v_orc.aprovado_em, now())
     WHERE id = p_lead_id;
    -- como na conversão manual, mas só se o telefone da conversa é do próprio cliente
    UPDATE public.whatsapp_conversas w SET cliente_id = v_orc.cliente_id
     WHERE w.cliente_id IS NULL AND (w.lead_id = p_lead_id OR w.id = v_lead.conversa_id)
       AND w.telefone_normalizado IN (
         SELECT c.telefone_normalizado FROM public.clientes c WHERE c.id = v_orc.cliente_id
         UNION SELECT public.normalize_whatsapp_phone(c.whatsapp_principal) FROM public.clientes c WHERE c.id = v_orc.cliente_id
         UNION SELECT public.normalize_whatsapp_phone(cc.telefone) FROM public.cliente_contatos cc WHERE cc.cliente_id = v_orc.cliente_id);
    INSERT INTO public.eventos_negocio (entidade, entidade_id, cliente_id, tipo, titulo, dados_posteriores, usuario_id)
    VALUES ('lead', p_lead_id, v_orc.cliente_id, 'lead_convertido', 'Lead ganho pelo orçamento aprovado',
            jsonb_build_object('orcamento_id', v_orc.id, 'automatico', true, 'status_antes', v_lead.status),
            (SELECT u.id FROM public.usuarios u WHERE u.id = auth.uid()));
    RETURN 'ganho';
  END IF;

  IF v_lead.status IN ('novo', 'em_atendimento') THEN
    UPDATE public.leads SET status = 'orcamento', etapa = 'orcamento' WHERE id = p_lead_id;
    RETURN 'orcamento';
  END IF;
  RETURN v_lead.status;
END $f$;

-- 3) Antes de gravar o orçamento: preenche lead_id vazio e corrige o vínculo quando o cliente é trocado.
CREATE OR REPLACE FUNCTION public.tg_orcamento_acha_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  BEGIN
    IF TG_OP = 'INSERT' THEN
      IF NEW.lead_id IS NULL THEN
        NEW.lead_id := public._lead_do_orcamento(NEW.conversa_id, NEW.cliente_id, NEW.contato_telefone, NEW.created_at);
      END IF;
    ELSIF NEW.lead_id IS NULL THEN
      -- quem está desligando agora (OLD preenchido) não é religado nesta gravação
      IF OLD.lead_id IS NULL AND (
           (NEW.status::text IN ('rascunho', 'enviado')
            AND (NEW.cliente_id IS DISTINCT FROM OLD.cliente_id
                 OR NEW.conversa_id IS DISTINCT FROM OLD.conversa_id
                 OR NEW.contato_telefone IS DISTINCT FROM OLD.contato_telefone))
        OR (NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text IN ('enviado', 'aprovado'))) THEN
        NEW.lead_id := public._lead_do_orcamento(NEW.conversa_id, NEW.cliente_id, NEW.contato_telefone, NEW.created_at);
      END IF;
    ELSIF NEW.lead_id = OLD.lead_id AND OLD.cliente_id IS NOT NULL
          AND NEW.cliente_id IS DISTINCT FROM OLD.cliente_id
          -- status de ANTES: aprovar e trocar o cliente na mesma gravação também recalcula
          AND OLD.status::text IN ('rascunho', 'enviado')
          AND OLD.lead_id = public._lead_do_orcamento(NULL, OLD.cliente_id, NULL, OLD.created_at) THEN
      -- o lead veio do telefone do cliente antigo: procura de novo
      NEW.lead_id := public._lead_do_orcamento(NEW.conversa_id, NEW.cliente_id, NEW.contato_telefone, NEW.created_at);
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'vínculo do lead falhou (orçamento %): % [%]', NEW.id, SQLERRM, SQLSTATE;
  END;
  RETURN NEW;
END $f$;

DROP TRIGGER IF EXISTS tg_orcamentos_acha_lead ON public.orcamentos;
CREATE TRIGGER tg_orcamentos_acha_lead BEFORE INSERT OR UPDATE ON public.orcamentos
  FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_acha_lead();

-- 4) Depois de gravar: avança. Sem lista de colunas, porque o lead_id preenchido
--    pelo gatilho BEFORE não dispara um "UPDATE OF lead_id".
CREATE OR REPLACE FUNCTION public.tg_orcamento_qualifica_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NEW.lead_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF NEW.lead_id IS NOT DISTINCT FROM OLD.lead_id
       AND NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.cliente_id IS NOT DISTINCT FROM OLD.cliente_id THEN
      RETURN NEW;
    END IF;
  END IF;
  BEGIN
    PERFORM public._lead_avancar_pelos_orcamentos(NEW.lead_id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'avanço do lead falhou (orçamento %): % [%]', NEW.id, SQLERRM, SQLSTATE;
  END;
  RETURN NEW;
END $f$;

DROP TRIGGER IF EXISTS tg_orcamentos_qualifica_lead ON public.orcamentos;
CREATE TRIGGER tg_orcamentos_qualifica_lead AFTER INSERT OR UPDATE ON public.orcamentos
  FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_qualifica_lead();

REVOKE ALL ON FUNCTION public._lead_do_orcamento(uuid, uuid, text, timestamptz) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._lead_avancar_pelos_orcamentos(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_orcamento_acha_lead() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_orcamento_qualifica_lead() FROM PUBLIC, anon, authenticated;

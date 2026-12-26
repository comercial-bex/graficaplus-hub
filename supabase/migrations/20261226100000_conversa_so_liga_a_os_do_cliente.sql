-- 26/12/2026. Arquivos de outra conversa caíam na OS.
--
-- `_wa_mensagem_liga_entidade` liga a conversa à OS do aviso que acabou de sair. Um aviso INTERNO sobre uma OS, mandado
-- ao telefone de alguém da equipe, ligava a conversa particular da pessoa à OS do cliente; dali em diante todo arquivo
-- dela entrava nos arquivos daquela OS. E a ligação nunca vencia: arquivo novo de um cliente antigo caía numa OS já
-- concluída, e a OS seguinte dele não tomava o lugar.
--
-- Agora: conversa de telefone da equipe não se liga a OS; a mensagem só herda a OS que ainda está aberta; e a OS nova
-- substitui a encerrada. Aviso do sistema continua com a OS dele, para o Monitor listar.

CREATE OR REPLACE FUNCTION public._wa_os_encerrada(p_os_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (SELECT 1 FROM public.ordens_servico o
                  WHERE o.id = p_os_id AND o.status::text IN ('concluido', 'faturado', 'cancelado'))
$function$;
REVOKE ALL ON FUNCTION public._wa_os_encerrada(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._wa_os_encerrada(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public._wa_mensagem_liga_entidade()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_ent text;
  v_id uuid;
  v_os uuid;
BEGIN
  IF NEW.direcao <> 'saida' OR coalesce(NEW.payload->>'fonte', '') <> 'notificacoes_fila' THEN
    RETURN NULL;
  END IF;
  IF coalesce(NEW.payload->>'id', '') !~ '^[0-9a-fA-F-]{36}$' THEN
    RETURN NULL;
  END IF;
  -- Aviso interno: quem recebeu é da equipe, não o cliente da OS.
  IF EXISTS (SELECT 1 FROM public.whatsapp_conversas c
              WHERE c.id = NEW.conversa_id AND public._wa_telefone_da_equipe(c.telefone_normalizado)) THEN
    RETURN NULL;
  END IF;
  SELECT n.entidade, n.entidade_id INTO v_ent, v_id
  FROM public.notificacoes_fila n WHERE n.id = (NEW.payload->>'id')::uuid;
  IF v_id IS NULL THEN RETURN NULL; END IF;

  IF v_ent = 'orcamento' THEN
    UPDATE public.orcamentos SET conversa_id = NEW.conversa_id WHERE id = v_id AND conversa_id IS NULL;
    SELECT os_id INTO v_os FROM public.orcamentos WHERE id = v_id;
  ELSIF v_ent = 'ordem_servico' THEN
    v_os := v_id;
  END IF;
  IF v_os IS NOT NULL THEN
    UPDATE public.whatsapp_conversas SET os_id = v_os
     WHERE id = NEW.conversa_id
       AND (os_id IS NULL
            OR (os_id <> v_os AND public._wa_os_encerrada(os_id) AND NOT public._wa_os_encerrada(v_os)));
  END IF;
  RETURN NULL;
END;
$function$;
REVOKE ALL ON FUNCTION public._wa_mensagem_liga_entidade() FROM PUBLIC, anon, authenticated;

-- `whatsapp_registrar_mensagem` é longa e só muda num ponto: depois de achar a conversa, a OS encerrada (ou a de uma
-- conversa da equipe) não passa para a mensagem nem para o arquivo. O remendo falha alto se o texto não for o esperado.
DO $remendo$
DECLARE
  v_def text := pg_get_functiondef('public.whatsapp_registrar_mensagem'::regproc);
  v_antes text := E'  RETURNING * INTO v_conversa;\n';
  v_depois text := E'  RETURNING * INTO v_conversa;\n\n'
    || E'  -- (d) 26/12/2026: a mensagem só herda OS aberta, e conversa da equipe não herda OS nenhuma.\n'
    || E'  IF v_conversa.os_id IS NOT NULL AND (public._wa_telefone_da_equipe(v_tel)\n'
    || E'       OR (public._wa_os_encerrada(v_conversa.os_id)\n'
    || E'           AND coalesce(p_payload->>''fonte'', '''') <> ''notificacoes_fila'')) THEN\n'
    || E'    v_conversa.os_id := NULL;\n'
    || E'  END IF;\n';
BEGIN
  IF position('_wa_os_encerrada' IN v_def) > 0 THEN RETURN; END IF;
  IF (length(v_def) - length(replace(v_def, v_antes, ''))) / length(v_antes) <> 1 THEN
    RAISE EXCEPTION 'whatsapp_registrar_mensagem mudou: o ponto do remendo não é único';
  END IF;
  EXECUTE replace(v_def, v_antes, v_depois);
END $remendo$;

-- Conserta o que já caiu errado: desliga conversas da equipe e tira da OS as mensagens e os arquivos vindos delas.
-- Nada é apagado; o arquivo continua na conversa.
WITH equipe AS (
  SELECT c.id FROM public.whatsapp_conversas c WHERE public._wa_telefone_da_equipe(c.telefone_normalizado)
), arq AS (
  UPDATE public.arquivos a SET os_id = NULL
   WHERE a.os_id IS NOT NULL AND a.bucket = 'whatsapp-midias' AND a.conversa_id IN (SELECT id FROM equipe)
), msg AS (
  UPDATE public.whatsapp_mensagens m SET os_id = NULL
   WHERE m.os_id IS NOT NULL AND m.conversa_id IN (SELECT id FROM equipe)
)
UPDATE public.whatsapp_conversas c SET os_id = NULL
 WHERE c.os_id IS NOT NULL AND c.id IN (SELECT id FROM equipe);

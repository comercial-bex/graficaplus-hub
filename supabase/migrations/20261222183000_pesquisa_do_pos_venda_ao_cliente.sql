-- =====================================================================================================
-- PESQUISA DO PÓS-VENDA CHEGA AO CLIENTE (22/12/2026)
--
-- ENSAIADA em banco LOCAL (Postgres 16) com o texto vivo das funções que ela chama:
-- bash docs/ensaio-pesquisa-do-pos-venda/rodar.sh. APLICADA no banco vivo em 22/12/2026, com o sim do
-- dono, direto pela consulta da Lovable (não passou pelo Drizzle: não está em drizzle/migrations).
-- ORDEM OBRIGATÓRIA: aplicar ANTES do Publish. Tela nova sem esta migração diz que o envio não está
-- disponível e não marca nada.
--
-- O QUE ESTAVA FALTANDO (lido no banco vivo em 22/12/2026)
--   O botão "Enviar" do Pós-venda só trocava o status da pesquisa para "enviada": nenhuma mensagem saía e o
--   cliente não tinha onde responder. 18 pesquisas agendadas, 0 respostas. E a equipe não conseguia nem registrar
--   a nota à mão: pos_venda_respostas só tinha a policy do portal do cliente, então o INSERT da equipe era
--   recusado e a leitura voltava vazia.
--
-- O QUE ESTA MIGRAÇÃO FAZ
--   1. pos_venda_pesquisa_links: um token por pesquisa, fora do alcance do navegador (só service_role).
--   2. pos_venda_pesquisas ganha mensagem_id, enviada_por e erro_envio; pos_venda_respostas ganha origem
--      (cliente ou equipe) e passa a aceitar UMA resposta por pesquisa.
--   3. pesquisa_enviar(usuario, pesquisa, origem do site): só service_role. Confere permissão, telefone, número
--      bloqueado e conexão, e põe UMA mensagem na fila de sempre (whatsapp_fila_envio). A pesquisa fica "na_fila".
--   4. Gatilho em whatsapp_mensagens: a pesquisa só vira "enviada" quando a mensagem DELA sai, e "falhou" se não sair.
--   5. pesquisa_publica_ler e pesquisa_publica_responder: a página do cliente, só pela chave de serviço.
--   6. Policies de leitura e registro da equipe em pos_venda_respostas.
--
-- NÃO MANDA NADA: nenhuma pesquisa já agendada é enviada por esta migração. Cada envio é o clique de uma pessoa.
--
-- COMO DESFAZER (comentado): docs/ensaio-pesquisa-do-pos-venda/desfazer.sql (apaga links e colunas; as respostas ficam).
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $g$
BEGIN
  IF EXISTS (SELECT 1 FROM public.pos_venda_respostas GROUP BY pesquisa_id HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'Há pesquisa com mais de uma resposta: resolver antes de aplicar.';
  END IF;
END $g$;

-- 1. O link ------------------------------------------------------------------------------------------
CREATE TABLE public.pos_venda_pesquisa_links (
  pesquisa_id uuid PRIMARY KEY REFERENCES public.pos_venda_pesquisas(id) ON DELETE CASCADE,
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  criado_em timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.pos_venda_pesquisa_links IS
  'O token é a credencial do cliente na página /pesquisa/<token>. Nunca legível pelo navegador.';
ALTER TABLE public.pos_venda_pesquisa_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pos_venda_pesquisa_links FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.pos_venda_pesquisa_links TO service_role;

-- 2. As colunas --------------------------------------------------------------------------------------
ALTER TABLE public.pos_venda_pesquisas
  ADD COLUMN mensagem_id uuid REFERENCES public.whatsapp_mensagens(id) ON DELETE SET NULL,
  ADD COLUMN enviada_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  ADD COLUMN erro_envio text;
CREATE INDEX idx_pos_venda_pesquisas_mensagem_id ON public.pos_venda_pesquisas (mensagem_id);

ALTER TABLE public.pos_venda_respostas
  ADD COLUMN origem text NOT NULL DEFAULT 'equipe' CHECK (origem IN ('cliente', 'equipe'));
DROP INDEX public.idx_pos_venda_respostas_pesquisa_id;
CREATE UNIQUE INDEX pos_venda_respostas_uma_por_pesquisa ON public.pos_venda_respostas (pesquisa_id);

-- 3. O envio -----------------------------------------------------------------------------------------
CREATE FUNCTION public.pesquisa_enviar(p_usuario uuid, p_pesquisa_id uuid, p_origem text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pesq public.pos_venda_pesquisas%ROWTYPE;
  v_numero text;
  v_nome text;
  v_telefone text;
  v_conversa_id uuid;
  v_conversa public.whatsapp_conversas%ROWTYPE;
  v_token uuid;
  v_texto text;
  v_mensagem uuid;
  v_fila uuid;
BEGIN
  PERFORM public._wa_exigir_resposta(p_usuario);
  IF NOT public.has_permission(p_usuario, 'orcamentos.read') THEN
    RAISE EXCEPTION 'Seu perfil não pode enviar a pesquisa do pós-venda.';
  END IF;
  IF coalesce(p_origem, '') !~ '^https?://[^/]+$' THEN
    RAISE EXCEPTION 'Endereço do site inválido: a pesquisa não foi enviada.';
  END IF;

  -- A trava da linha faz o clique duplo esperar: o segundo já encontra "na_fila" e é recusado.
  SELECT * INTO v_pesq FROM public.pos_venda_pesquisas WHERE id = p_pesquisa_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pesquisa não encontrada.'; END IF;
  IF v_pesq.status NOT IN ('agendada', 'falhou') THEN
    RAISE EXCEPTION '%', CASE v_pesq.status
      WHEN 'na_fila' THEN 'Esta pesquisa já está na fila do WhatsApp.'
      WHEN 'respondida' THEN 'Esta pesquisa já foi respondida.'
      ELSE 'Esta pesquisa já foi enviada.' END;
  END IF;

  SELECT o.numero::text INTO v_numero FROM public.ordens_servico o WHERE o.id = v_pesq.os_id;
  IF v_numero IS NULL THEN RAISE EXCEPTION 'A pesquisa não está ligada a uma OS.'; END IF;

  SELECT c.nome, coalesce(nullif(btrim(c.whatsapp_principal), ''), nullif(btrim(c.telefone), ''))
    INTO v_nome, v_telefone FROM public.clientes c WHERE c.id = v_pesq.cliente_id;
  IF v_telefone IS NULL THEN
    RAISE EXCEPTION 'Cliente sem telefone: preencha o celular no cadastro antes de enviar a pesquisa.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.whatsapp_numeros_bloqueados b WHERE b.chave = public._wa_chave_numero(v_telefone)) THEN
    RAISE EXCEPTION 'Este número está bloqueado para mensagens: a pesquisa não foi enviada.';
  END IF;

  v_conversa_id := (public.whatsapp_conversa_do_numero(v_telefone, v_nome, p_usuario)->>'id')::uuid;
  SELECT * INTO v_conversa FROM public.whatsapp_conversas WHERE id = v_conversa_id;
  IF NOT EXISTS (SELECT 1 FROM public.whatsapp_instancias i
                  WHERE i.id = v_conversa.instancia_id AND i.ativa AND i.conectado AND i.status::text = 'conectada') THEN
    RAISE EXCEPTION 'O WhatsApp da gráfica está desconectado. Reconecte no Monitor. Nada foi enviado.';
  END IF;

  INSERT INTO public.pos_venda_pesquisa_links (pesquisa_id) VALUES (v_pesq.id) ON CONFLICT (pesquisa_id) DO NOTHING;
  SELECT token INTO v_token FROM public.pos_venda_pesquisa_links WHERE pesquisa_id = v_pesq.id;

  v_texto := 'Olá! Aqui é da Bex Print. Seu pedido nº ' || v_numero || ' foi concluído e queremos saber como foi para você.'
          || E'\n\nResponda em menos de um minuto: ' || p_origem || '/pesquisa/' || v_token
          || E'\n\nObrigado pela confiança!';

  -- origem 'automacao': texto pronto não conta como atendimento. Com 'humano', a pesquisa tiraria da espera um
  -- cliente que ainda aguarda resposta e passaria a conversa para quem clicou. Quem clicou fica em enviada_por.
  INSERT INTO public.whatsapp_mensagens (conversa_id, instancia_id, direcao, tipo, status, texto, cliente_id, os_id,
                                         enviada_por, origem, payload)
  VALUES (v_conversa.id, v_conversa.instancia_id, 'saida', 'texto', 'pendente', v_texto, v_pesq.cliente_id, v_pesq.os_id,
          p_usuario, 'automacao', jsonb_build_object('origem', 'pos_venda', 'pesquisa_id', v_pesq.id))
  RETURNING id INTO v_mensagem;

  INSERT INTO public.whatsapp_fila_envio (conversa_id, mensagem_id, payload, status, idempotency_key, created_by)
  VALUES (v_conversa.id, v_mensagem, jsonb_build_object('tipo', 'texto', 'texto', v_texto, 'sem_assinatura', true),
          'pendente', 'pos-venda:' || v_mensagem, p_usuario)
  RETURNING id INTO v_fila;

  UPDATE public.whatsapp_conversas SET ultima_mensagem = left(v_texto, 500), ultima_mensagem_at = now()
   WHERE id = v_conversa.id;

  UPDATE public.pos_venda_pesquisas
     SET status = 'na_fila', mensagem_id = v_mensagem, enviada_por = p_usuario, erro_envio = NULL
   WHERE id = v_pesq.id;

  RETURN jsonb_build_object('fila_id', v_fila, 'mensagem_id', v_mensagem, 'conversa_id', v_conversa.id);
END $function$;

-- 4. A situação acompanha a mensagem -----------------------------------------------------------------
CREATE FUNCTION public.tg_pesquisa_segue_a_mensagem()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.pos_venda_pesquisas p
     SET status = CASE NEW.status::text WHEN 'falha' THEN 'falhou' WHEN 'pendente' THEN 'na_fila' ELSE 'enviada' END,
         enviada_em = CASE WHEN NEW.status::text IN ('enviada', 'entregue', 'lida')
                           THEN coalesce(NEW.enviado_em, now()) ELSE p.enviada_em END,
         erro_envio = CASE WHEN NEW.status::text = 'falha' THEN NEW.erro END
   WHERE p.mensagem_id = NEW.id AND p.status IN ('na_fila', 'falhou');
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- O WhatsApp não pode parar por causa da pesquisa.
  RAISE WARNING 'pesquisa do pós-venda não acompanhou a mensagem %: %', NEW.id, SQLERRM;
  RETURN NULL;
END $function$;

CREATE TRIGGER tg_pesquisa_segue_a_mensagem AFTER UPDATE OF status ON public.whatsapp_mensagens
  FOR EACH ROW WHEN (NEW.direcao = 'saida' AND NEW.status IS DISTINCT FROM OLD.status AND NEW.payload->>'origem' = 'pos_venda')
  EXECUTE FUNCTION public.tg_pesquisa_segue_a_mensagem();

-- 5. A resposta --------------------------------------------------------------------------------------
CREATE FUNCTION public.tg_resposta_fecha_a_pesquisa()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.pos_venda_pesquisas SET status = 'respondida' WHERE id = NEW.pesquisa_id;
  RETURN NULL;
END $function$;

CREATE TRIGGER tg_resposta_fecha_a_pesquisa AFTER INSERT ON public.pos_venda_respostas
  FOR EACH ROW EXECUTE FUNCTION public.tg_resposta_fecha_a_pesquisa();

CREATE FUNCTION public.pesquisa_publica_ler(p_token uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT coalesce(
    (SELECT jsonb_build_object(
              'codigo', CASE WHEN EXISTS (SELECT 1 FROM public.pos_venda_respostas r WHERE r.pesquisa_id = p.id)
                             THEN 'ja_respondida' ELSE 'aberta' END,
              'numero', o.numero, 'titulo', o.titulo)
       FROM public.pos_venda_pesquisa_links l
       JOIN public.pos_venda_pesquisas p ON p.id = l.pesquisa_id
       LEFT JOIN public.ordens_servico o ON o.id = p.os_id
      WHERE l.token = p_token),
    jsonb_build_object('codigo', 'nao_encontrada'))
$function$;

CREATE FUNCTION public.pesquisa_publica_responder(p_token uuid, p_nota integer, p_comentario text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pesq public.pos_venda_pesquisas%ROWTYPE;
  v_id uuid;
BEGIN
  IF p_nota IS NULL OR p_nota NOT BETWEEN 0 AND 10 THEN
    RETURN jsonb_build_object('ok', false, 'codigo', 'nota_invalida');
  END IF;
  SELECT p.* INTO v_pesq FROM public.pos_venda_pesquisas p
    JOIN public.pos_venda_pesquisa_links l ON l.pesquisa_id = p.id
   WHERE l.token = p_token;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'codigo', 'nao_encontrada'); END IF;

  INSERT INTO public.pos_venda_respostas (pesquisa_id, cliente_id, nota, comentario, origem)
  VALUES (v_pesq.id, v_pesq.cliente_id, p_nota, nullif(left(btrim(coalesce(p_comentario, '')), 2000), ''), 'cliente')
  ON CONFLICT (pesquisa_id) DO NOTHING
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'codigo', 'ja_respondida'); END IF;
  RETURN jsonb_build_object('ok', true, 'codigo', 'ok');
END $function$;

-- 6. A equipe lê as respostas e registra a nota que ouviu ----------------------------------------------
CREATE POLICY "pos_venda_respostas: equipe le" ON public.pos_venda_respostas FOR SELECT TO authenticated
  USING (public.has_permission((SELECT auth.uid()), 'orcamentos.read'));
CREATE POLICY "pos_venda_respostas: equipe registra" ON public.pos_venda_respostas FOR INSERT TO authenticated
  WITH CHECK (origem = 'equipe' AND pesquisa_id IS NOT NULL
              AND public.has_permission((SELECT auth.uid()), 'orcamentos.read'));

-- Ninguém no navegador chama as funções ---------------------------------------------------------------
REVOKE ALL ON FUNCTION public.pesquisa_enviar(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pesquisa_publica_ler(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.pesquisa_publica_responder(uuid, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_pesquisa_segue_a_mensagem() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_resposta_fecha_a_pesquisa() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pesquisa_enviar(uuid, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.pesquisa_publica_ler(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.pesquisa_publica_responder(uuid, integer, text) TO service_role;

COMMIT;

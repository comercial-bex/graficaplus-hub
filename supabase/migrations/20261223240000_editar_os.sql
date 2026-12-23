-- Editar a OS (23/12/2026)
--
-- Título, briefing, prazo, prioridade e responsável só entravam ao criar a OS: nenhuma tela alterava depois, e a trava
-- "Sem responsável definido" mandava "Definir na OS", onde não havia o campo. `editar_os` é a porta única: grava só
-- estes cinco campos, confere quem chama e deixa o antes e o depois no histórico, na mesma transação.
--
--   * Quem edita: `os.update` E `kanban.move` (hoje admin, gestor e vendedor). É a mesma chave da política de UPDATE da
--     tabela; o operador e o designer têm `os.update`, mas o prazo é combinado com o cliente.
--   * Quem troca o responsável: além disso, `os.assign` (admin e gestor).
--   * OS encerrada (concluída, faturada ou cancelada) não se edita.
--   * Não mexe em status: nenhuma mensagem sai para o cliente.
--
-- APLICADA em 23/12/2026 direto no banco vivo (ferramenta de consulta da Lovable), então não está em drizzle/migrations.
-- Desfazer: DROP FUNCTION public.editar_os(uuid, text, text, date, integer, uuid);
CREATE OR REPLACE FUNCTION public.editar_os(
  p_os_id uuid,
  p_titulo text,
  p_briefing text,
  p_prazo_entrega date,
  p_prioridade integer,
  p_responsavel_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid;
  v_os public.ordens_servico%ROWTYPE;
  v_titulo text := NULLIF(btrim(p_titulo), '');
  v_briefing text := NULLIF(btrim(p_briefing), '');
  v_antes jsonb;
  v_depois jsonb;
BEGIN
  v_uid := public.require_permission('os.update');
  PERFORM public.require_permission('kanban.move');

  IF v_titulo IS NULL THEN RAISE EXCEPTION 'Escreva o título da OS.'; END IF;
  IF p_prazo_entrega IS NULL THEN RAISE EXCEPTION 'Informe o prazo de entrega.'; END IF;
  IF p_prioridade IS NULL OR p_prioridade NOT BETWEEN 1 AND 5 THEN
    RAISE EXCEPTION 'Escolha a prioridade.';
  END IF;

  SELECT * INTO v_os FROM public.ordens_servico WHERE id = p_os_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OS não encontrada.' USING ERRCODE = 'P0002'; END IF;
  IF public.os_esta_encerrada(v_os.status) THEN
    RAISE EXCEPTION 'A OS nº % já está encerrada e não pode ser editada.', v_os.numero;
  END IF;

  IF p_responsavel_id IS DISTINCT FROM v_os.responsavel_id THEN
    PERFORM public.require_permission('os.assign');
    IF p_responsavel_id IS NULL THEN RAISE EXCEPTION 'A OS precisa de um responsável.'; END IF;
    IF NOT public.is_staff(p_responsavel_id) THEN
      RAISE EXCEPTION 'Escolha uma pessoa ativa da equipe.';
    END IF;
  END IF;

  v_antes := jsonb_build_object('titulo', v_os.titulo, 'briefing', v_os.briefing, 'prazo_entrega', v_os.prazo_entrega,
                                'prioridade', v_os.prioridade, 'responsavel_id', v_os.responsavel_id);
  v_depois := jsonb_build_object('titulo', v_titulo, 'briefing', v_briefing, 'prazo_entrega', p_prazo_entrega,
                                 'prioridade', p_prioridade, 'responsavel_id', p_responsavel_id);
  IF v_antes = v_depois THEN
    RETURN jsonb_build_object('os_id', p_os_id, 'mudou', false);
  END IF;

  UPDATE public.ordens_servico
     SET titulo = v_titulo, briefing = v_briefing, prazo_entrega = p_prazo_entrega,
         prioridade = p_prioridade, responsavel_id = p_responsavel_id
   WHERE id = p_os_id;

  INSERT INTO public.logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes)
  VALUES (v_uid, 'ordens_servico', p_os_id, 'os_editada', jsonb_build_object('antes', v_antes, 'depois', v_depois));

  RETURN jsonb_build_object('os_id', p_os_id, 'mudou', true);
END $function$;

REVOKE ALL ON FUNCTION public.editar_os(uuid, text, text, date, integer, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.editar_os(uuid, text, text, date, integer, uuid) TO authenticated;

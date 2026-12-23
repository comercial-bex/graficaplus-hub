-- Qualidade só aprova peça conferida (23/12/2026)
--
-- Das 36 inspeções registradas, todas aprovaram e 13 não tinham nenhum item da lista marcado. O dono aprovou a trava
-- no diagnóstico: "Aprovado" pede ao menos um item conferido; liberar por exceção é "Aprovado com ressalva", com o
-- motivo escrito. As inspeções antigas ficam como estão. Não manda mensagem nem muda status.
-- Desfazer: recriar registrar_inspecao sem os dois IF novos.
DO $q$
DECLARE
  v_def text := pg_get_functiondef('public.registrar_inspecao(uuid, text, jsonb, jsonb, text, uuid, uuid)'::regprocedure);
  v_de text := E'  if not exists (select 1 from public.ordens_servico o where o.id = p_os_id) then';
  v_novo text := $n$  if p_resultado = 'aprovado' and jsonb_typeof(p_respostas) = 'array' and jsonb_array_length(p_respostas) > 0
     and not exists (select 1 from jsonb_array_elements(p_respostas) r where r->>'ok' = 'true') then
    raise exception 'Marque o que você conferiu na peça. Para liberar sem conferir, use Aprovado com ressalva e escreva o motivo.'; end if;
  if p_resultado = 'aprovado_com_ressalva' and coalesce(length(btrim(p_observacao)),0) < 3 then
    raise exception 'Escreva na observação qual é a ressalva.'; end if;
$n$;
BEGIN
  IF position('Marque o que você conferiu' IN v_def) > 0 THEN RETURN; END IF; -- já aplicada
  IF (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de) <> 1 THEN
    RAISE EXCEPTION 'registrar_inspecao: o trecho não está como esperado';
  END IF;
  EXECUTE replace(v_def, v_de, v_novo || v_de);
END
$q$;

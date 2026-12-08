CREATE OR REPLACE FUNCTION public.ocultar_senhas_provisorias_vencidas()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_parceiro uuid;
  v_total integer := 0;
  k integer;
BEGIN
  FOR v_parceiro IN
    SELECT c.entidade_id FROM (
      SELECT n.entidade_id
        FROM public.notificacoes_fila n
       WHERE n.entidade = 'parceiro'
         AND n.variaveis ? 'senha'
         AND n.created_at < now() - interval '24 hours'
         AND n.status::text IN ('enviado', 'cancelado', 'falha')
      UNION
      SELECT f.entidade_id
        FROM public.whatsapp_mensagens m
        JOIN public.notificacoes_fila f ON f.id::text = m.payload->>'id'
       WHERE m.payload->>'fonte' = 'notificacoes_fila'
         AND m.texto ~ 'Senha provisória: [A-Z0-9]{8}'
         AND m.created_at < now() - interval '24 hours'
         AND f.entidade = 'parceiro'
    ) c
    WHERE NOT EXISTS (
      SELECT 1 FROM public.notificacoes_fila p
       WHERE p.entidade = 'parceiro' AND p.entidade_id = c.entidade_id AND p.variaveis ? 'senha'
         AND p.status::text NOT IN ('enviado', 'cancelado', 'falha')
    )
  LOOP
    v_total := v_total + public.ocultar_senha_provisoria_do_parceiro(v_parceiro);
  END LOOP;
  UPDATE public.whatsapp_webhook_eventos
     SET payload = regexp_replace(payload::text, 'Senha provisória: [A-Z0-9]{8}', 'Senha provisória: ********', 'g')::jsonb
   WHERE created_at < now() - interval '24 hours' AND payload::text ~ 'Senha provisória: [A-Z0-9]{8}';
  GET DIAGNOSTICS k = ROW_COUNT;
  RETURN v_total + k;
END;
$f$;

REVOKE ALL ON FUNCTION public.ocultar_senhas_provisorias_vencidas() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ocultar_senhas_provisorias_vencidas() TO service_role;

SELECT cron.schedule('senha-provisoria-some', '25 * * * *', $c$SELECT public.ocultar_senhas_provisorias_vencidas();$c$);
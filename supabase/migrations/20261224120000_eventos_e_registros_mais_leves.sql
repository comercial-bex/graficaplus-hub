-- Três ajustes de desempenho achados na revisão da infraestrutura de 24/12/2026. Pode rodar de novo.
-- Nada aqui envia mensagem nem muda dado de cliente, orçamento, OS ou produto.
-- 1. O alerta "eventos com falha" (toda tela, a cada 2 min) lia a tabela inteira de eventos do WhatsApp.
-- 2. A rotina que esconde senha provisória relia, de hora em hora, todos os eventos desde outubro.
-- 3. O registro das tarefas agendadas nunca era limpo: 72 mil linhas, 41 MB de um banco de 130 MB.

-- Se uma cópia de segurança estiver segurando a tabela, desiste em vez de fazer a equipe esperar na fila.
SET lock_timeout = '3s';

CREATE INDEX IF NOT EXISTS whatsapp_webhook_eventos_created_at_idx
  ON public.whatsapp_webhook_eventos (created_at);

-- A janela de 30 dias basta: a rotina roda de hora em hora e, em 24/12/2026, não restava senha em evento antigo.
DO $troca$
DECLARE
  v text;
  c_de constant text := 'WHERE created_at < now() - interval ''24 hours'' AND payload::text ~';
BEGIN
  SELECT pg_get_functiondef('public.ocultar_senhas_provisorias_vencidas()'::regprocedure) INTO v;
  IF position('interval ''30 days''' IN v) > 0 THEN RETURN; END IF;
  IF position(c_de IN v) = 0 THEN
    RAISE EXCEPTION 'ocultar_senhas_provisorias_vencidas mudou: reler a definição viva antes de trocar.';
  END IF;
  EXECUTE replace(v, c_de,
    'WHERE created_at > now() - interval ''30 days'' AND created_at < now() - interval ''24 hours'' AND payload::text ~');
END $troca$;

-- Todo dia às 00:40 de Belém. Guarda 30 dias, o bastante para investigar uma falha. O nome já existente é atualizado.
SELECT cron.schedule('limpar-registro-das-tarefas', '40 3 * * *',
  $$DELETE FROM cron.job_run_details WHERE start_time < now() - interval '30 days'$$);

RESET lock_timeout;

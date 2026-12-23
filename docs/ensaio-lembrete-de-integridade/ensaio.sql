-- Cada passo para no primeiro número que não bater.
CREATE FUNCTION pg_temp.rodar(p_esperado integer, p_passo text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE v_antes integer; v_depois integer;
BEGIN
  SELECT count(*) INTO v_antes FROM public.notificacoes_fila;
  PERFORM public.alerta_integridade_orcamentos(true);
  SELECT count(*) INTO v_depois FROM public.notificacoes_fila;
  IF v_depois - v_antes <> p_esperado THEN
    RAISE EXCEPTION '%: esperava % aviso(s), saíram %', p_passo, p_esperado, v_depois - v_antes;
  END IF;
  UPDATE public.notificacoes_fila SET status = 'enviado' WHERE status = 'pendente';
  RAISE NOTICE 'ok: % (% aviso(s))', p_passo, p_esperado;
END $$;
-- Um dia se passou: em vez de mexer no relógio, os avisos ficam um dia mais velhos (e a chave de hoje fica livre).
CREATE FUNCTION pg_temp.passar_dias(n integer) RETURNS void LANGUAGE sql AS $$
  UPDATE public.alertas_integridade SET avisado_em = avisado_em - make_interval(days => n);
  UPDATE public.notificacoes_fila SET idempotency_key = idempotency_key || ':antigo' || gen_random_uuid(); $$;

INSERT INTO public.achados SELECT 'valor_enviado_mudou', 'v:' || i, gen_random_uuid(), NULL, i, 'Cliente ' || i, true,
  'O valor mudou.', jsonb_build_object('i', i) FROM generate_series(1, 10) i;
INSERT INTO public.achados VALUES ('item_aprovado_sem_custo', 's:11', gen_random_uuid(), NULL, 11, 'Cliente 11', false, 'Sem custo.', '{"i":11}');

SELECT pg_temp.rodar(11, 'primeira vez: cada pendência com o seu aviso');
SELECT pg_temp.rodar(0, 'uma hora depois: silêncio');
SELECT pg_temp.passar_dias(1);
SELECT pg_temp.rodar(1, 'dia seguinte: as 10 urgentes num aviso só');
DO $$ DECLARE t text; BEGIN
  SELECT variaveis->>'texto' INTO t FROM public.notificacoes_fila WHERE idempotency_key LIKE 'grupo_equipe:integridade:resumo:%' AND idempotency_key NOT LIKE '%antigo%';
  IF t NOT LIKE '%Resumo de 10 pendências%' OR t LIKE '%Cliente 11%' THEN RAISE EXCEPTION 'resumo errado: %', t; END IF;
END $$;
SELECT pg_temp.rodar(0, 'mesmo dia, outra hora: o resumo não repete');
UPDATE public.achados SET estado = '{"i":"mudou"}' WHERE numero = 3;
SELECT pg_temp.rodar(1, 'valor mudou de novo: aviso próprio na hora');
INSERT INTO public.achados VALUES ('margem_negativa', 'm:12', gen_random_uuid(), NULL, 12, 'Cliente 12', true, 'Margem negativa.', '{}');
SELECT pg_temp.rodar(1, 'pendência nova: aviso próprio na hora');
SELECT pg_temp.passar_dias(1);
-- Avisos de horas diferentes do dia anterior caem na mesma rodada.
UPDATE public.alertas_integridade SET avisado_em = ((public.hoje_br() - 1) + time '23:30') AT TIME ZONE 'America/Belem' WHERE urgente AND chave = 'm:12';
SELECT pg_temp.rodar(1, 'dia seguinte: um aviso só, mesmo com horas diferentes');
SELECT pg_temp.passar_dias(5);
SELECT pg_temp.rodar(1, 'sétimo dia: urgentes e a não urgente no mesmo resumo');
-- WhatsApp recusou o resumo: volta como resumo, não como um aviso para cada linha.
UPDATE public.notificacoes_fila SET status = 'falhou' WHERE id IN (SELECT fila_id FROM public.alertas_integridade WHERE chave = 'v:1');
SELECT pg_temp.rodar(1, 'resumo que falhou volta como resumo');
-- WhatsApp recusou um aviso próprio: volta como aviso próprio.
UPDATE public.achados SET estado = '{"i":"mudou outra vez"}' WHERE numero = 3;
SELECT pg_temp.rodar(1, 'mudou outra vez');
UPDATE public.notificacoes_fila SET status = 'falhou' WHERE id IN (SELECT fila_id FROM public.alertas_integridade WHERE chave = 'v:3');
SELECT pg_temp.rodar(1, 'aviso próprio que falhou volta');
DELETE FROM public.achados;
SELECT pg_temp.rodar(0, 'tudo resolvido: silêncio');
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.alertas_integridade WHERE resolvido_em IS NULL) THEN RAISE EXCEPTION 'sobrou pendência aberta'; END IF;
  IF EXISTS (SELECT 1 FROM public.notificacoes_fila WHERE destinatario <> '1200000000-group') THEN RAISE EXCEPTION 'saiu do grupo'; END IF;
  RAISE NOTICE 'ENSAIO OK';
END $$;

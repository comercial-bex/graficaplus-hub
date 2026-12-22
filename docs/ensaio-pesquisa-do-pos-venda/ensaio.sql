-- Cenários da 20261222183000. Para no primeiro que não bater.
\set ON_ERROR_STOP on
CREATE FUNCTION t_ok(p_nome text, p_ok boolean) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF p_ok IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', p_nome; END IF; RAISE NOTICE 'OK %', p_nome; END $$;
CREATE FUNCTION t_recusa(p_nome text, p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN
    PERFORM t_ok(p_nome || ' (' || SQLERRM || ')', SQLERRM LIKE '%' || p_trecho || '%'); RETURN; END;
  RAISE EXCEPTION 'FALHOU, não recusou: %', p_nome;
END $$;
CREATE FUNCTION t_enviar(u text, n int) RETURNS jsonb LANGUAGE sql AS
$$ SELECT pesquisa_enviar(('00000000-0000-0000-0000-0000000000' || u)::uuid, ('00000000-0000-0000-0000-0000000000f' || n)::uuid, 'https://exemplo.test') $$;
CREATE FUNCTION t_p(n int) RETURNS pos_venda_pesquisas LANGUAGE sql AS
$$ SELECT * FROM pos_venda_pesquisas WHERE id = ('00000000-0000-0000-0000-0000000000f' || n)::uuid $$;
CREATE FUNCTION t_token(n int) RETURNS uuid LANGUAGE sql AS
$$ SELECT token FROM pos_venda_pesquisa_links WHERE pesquisa_id = ('00000000-0000-0000-0000-0000000000f' || n)::uuid $$;

SELECT t_ok('a migração não manda nada', (SELECT count(*) FROM whatsapp_fila_envio) = 0
  AND (SELECT count(*) FROM pos_venda_pesquisas WHERE status = 'agendada') = 4);

SELECT t_recusa('operador não envia', $$SELECT t_enviar('a2', 1)$$, 'whatsapp › reply');
SELECT t_recusa('financeiro sem WhatsApp não envia', $$SELECT t_enviar('a3', 1)$$, 'whatsapp › reply');
SELECT t_recusa('sem telefone', $$SELECT t_enviar('a1', 2)$$, 'sem telefone');
SELECT t_recusa('número bloqueado', $$SELECT t_enviar('a1', 3)$$, 'bloqueado');
UPDATE whatsapp_instancias SET conectado = false;
SELECT t_recusa('WhatsApp desconectado', $$SELECT t_enviar('a1', 1)$$, 'desconectado');
UPDATE whatsapp_instancias SET conectado = true;
SELECT t_ok('recusa não deixa rastro', (SELECT count(*) FROM whatsapp_mensagens) + (SELECT count(*) FROM whatsapp_conversas)
  + (SELECT count(*) FROM pos_venda_pesquisa_links) = 0);

SELECT t_enviar('a1', 1);
SELECT t_ok('fica na fila, não enviada', (t_p(1)).status = 'na_fila' AND (t_p(1)).enviada_em IS NULL AND (t_p(1)).enviada_por IS NOT NULL);
SELECT t_ok('uma linha na fila, com o link e sem assinatura', count(*) = 1 AND bool_and(payload->>'texto' LIKE '%nº 901 %https://exemplo.test/pesquisa/' || t_token(1) || '%'
  AND (payload->>'sem_assinatura')::boolean AND status = 'pendente' AND created_by IS NOT NULL)) FROM whatsapp_fila_envio;
SELECT t_ok('texto sem travessão nem seta', bool_and(texto !~ '[—–→]')) FROM whatsapp_mensagens;
SELECT t_recusa('clique duplo', $$SELECT t_enviar('a1', 1)$$, 'já está na fila');

UPDATE whatsapp_mensagens SET status = 'falha', erro = 'recusado no teste' WHERE id = (t_p(1)).mensagem_id;
SELECT t_ok('mensagem que falha vira falhou com motivo', (t_p(1)).status = 'falhou' AND (t_p(1)).erro_envio = 'recusado no teste');
UPDATE whatsapp_mensagens SET status = 'pendente', erro = NULL WHERE id = (t_p(1)).mensagem_id;
SELECT t_ok('"Tentar de novo" na conversa volta para a fila', (t_p(1)).status = 'na_fila' AND (t_p(1)).erro_envio IS NULL);
UPDATE whatsapp_mensagens SET status = 'falha', erro = 'x' WHERE id = (t_p(1)).mensagem_id;
CREATE TEMP TABLE antes AS SELECT t_token(1) AS token;
SELECT t_enviar('a1', 1);
SELECT t_ok('enviar de novo usa o mesmo link', (SELECT token FROM antes) = t_token(1) AND (SELECT count(*) FROM whatsapp_conversas) = 1);
UPDATE whatsapp_mensagens SET status = 'enviada', enviado_em = now() WHERE id = (t_p(1)).mensagem_id;
SELECT t_ok('só vira enviada quando a mensagem sai', (t_p(1)).status = 'enviada' AND (t_p(1)).enviada_em IS NOT NULL);
SELECT t_recusa('enviada não vai de novo', $$SELECT t_enviar('a1', 1)$$, 'já foi enviada');

SELECT t_ok('a página abre', pesquisa_publica_ler(t_token(1)) = '{"codigo":"aberta","numero":901,"titulo":"Placa de teste 1"}'::jsonb);
SELECT t_ok('token inventado', pesquisa_publica_ler(gen_random_uuid())->>'codigo' = 'nao_encontrada'
  AND pesquisa_publica_responder(gen_random_uuid(), 9, NULL)->>'codigo' = 'nao_encontrada');
SELECT t_ok('nota fora da escala', pesquisa_publica_responder(t_token(1), 11, NULL)->>'codigo' = 'nota_invalida'
  AND pesquisa_publica_responder(t_token(1), NULL, NULL)->>'codigo' = 'nota_invalida');
SELECT t_ok('responde', (pesquisa_publica_responder(t_token(1), 9, '  Gostei  ')->>'ok')::boolean);
SELECT t_ok('gravou a resposta do cliente', count(*) = 1 AND bool_and(nota = 9 AND comentario = 'Gostei' AND origem = 'cliente'
  AND nps_classificacao = 'promotor' AND cliente_id = '00000000-0000-0000-0000-0000000000c1')) FROM pos_venda_respostas;
SELECT t_ok('segunda resposta não conta', pesquisa_publica_responder(t_token(1), 0, NULL)->>'codigo' = 'ja_respondida');
UPDATE whatsapp_mensagens SET status = 'lida' WHERE id = (t_p(1)).mensagem_id;
SELECT t_ok('respondida não volta atrás quando a mensagem é lida', (t_p(1)).status = 'respondida');

-- Equipe pela sessão (RLS)
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
SELECT t_ok('vendedora lê as respostas', count(*) = 1) FROM pos_venda_respostas;
INSERT INTO pos_venda_respostas (pesquisa_id, cliente_id, nota) VALUES ('00000000-0000-0000-0000-0000000000f4', '00000000-0000-0000-0000-0000000000c4', 6);
SELECT t_recusa('equipe não se passa por cliente', $$INSERT INTO pos_venda_respostas (pesquisa_id, nota, origem) VALUES ('00000000-0000-0000-0000-0000000000f2', 10, 'cliente')$$, 'row-level security');
SELECT t_recusa('navegador não lê o token', $$SELECT * FROM pos_venda_pesquisa_links$$, 'permission denied');
SELECT t_recusa('navegador não chama o envio', $$SELECT pesquisa_enviar(auth.uid(), gen_random_uuid(), 'https://x.test')$$, 'permission denied');
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
SELECT t_ok('operador não lê as respostas', count(*) = 0) FROM pos_venda_respostas;
RESET ROLE;
SET ROLE anon;
SELECT t_recusa('anônimo não lê a pesquisa pelo banco', $$SELECT pesquisa_publica_ler(gen_random_uuid())$$, 'permission denied');
SELECT t_recusa('anônimo não responde pelo banco', $$SELECT pesquisa_publica_responder(gen_random_uuid(), 1, NULL)$$, 'permission denied');
RESET ROLE;
SELECT t_ok('nota da equipe fecha a pesquisa', (t_p(4)).status = 'respondida');

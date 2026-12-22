-- Desfaz a 20261222183000. As respostas ficam; links enviados param de abrir. Só rode a pedido do dono.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP TRIGGER tg_pesquisa_segue_a_mensagem ON public.whatsapp_mensagens;
DROP TRIGGER tg_resposta_fecha_a_pesquisa ON public.pos_venda_respostas;
DROP FUNCTION public.tg_pesquisa_segue_a_mensagem();
DROP FUNCTION public.tg_resposta_fecha_a_pesquisa();
DROP FUNCTION public.pesquisa_enviar(uuid, uuid, text);
DROP FUNCTION public.pesquisa_publica_ler(uuid);
DROP FUNCTION public.pesquisa_publica_responder(uuid, integer, text);
DROP POLICY "pos_venda_respostas: equipe le" ON public.pos_venda_respostas;
DROP POLICY "pos_venda_respostas: equipe registra" ON public.pos_venda_respostas;
DROP INDEX public.pos_venda_respostas_uma_por_pesquisa;
CREATE INDEX idx_pos_venda_respostas_pesquisa_id ON public.pos_venda_respostas USING btree (pesquisa_id);
ALTER TABLE public.pos_venda_respostas DROP COLUMN origem;
-- A tela antiga só conhece agendada, enviada e respondida.
UPDATE public.pos_venda_pesquisas SET status = 'agendada' WHERE status IN ('na_fila', 'falhou');
ALTER TABLE public.pos_venda_pesquisas DROP COLUMN mensagem_id, DROP COLUMN enviada_por, DROP COLUMN erro_envio;
DROP TABLE public.pos_venda_pesquisa_links;
COMMIT;

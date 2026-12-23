-- A mediana de todas as respostas, não a mediana das medianas (23/12/2026)
--
-- O cartão do Relatórios juntava as medianas de cada conversa, e só das 100 que a RPC devolve: uma conversa com
-- uma resposta pesava igual a outra com cem. A view passa a trazer, em toda linha, a mediana geral das vezes do
-- cliente. As seis colunas de antes ficam iguais e na mesma ordem. Só leitura: não grava nem manda mensagem.
-- Desfazer: DROP VIEW e recriar a de 20261223210000.
CREATE OR REPLACE VIEW public.rel_whatsapp_tempo_medio_resposta
WITH (security_invoker = true) AS
WITH seguidas AS (
  SELECT m.conversa_id, m.direcao, m.created_at,
         lag(m.direcao) OVER (PARTITION BY m.conversa_id ORDER BY m.created_at) AS anterior
    FROM public.whatsapp_mensagens m
), respostas AS (
  SELECT e.conversa_id, e.created_at AS recebida_em,
         (SELECT min(s.created_at) FROM public.whatsapp_mensagens s
           WHERE s.conversa_id = e.conversa_id
             AND s.direcao = 'saida'::public.whatsapp_mensagem_direcao
             AND s.created_at > e.created_at) AS respondida_em
    FROM seguidas e
   WHERE e.direcao = 'entrada'::public.whatsapp_mensagem_direcao
     AND e.anterior IS DISTINCT FROM 'entrada'::public.whatsapp_mensagem_direcao
)
SELECT cw.id AS conversa_id,
       cw.nome_contato AS contato_nome,
       u.nome AS atendente,
       count(*) FILTER (WHERE r.respondida_em IS NOT NULL) AS respostas,
       round((avg(EXTRACT(epoch FROM r.respondida_em - r.recebida_em))
              FILTER (WHERE r.respondida_em IS NOT NULL)) / 60::numeric, 2) AS minutos_media_resposta,
       round(((percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(epoch FROM r.respondida_em - r.recebida_em)::float8)
              FILTER (WHERE r.respondida_em IS NOT NULL)) / 60)::numeric, 2) AS minutos_mediana_resposta,
       (SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(epoch FROM t.respondida_em - t.recebida_em)::float8) / 60)::numeric, 2)
          FROM respostas t WHERE t.respondida_em IS NOT NULL) AS minutos_mediana_geral
  FROM public.whatsapp_conversas cw
  LEFT JOIN public.usuarios u ON u.id = cw.responsavel_id
  JOIN respostas r ON r.conversa_id = cw.id
 GROUP BY cw.id, cw.nome_contato, u.nome;

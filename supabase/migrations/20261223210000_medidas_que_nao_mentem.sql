-- Medidas que não mentem (23/12/2026)
--
-- Quatro números da tela diziam o que não era, e um segredo estava num log que a equipe lê:
--   1. Relatórios, "Resposta média 22 h": a view media CADA mensagem do cliente até a próxima saída. Cinco
--      mensagens seguidas contavam cinco esperas, e uma noite puxava a média. Agora conta a vez do cliente (a
--      primeira mensagem de cada sequência) e traz a mediana.
--   2. Monitor do WhatsApp, "Recibos sem mensagem": o grupo da equipe entrava como se fosse cliente.
--   3. Painel, parcela vencida: dizia "o cliente já levou a peça" de OS que ainda nem entrou em produção.
--   4. Painel, material para repor: deixava de fora justamente o material com mínimo definido e estoque zero.
--   5. whatsapp_logs: o token do Z-API vinha dentro do endereço em mensagens de erro antigas.
--
-- Não manda mensagem, não muda status nem valor. Pode rodar de novo sem efeito.
-- Desfazer: recriar a view de 20260911130000; whatsapp_medidas_de_entrada e pendencias_do_sistema pelas
-- trocas inversas abaixo. O token apagado do log não volta, e não deve voltar.

-- 1. A view: as cinco colunas de antes, na mesma ordem, e a mediana no fim ------------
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
              FILTER (WHERE r.respondida_em IS NOT NULL)) / 60)::numeric, 2) AS minutos_mediana_resposta
  FROM public.whatsapp_conversas cw
  LEFT JOIN public.usuarios u ON u.id = cw.responsavel_id
  JOIN respostas r ON r.conversa_id = cw.id
 GROUP BY cw.id, cw.nome_contato, u.nome;

-- 2. Recibos sem mensagem: grupo não é cliente ---------------------------------------
DO $recibos$
DECLARE
  v_def text := pg_get_functiondef('public.whatsapp_medidas_de_entrada()'::regprocedure);
  v_de text := 'AND COALESCE(e.payload->>''phone'', '''') <> ''status@broadcast''';
BEGIN
  IF position('-group' IN v_def) > 0 THEN RETURN; END IF; -- já aplicada
  IF (length(v_def) - length(replace(v_def, v_de, ''))) / length(v_de) <> 1 THEN
    RAISE EXCEPTION 'whatsapp_medidas_de_entrada: o filtro do telefone não está como esperado';
  END IF;
  EXECUTE replace(v_def, v_de, v_de || E'\n      AND COALESCE(e.payload->>''phone'', '''') !~* ''(-group|@g\\.us)''');
END
$recibos$;

-- 3 e 4. O painel de pendências ------------------------------------------------------
DO $pend$
DECLARE
  v_def text := pg_get_functiondef('public.pendencias_do_sistema()'::regprocedure);
  v_parcela_de text := 'O cliente já levou a peça e a parcela venceu. Abra Contas a receber, confirme quem pagou e cobre quem não pagou.';
  v_parcela_para text := 'A parcela venceu e não há pagamento registrado. Abra Contas a receber, confirme quem pagou e cobre quem não pagou. A peça pode ainda estar na gráfica: confira a OS antes de cobrar.';
  v_minimo_de text := 'FROM public.materiais WHERE coalesce(estoque,0) > 0 AND coalesce(estoque,0) <= coalesce(estoque_minimo,0) HAVING count(*)>0;';
  v_minimo_para text := 'FROM public.materiais WHERE coalesce(estoque_minimo,0) > 0 AND coalesce(estoque,0) <= estoque_minimo HAVING count(*)>0;';
  v_total_de text := '(SELECT count(*)::int FROM public.materiais WHERE coalesce(estoque,0) > 0),''atencao'',''gestao'',';
  v_total_para text := '(SELECT count(*)::int FROM public.materiais WHERE coalesce(estoque_minimo,0) > 0),''atencao'',''gestao'',';
BEGIN
  IF position(v_parcela_para IN v_def) > 0 THEN RETURN; END IF; -- já aplicada
  IF position(v_parcela_de IN v_def) = 0 OR position(v_minimo_de IN v_def) = 0 OR position(v_total_de IN v_def) = 0 THEN
    RAISE EXCEPTION 'pendencias_do_sistema: os trechos não estão como esperado';
  END IF;
  v_def := replace(v_def, v_parcela_de, v_parcela_para);
  v_def := replace(v_def, v_minimo_de, v_minimo_para);
  EXECUTE replace(v_def, v_total_de, v_total_para);
END
$pend$;

-- 5. O token fora dos logs antigos (os novos já nascem sem ele: semTokenDoZapi) --------
UPDATE public.whatsapp_logs
   SET erro = regexp_replace(erro, '/token/[^/\s"'')]+', '/token/***', 'gi')
 WHERE erro ~* '/token/[^/\s"'')*]+';

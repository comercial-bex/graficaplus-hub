-- =====================================================================================================
-- APROVAÇÕES POR VERSÃO, NUM REGISTRO QUE NÃO SE ALTERA (16/12/2026)
--
-- ENSAIADA em banco LOCAL (Postgres 16) montado com o texto vivo das funções, em 16/12/2026
-- (docs/ensaio-aprovacoes-por-versao-e-nova-aprovacao.md). APLICADA no banco vivo em 16/12/2026, a pedido do dono, direto
-- pela consulta da Lovable (não passou pelo Drizzle: não está em drizzle/migrations). Conferida depois: os 5 corpos com o
-- md5 do ensaio, 69 aprovações (48 equipe, 2 link, 19 sem registro), 0 marcas emprestadas no registro, versões intactas.
-- A carga retroativa foi conferida no banco vivo SÓ COM SELECT (a mesma consulta, sem INSERT), em 16/12/2026 às
-- 14h UTC: 69 aprovações (48 da equipe, 2 pelo link, 19 sem registro de quem; 1 sem data) e 9 marcas emprestadas
-- de fora. Os números mudam com o uso: as conferências do fim calculam tudo na hora, nenhum número é fixo.
--
-- O QUE ESTAVA ERRADO (lido no banco vivo em 16/12/2026, só leitura)
--   A aprovação já era gravada por versão (orcamento_versoes.aprovada_em e aprovado_por), não num campo único do
--   orçamento. O defeito é outro: aprovar_orcamento carimbava a ÚLTIMA versão como aprovada sem conferir se o
--   conteúdo era o dela; em seguida, o gatilho zz_orcamento_congela_versao via que o conteúdo tinha mudado e criava
--   a versão seguinte, também aprovada. Resultado: duas versões "aprovadas" no mesmo instante (o mesmo now() da
--   transação, até o microssegundo), a primeira com uma aprovação que não é dela. Aconteceu em 9 orçamentos:
--   134, 146, 167, 191, 217, 259, 261, 288 e 303 (este em 16/12/2026 13:40 UTC, durante a revisão: o defeito
--   continua acontecendo a cada aprovação pela equipe de um orçamento mexido depois do envio). No 217, a versão 1 (enviada em 12/11) e a versão 2 aparecem
--   aprovadas em 04/12/2026 17:10:17.63472 UTC por Maiara Brito; o evento orcamento_aprovado é desse mesmo instante.
--   Além disso, nada guardava a observação nem o canal (equipe ou link do cliente) de cada aprovação, e a linha da
--   versão podia ser carimbada de novo por COALESCE.
--
-- O QUE ESTA MIGRAÇÃO FAZ
--   1. Tabela NOVA orcamento_aprovacoes: uma linha por aprovação, amarrada à versão e ao valor aprovado. Uma por
--      versão (UNIQUE). Não se altera nem se apaga (gatilho), salvo o ON DELETE SET NULL de quem registrou.
--      Lê quem vê preço (a mesma regra de orcamento_versoes); ninguém grava pela API: só as funções abaixo.
--   2. Função interna NOVA _orcamento_registrar_aprovacao: insere a linha, sem tocar a anterior.
--   3. tg_orcamento_congela_versao (md5 vivo 16098a54f9fd7b3874894946c7f414ca): continua congelando a versão; e,
--      quando o orçamento vira aprovado por QUALQUER porta (equipe, link do cliente, 3D, UPDATE), registra a
--      aprovação da versão que o gatilho escolheu.
--   4. aprovar_orcamento (md5 vivo 7450496e16203d717b4abe1687e59571): mesma assinatura, mesmas guardas. A versão
--      aprovada passa a ser escolhida pela MESMA conta do envio (orcamento_congelar_versao): reaproveita a última
--      se o conteúdo é igual, cria a próxima se mudou. Nunca carimba uma versão de outro conteúdo. Insere a
--      aprovação com a observação; nunca atualiza uma aprovação anterior.
--   5. orcamento_historico_de_versoes (md5 vivo 676b8c35c23fc2cdff16aac6465d83fb): mesma assinatura e regra de
--      leitura. A aprovação de cada versão vem do registro novo; a versão sem aprovação própria deixa de
--      aparecer como aprovada (as chaves antigas continuam, com o valor certo, para o front de hoje).
--   6. Carga retroativa: cada versão com aprovação própria ganha a sua linha, com a data, o autor, o valor e a
--      observação que já estavam gravados. A marca "aprovada" que uma versão recebeu no mesmo instante que uma
--      versão seguinte (as 9 acima) NÃO vira aprovação: ela pertence à seguinte. Nenhuma linha de orcamento_versoes,
--      orcamentos ou eventos_negocio é alterada: a migração confere isso por md5 antes e depois.
--
-- FICA DE FORA
--   Gatilho de transição de status, pedido de nova aprovação (migração 20261216110000), link do cliente,
--   aviso ao cliente, conversão em OS, renovação. orcamentos.aprovado_em continua como está (COALESCE).
--
-- COMO DESFAZER (comentado; a tabela tem histórico, então NÃO desfaça depois de haver aprovação nova sem antes
-- copiar as linhas):
--   recriar tg_orcamento_congela_versao, aprovar_orcamento e orcamento_historico_de_versoes com os corpos vivos
--   (md5 acima; estão nas migrações 20261117180000, 20261117190000 e 20261117130000, este último sem comentários);
--   DROP FUNCTION public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text);
--   DROP TABLE public.orcamento_aprovacoes;  (o gatilho de imutabilidade barra DELETE, não DROP)
--   DROP FUNCTION public.tg_orcamento_aprovacoes_imutavel();
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $g$
BEGIN
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.tg_orcamento_congela_versao()'::regprocedure)
       IS DISTINCT FROM '16098a54f9fd7b3874894946c7f414ca' THEN
    RAISE EXCEPTION 'tg_orcamento_congela_versao mudou desde a revisão: refazer o ensaio';
  END IF;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.aprovar_orcamento(uuid, uuid, text)'::regprocedure)
       IS DISTINCT FROM '7450496e16203d717b4abe1687e59571' THEN
    RAISE EXCEPTION 'aprovar_orcamento mudou desde a revisão: refazer o ensaio';
  END IF;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.orcamento_historico_de_versoes(uuid)'::regprocedure)
       IS DISTINCT FROM '676b8c35c23fc2cdff16aac6465d83fb' THEN
    RAISE EXCEPTION 'orcamento_historico_de_versoes mudou desde a revisão: refazer o ensaio';
  END IF;
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.orcamento_congelar_versao(public.orcamentos, boolean, uuid)'::regprocedure)
       IS DISTINCT FROM 'f1c960fb85d980cd2e91f08b6a378177' THEN
    RAISE EXCEPTION 'orcamento_congelar_versao mudou desde a revisão: refazer o ensaio';
  END IF;
  IF to_regclass('public.orcamento_aprovacoes') IS NOT NULL THEN
    RAISE EXCEPTION 'orcamento_aprovacoes já existe: esta migração já rodou?';
  END IF;
END $g$;

-- Retrato do que já aconteceu, para provar no fim que nada foi alterado.
CREATE TEMP TABLE _antes ON COMMIT DROP AS
SELECT (SELECT md5(coalesce(string_agg(to_jsonb(v)::text, '|' ORDER BY v.id), '')) FROM public.orcamento_versoes v) AS versoes,
       (SELECT md5(coalesce(string_agg(to_jsonb(o)::text, '|' ORDER BY o.id), '')) FROM public.orcamentos o) AS orcamentos,
       (SELECT md5(coalesce(string_agg(to_jsonb(e)::text, '|' ORDER BY e.id), '')) FROM public.eventos_negocio e) AS eventos;

-- 1. O registro --------------------------------------------------------------------------------------
CREATE TABLE public.orcamento_aprovacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  orcamento_id uuid NOT NULL REFERENCES public.orcamentos(id) ON DELETE RESTRICT,
  versao_id uuid NOT NULL REFERENCES public.orcamento_versoes(id) ON DELETE RESTRICT,
  numero_versao integer NOT NULL,
  valor_aprovado numeric NOT NULL,
  aprovada_em timestamptz,
  canal text NOT NULL,
  registrada_por uuid REFERENCES public.usuarios(id) ON DELETE SET NULL,
  registrada_por_nome text,
  cliente_nome text,
  observacao text,
  origem text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT orcamento_aprovacoes_uma_por_versao UNIQUE (versao_id),
  CONSTRAINT orcamento_aprovacoes_canal_check CHECK (canal IN ('equipe', 'link_do_cliente', 'nao_registrado')),
  CONSTRAINT orcamento_aprovacoes_origem_check CHECK (origem IN ('aprovacao', 'carga_retroativa')),
  CONSTRAINT orcamento_aprovacoes_data_so_falta_na_carga CHECK (aprovada_em IS NOT NULL OR origem = 'carga_retroativa')
);
CREATE INDEX orcamento_aprovacoes_orcamento_idx ON public.orcamento_aprovacoes (orcamento_id, aprovada_em);
COMMENT ON TABLE public.orcamento_aprovacoes IS
  'Uma linha por aprovação de orçamento, amarrada à versão e ao valor aprovado (16/12/2026). Não se altera nem se apaga. Grava só por _orcamento_registrar_aprovacao (gatilho de status e aprovar_orcamento).';
COMMENT ON COLUMN public.orcamento_aprovacoes.canal IS
  'equipe: alguém da equipe registrou (cliente confirmou por WhatsApp ou balcão); link_do_cliente: o cliente aprovou pelo link; nao_registrado: a versão antiga não guardou quem.';
COMMENT ON COLUMN public.orcamento_aprovacoes.aprovada_em IS
  'Nulo só na carga retroativa, quando a versão nunca guardou a data.';

ALTER TABLE public.orcamento_aprovacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orc_aprovacoes: le quem ve preco" ON public.orcamento_aprovacoes
  FOR SELECT USING (public.can_see_prices((SELECT auth.uid())));
REVOKE ALL ON public.orcamento_aprovacoes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.orcamento_aprovacoes TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.tg_orcamento_aprovacoes_imutavel()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $f$
BEGIN
  -- A única mudança aceita é o ON DELETE SET NULL de usuarios em registrada_por (o nome do dia fica).
  IF TG_OP = 'UPDATE' AND NEW.registrada_por IS NULL
     AND (to_jsonb(NEW) - 'registrada_por') = (to_jsonb(OLD) - 'registrada_por') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Aprovação registrada não se altera nem se apaga: é o histórico do que o cliente aprovou.'
    USING ERRCODE = '23001', DETAIL = 'aprovacao_imutavel';
END
$f$;
REVOKE ALL ON FUNCTION public.tg_orcamento_aprovacoes_imutavel() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER tg_orcamento_aprovacoes_imutavel
  BEFORE UPDATE OR DELETE ON public.orcamento_aprovacoes
  FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_aprovacoes_imutavel();
CREATE TRIGGER tg_orcamento_aprovacoes_sem_truncate
  BEFORE TRUNCATE ON public.orcamento_aprovacoes
  FOR EACH STATEMENT EXECUTE FUNCTION public.tg_orcamento_aprovacoes_imutavel();

-- 2. A única escritora -------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._orcamento_registrar_aprovacao(
  p_versao uuid, p_canal text, p_uid uuid, p_cliente_nome text, p_observacao text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_versao public.orcamento_versoes%ROWTYPE;
  v_id uuid;
BEGIN
  SELECT * INTO v_versao FROM public.orcamento_versoes WHERE id = p_versao;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Versão do orçamento não encontrada para registrar a aprovação.' USING DETAIL = 'sem_versao';
  END IF;
  INSERT INTO public.orcamento_aprovacoes
    (orcamento_id, versao_id, numero_versao, valor_aprovado, aprovada_em, canal,
     registrada_por, registrada_por_nome, cliente_nome, observacao, origem)
  VALUES (v_versao.orcamento_id, v_versao.id, v_versao.numero_versao, v_versao.valor_total, now(), p_canal,
          p_uid, (SELECT u.nome FROM public.usuarios u WHERE u.id = p_uid),
          nullif(btrim(coalesce(p_cliente_nome, '')), ''), nullif(btrim(coalesce(p_observacao, '')), ''), 'aprovacao')
  ON CONFLICT (versao_id) DO NOTHING
  RETURNING id INTO v_id;
  -- Já registrada (o gatilho de status passa de novo pela mesma versão): devolve a que existe, sem tocá-la.
  IF v_id IS NULL THEN
    SELECT a.id INTO v_id FROM public.orcamento_aprovacoes a WHERE a.versao_id = p_versao;
  END IF;
  RETURN v_id;
END
$f$;
REVOKE ALL ON FUNCTION public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text) TO service_role;
COMMENT ON FUNCTION public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text) IS
  'Interna: insere a aprovação de uma versão (uma por versão; se já existe, devolve a existente sem alterar). Chamada pelo gatilho de status e por aprovar_orcamento.';

-- 3. O gatilho de status registra toda aprovação, de qualquer porta ----------------------------------
CREATE OR REPLACE FUNCTION public.tg_orcamento_congela_versao()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_aprovando boolean := NEW.status::text = 'aprovado';
  v_id uuid;
  v_pelo_link boolean;
BEGIN
  v_id := public.orcamento_congelar_versao(NEW, v_aprovando, auth.uid());
  IF v_aprovando THEN
    NEW.versao_aprovada_id := v_id;
    -- O link do cliente (responder_orcamento_publico) grava nome e data NESTA atualização; a equipe não grava nome.
    v_pelo_link := NULLIF(btrim(COALESCE(NEW.aprovado_por_nome, '')), '') IS NOT NULL
      AND (NEW.aprovado_por_nome IS DISTINCT FROM OLD.aprovado_por_nome
           OR NEW.aprovado_em IS DISTINCT FROM OLD.aprovado_em
           OR NEW.aprovado_ip IS DISTINCT FROM OLD.aprovado_ip);
    PERFORM public._orcamento_registrar_aprovacao(
      v_id,
      CASE WHEN v_pelo_link THEN 'link_do_cliente' WHEN auth.uid() IS NOT NULL THEN 'equipe' ELSE 'nao_registrado' END,
      CASE WHEN v_pelo_link THEN NULL ELSE auth.uid() END,
      CASE WHEN v_pelo_link THEN NEW.aprovado_por_nome END,
      NULL);
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.tg_orcamento_congela_versao() FROM PUBLIC, anon, authenticated;

-- 4. aprovar_orcamento: aprova a versão do conteúdo de hoje e insere a aprovação ---------------------
CREATE OR REPLACE FUNCTION public.aprovar_orcamento(p_orcamento_id uuid, p_versao_id uuid DEFAULT NULL::uuid, p_observacao text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_uid UUID; v_versao UUID; v_orc public.orcamentos%ROWTYPE; v_v public.orcamento_versoes%ROWTYPE; v_aprovacao uuid;
BEGIN
  v_uid := public.require_permission('orcamentos.approve');
  SELECT * INTO v_orc FROM public.orcamentos WHERE id = p_orcamento_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Orçamento não encontrado'; END IF;
  IF v_orc.status::text = 'aprovado' THEN
    RETURN jsonb_build_object('orcamento_id', p_orcamento_id, 'versao_id', v_orc.versao_aprovada_id, 'ja_aprovado', true);
  END IF;
  IF v_orc.os_id IS NOT NULL OR v_orc.status::text = 'convertido' THEN
    RAISE EXCEPTION 'Este orçamento já virou ordem de serviço e não pode ser aprovado de novo.' USING DETAIL = 'tem_os';
  END IF;
  IF v_orc.status::text <> 'enviado' THEN
    RAISE EXCEPTION 'Só um orçamento enviado ao cliente pode ser aprovado. Este está como %.',
      CASE v_orc.status::text WHEN 'rejeitado' THEN 'recusado' ELSE v_orc.status::text END USING DETAIL = 'origem_invalida';
  END IF;
  -- A versão aprovada é a do conteúdo de HOJE, pela mesma conta do envio: reaproveita a última se o conteúdo é
  -- igual, cria a próxima se mudou. Até 16/12/2026 esta função carimbava a última versão sem conferir.
  v_versao := public.orcamento_congelar_versao(v_orc, true, v_uid);
  IF p_versao_id IS NOT NULL AND p_versao_id IS DISTINCT FROM v_versao THEN
    RAISE EXCEPTION 'A versão informada não é a do conteúdo de hoje. Atualize a tela e confira.' USING DETAIL = 'versao_divergente';
  END IF;
  v_aprovacao := public._orcamento_registrar_aprovacao(v_versao, 'equipe', v_uid, NULL, p_observacao);
  UPDATE public.orcamentos SET status='aprovado', aprovado_em=COALESCE(aprovado_em, now()), versao_aprovada_id=v_versao WHERE id=p_orcamento_id;
  SELECT * INTO v_v FROM public.orcamento_versoes WHERE id = v_versao;
  INSERT INTO public.eventos_negocio(entidade, entidade_id, cliente_id, tipo, titulo, descricao, dados_posteriores, usuario_id)
  VALUES ('orcamento', p_orcamento_id, v_orc.cliente_id, 'orcamento_aprovado', 'Orçamento aprovado', p_observacao,
          jsonb_build_object('versao_id', v_versao, 'numero_versao', v_v.numero_versao, 'valor_aprovado', v_v.valor_total, 'aprovacao_id', v_aprovacao),
          v_uid);
  RETURN jsonb_build_object('orcamento_id', p_orcamento_id, 'versao_id', v_versao, 'numero_versao', v_v.numero_versao, 'aprovacao_id', v_aprovacao);
END; $function$;
REVOKE ALL ON FUNCTION public.aprovar_orcamento(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.aprovar_orcamento(uuid, uuid, text) TO authenticated, service_role;

-- 5. O histórico lê a aprovação de cada versão no registro -------------------------------------------
CREATE OR REPLACE FUNCTION public.orcamento_historico_de_versoes(p_orcamento uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $f$
DECLARE
  v_uid uuid := auth.uid();
  v_va uuid;
BEGIN
  IF v_uid IS NULL OR p_orcamento IS NULL OR NOT public.can_see_prices(v_uid) THEN
    RETURN '[]'::jsonb;
  END IF;
  SELECT o.versao_aprovada_id INTO v_va FROM public.orcamentos o WHERE o.id = p_orcamento;
  RETURN coalesce((
    SELECT jsonb_agg(x.j ORDER BY x.n DESC)
      FROM (
        SELECT v.numero_versao AS n,
               jsonb_build_object(
                 'id', v.id,
                 'numero', v.numero_versao,
                 'status', CASE WHEN a.id IS NOT NULL THEN 'aprovada' WHEN v.status = 'aprovada' THEN 'enviada' ELSE v.status END,
                 'status_gravado', v.status,
                 'marca_de_aprovacao_sem_aprovacao', v.status = 'aprovada' AND a.id IS NULL,
                 'criada_em', v.created_at,
                 'enviada_em', v.enviada_em,
                 'aprovada_em', a.aprovada_em,
                 'criada_por', (SELECT u.nome FROM public.usuarios u WHERE u.id = v.created_by),
                 'autor', coalesce(a.registrada_por_nome, a.cliente_nome, (SELECT u.nome FROM public.usuarios u WHERE u.id = v.created_by)),
                 'aprovacao', CASE WHEN a.id IS NULL THEN NULL ELSE jsonb_build_object(
                     'id', a.id,
                     'em', a.aprovada_em,
                     'canal', a.canal,
                     'por', a.registrada_por_nome,
                     'cliente_nome', a.cliente_nome,
                     'valor', a.valor_aprovado,
                     'observacao', a.observacao,
                     'carga_retroativa', a.origem = 'carga_retroativa') END,
                 'pedido_de_nova_aprovacao', (
                     SELECT jsonb_build_object(
                              'em', e.created_at,
                              'por', (SELECT u.nome FROM public.usuarios u WHERE u.id = e.usuario_id),
                              'observacao', e.descricao,
                              'versao_de_origem', (e.dados_anteriores ->> 'numero_versao')::int,
                              'valor_aprovado_antes', (e.dados_anteriores ->> 'valor_aprovado')::numeric)
                       FROM public.eventos_negocio e
                      WHERE e.entidade = 'orcamento' AND e.entidade_id = p_orcamento
                        AND e.tipo = 'nova_aprovacao_solicitada'
                        AND e.dados_posteriores ->> 'versao_id' = v.id::text
                      ORDER BY e.created_at DESC LIMIT 1),
                 'valor_total', v.valor_total,
                 'qtd_itens', jsonb_array_length(CASE WHEN jsonb_typeof(v.snapshot -> 'itens') = 'array' THEN v.snapshot -> 'itens' ELSE '[]'::jsonb END),
                 'retroativa', coalesce((v.snapshot ->> 'retroativa')::boolean, false),
                 'e_a_aprovada', v.id IS NOT DISTINCT FROM v_va,
                 'o_que_mudou', CASE WHEN lag(v.snapshot) OVER w IS NULL THEN NULL
                                     ELSE public.orcamento_retrato_diferencas(lag(v.snapshot) OVER w, v.snapshot) END,
                 'valor_anterior', lag(v.valor_total) OVER w
               ) AS j
          FROM public.orcamento_versoes v
          LEFT JOIN public.orcamento_aprovacoes a ON a.versao_id = v.id
         WHERE v.orcamento_id = p_orcamento
        WINDOW w AS (ORDER BY v.numero_versao)
      ) x
  ), '[]'::jsonb);
END $f$;
REVOKE ALL ON FUNCTION public.orcamento_historico_de_versoes(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.orcamento_historico_de_versoes(uuid) TO authenticated, service_role;

-- 6. Carga retroativa: cada aprovação que já aconteceu, com a data, o autor e o valor de quando aconteceu --
--   Fica de fora só a marca que uma versão recebeu no MESMO instante que uma versão seguinte: é a aprovação da
--   seguinte, carimbada por engano na anterior (o now() é o da transação, então o instante é idêntico).
INSERT INTO public.orcamento_aprovacoes
  (orcamento_id, versao_id, numero_versao, valor_aprovado, aprovada_em, canal,
   registrada_por, registrada_por_nome, cliente_nome, observacao, origem, created_at)
SELECT v.orcamento_id, v.id, v.numero_versao, v.valor_total, v.aprovada_em,
       CASE WHEN cli.nome IS NOT NULL THEN 'link_do_cliente'
            WHEN v.aprovado_por IS NOT NULL THEN 'equipe'
            ELSE 'nao_registrado' END,
       v.aprovado_por,
       (SELECT u.nome FROM public.usuarios u WHERE u.id = v.aprovado_por),
       cli.nome,
       (SELECT e.descricao FROM public.eventos_negocio e
         WHERE e.entidade = 'orcamento' AND e.entidade_id = v.orcamento_id AND e.tipo = 'orcamento_aprovado'
           AND e.created_at = v.aprovada_em
         ORDER BY e.id LIMIT 1),
       'carga_retroativa',
       now()
  FROM public.orcamento_versoes v
  JOIN public.orcamentos o ON o.id = v.orcamento_id
  LEFT JOIN LATERAL (
    -- O nome que o cliente digitou no link é da versão aprovada vigente, e só quando a data do orçamento é a
    -- da versão (mesma resposta, diferença de segundos). Fora disso, não dá para dizer que foi ele.
    SELECT btrim(o.aprovado_por_nome) AS nome
     WHERE v.id = o.versao_aprovada_id AND v.aprovado_por IS NULL
       AND nullif(btrim(coalesce(o.aprovado_por_nome, '')), '') IS NOT NULL
       AND v.aprovada_em IS NOT NULL AND o.aprovado_em IS NOT NULL
       AND abs(extract(epoch FROM (v.aprovada_em - o.aprovado_em))) < 5
  ) cli ON true
 WHERE (v.aprovada_em IS NOT NULL OR v.status = 'aprovada')
   AND NOT EXISTS (
     SELECT 1 FROM public.orcamento_versoes w
      WHERE w.orcamento_id = v.orcamento_id AND w.numero_versao > v.numero_versao AND w.aprovada_em = v.aprovada_em);

-- 7. Conferências ---------------------------------------------------------------------------------------
DO $v$
DECLARE
  v_antes record;
  n_elegiveis int; n_carga int; n_emprestadas int; n_sem_aprovacao int; n_divergentes int;
BEGIN
  SELECT * INTO v_antes FROM _antes;
  IF (SELECT md5(coalesce(string_agg(to_jsonb(v)::text, '|' ORDER BY v.id), '')) FROM public.orcamento_versoes v) <> v_antes.versoes THEN
    RAISE EXCEPTION 'a carga alterou orcamento_versoes';
  END IF;
  IF (SELECT md5(coalesce(string_agg(to_jsonb(o)::text, '|' ORDER BY o.id), '')) FROM public.orcamentos o) <> v_antes.orcamentos THEN
    RAISE EXCEPTION 'a carga alterou orcamentos';
  END IF;
  IF (SELECT md5(coalesce(string_agg(to_jsonb(e)::text, '|' ORDER BY e.id), '')) FROM public.eventos_negocio e) <> v_antes.eventos THEN
    RAISE EXCEPTION 'a carga alterou eventos_negocio';
  END IF;

  SELECT count(*) INTO n_elegiveis FROM public.orcamento_versoes v WHERE v.aprovada_em IS NOT NULL OR v.status = 'aprovada';
  SELECT count(*) INTO n_carga FROM public.orcamento_aprovacoes WHERE origem = 'carga_retroativa';
  SELECT count(*) INTO n_emprestadas FROM public.orcamento_versoes v
   WHERE v.aprovada_em IS NOT NULL AND EXISTS (SELECT 1 FROM public.orcamento_versoes w
     WHERE w.orcamento_id = v.orcamento_id AND w.numero_versao > v.numero_versao AND w.aprovada_em = v.aprovada_em);
  IF n_carga <> n_elegiveis - n_emprestadas THEN
    RAISE EXCEPTION 'carga: % aprovações, esperado % (% marcas emprestadas)', n_carga, n_elegiveis - n_emprestadas, n_emprestadas;
  END IF;

  -- Toda versão aprovada vigente tem a sua aprovação; nenhuma aprovação mudou de data nem de valor.
  SELECT count(*) INTO n_sem_aprovacao FROM public.orcamentos o
   WHERE o.versao_aprovada_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.orcamento_aprovacoes a WHERE a.versao_id = o.versao_aprovada_id);
  IF n_sem_aprovacao > 0 THEN
    RAISE EXCEPTION '% orçamentos com versão aprovada ficaram sem aprovação no registro', n_sem_aprovacao;
  END IF;
  SELECT count(*) INTO n_divergentes FROM public.orcamento_aprovacoes a JOIN public.orcamento_versoes v ON v.id = a.versao_id
   WHERE a.aprovada_em IS DISTINCT FROM v.aprovada_em OR a.valor_aprovado IS DISTINCT FROM v.valor_total
      OR a.numero_versao <> v.numero_versao OR a.orcamento_id <> v.orcamento_id;
  IF n_divergentes > 0 THEN
    RAISE EXCEPTION '% aprovações da carga com data, valor ou versão diferente da versão', n_divergentes;
  END IF;
  RAISE NOTICE 'carga retroativa: % aprovações; % marcas emprestadas ficaram de fora', n_carga, n_emprestadas;

  IF has_function_privilege('anon', 'public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public._orcamento_registrar_aprovacao(uuid, text, uuid, text, text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.tg_orcamento_aprovacoes_imutavel()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.tg_orcamento_aprovacoes_imutavel()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.tg_orcamento_congela_versao()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.tg_orcamento_congela_versao()', 'EXECUTE')
     OR has_function_privilege('anon', 'public.aprovar_orcamento(uuid, uuid, text)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.orcamento_historico_de_versoes(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'função de aprovação ficou executável por anon (ou a interna por authenticated)';
  END IF;
  IF NOT has_function_privilege('authenticated', 'public.aprovar_orcamento(uuid, uuid, text)', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.orcamento_historico_de_versoes(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated perdeu o EXECUTE de aprovar_orcamento ou do histórico';
  END IF;
  IF has_table_privilege('anon', 'public.orcamento_aprovacoes', 'SELECT')
     OR has_table_privilege('authenticated', 'public.orcamento_aprovacoes', 'INSERT')
     OR has_table_privilege('authenticated', 'public.orcamento_aprovacoes', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.orcamento_aprovacoes', 'DELETE') THEN
    RAISE EXCEPTION 'orcamento_aprovacoes aberta além da leitura de authenticated';
  END IF;
END $v$;

COMMIT;

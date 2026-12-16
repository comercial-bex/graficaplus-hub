-- Ensaio local das migrações 20261216100000 e 20261216110000. Banco LOCAL criado de base.sql (texto vivo).
-- Cada cenário confere o resultado e levanta erro se não bater: o arquivo inteiro roda com ON_ERROR_STOP.
\set ON_ERROR_STOP on
\pset pager off
\pset format aligned

-- ===================== papéis e pessoas (permissões como no banco vivo) ======================
INSERT INTO perfil_permissoes (perfil, permissao) VALUES
 ('admin','financeiro.read'),('admin','orcamentos.approve'),('admin','orcamentos.create'),('admin','orcamentos.read'),('admin','orcamentos.send'),('admin','orcamentos.update'),('admin','precos.read'),
 ('gestor','financeiro.read'),('gestor','orcamentos.approve'),('gestor','orcamentos.create'),('gestor','orcamentos.read'),('gestor','orcamentos.send'),('gestor','orcamentos.update'),('gestor','precos.read'),
 ('vendedor','orcamentos.approve'),('vendedor','orcamentos.create'),('vendedor','orcamentos.read'),('vendedor','orcamentos.send'),('vendedor','orcamentos.update'),('vendedor','precos.read'),
 ('financeiro','financeiro.read'),('financeiro','orcamentos.read'),('financeiro','precos.read');
INSERT INTO usuarios (id, nome) VALUES
 ('00000000-0000-0000-0000-0000000000a1', 'Maiara Brito'),
 ('00000000-0000-0000-0000-0000000000a2', 'Gestora Ana'),
 ('00000000-0000-0000-0000-0000000000a3', 'Operador Zé'),
 ('00000000-0000-0000-0000-0000000000a4', 'Financeiro Bia'),
 ('00000000-0000-0000-0000-0000000000a5', 'Raymison Saraiva');
INSERT INTO user_roles VALUES
 ('00000000-0000-0000-0000-0000000000a1','vendedor'), ('00000000-0000-0000-0000-0000000000a2','gestor'),
 ('00000000-0000-0000-0000-0000000000a3','operador'), ('00000000-0000-0000-0000-0000000000a4','financeiro'),
 ('00000000-0000-0000-0000-0000000000a5','vendedor');
INSERT INTO clientes (id, nome, whatsapp_principal) VALUES ('00000000-0000-0000-0000-00000000c217', 'Cliente do 217', '96999990217');

-- ===================== ANTES: o 217 com o texto vivo de aprovar_orcamento ======================
\echo '== ANTES: reproduz o 217 com as funções vivas'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
INSERT INTO orcamentos (id, numero, cliente_id, titulo, status, validade_dias, valor_subtotal, valor_total, condicao_pagamento, token_publico, created_by)
VALUES ('00000000-0000-0000-0000-000000000217', 217, '00000000-0000-0000-0000-00000000c217', 'Fachada', 'rascunho', 20, 404.38, 404.38,
        '{"forma":"pix","modelo":"a_vista","parcelas":1}', 'token-do-217-publico', '00000000-0000-0000-0000-0000000000a1');
INSERT INTO orcamento_itens (id, orcamento_id, descricao, quantidade, valor_unitario, valor_total, ordem, acabamento) VALUES
 ('00000000-0000-0000-0000-0000000217a1', '00000000-0000-0000-0000-000000000217', 'Lona 2x1', 1, 200.00, 200.00, 1, 'ilhós'),
 ('00000000-0000-0000-0000-0000000217a2', '00000000-0000-0000-0000-000000000217', 'Adesivo 1x1', 1, 204.38, 204.38, 2, null);
-- 12/11: enviado (o gatilho congela a versão 1)
UPDATE orcamentos SET status = 'enviado', enviado_em = now() WHERE id = '00000000-0000-0000-0000-000000000217';
-- até 04/12: muda um detalhe do item e a validade, sem mudar o total (no vivo: V1 para V2 só mudou validade_dias)
UPDATE orcamentos SET validade_dias = 25 WHERE id = '00000000-0000-0000-0000-000000000217';
UPDATE orcamento_itens SET acabamento = 'bainha' WHERE id = '00000000-0000-0000-0000-0000000217a1';
-- 04/12: Maiara registra a aprovação (texto VIVO de aprovar_orcamento)
SELECT aprovar_orcamento('00000000-0000-0000-0000-000000000217', NULL, 'Aprovado pela equipe: o cliente confirmou por WhatsApp ou no balcão.');
-- depois: troca 1 item e a forma de pagamento; o total cai para 374,28
DELETE FROM orcamento_itens WHERE id = '00000000-0000-0000-0000-0000000217a2';
INSERT INTO orcamento_itens (id, orcamento_id, descricao, quantidade, valor_unitario, valor_total, ordem) VALUES
 ('00000000-0000-0000-0000-0000000217a3', '00000000-0000-0000-0000-000000000217', 'Adesivo perfurado 1x1', 1, 174.28, 174.28, 2);
UPDATE orcamentos SET valor_subtotal = 374.28, valor_total = 374.28, condicao_pagamento = '{"forma":"cartao","modelo":"parcelado","parcelas":2}'
 WHERE id = '00000000-0000-0000-0000-000000000217';

\echo '-- versões do 217 (antes): as duas "aprovadas" no MESMO instante, pela mesma pessoa'
SELECT v.numero_versao AS versao, v.status, v.valor_total, v.aprovada_em = (SELECT max(aprovada_em) FROM orcamento_versoes WHERE orcamento_id = v.orcamento_id) AS mesmo_instante,
       (SELECT nome FROM usuarios WHERE id = v.aprovado_por) AS aprovado_por
  FROM orcamento_versoes v WHERE v.orcamento_id = '00000000-0000-0000-0000-000000000217' ORDER BY 1;
\echo '-- histórico (antes), como a tela recebe'
SELECT x->>'numero' AS versao, x->>'status' AS status, (x->>'aprovada_em') IS NOT NULL AS mostra_aprovacao, x->>'autor' AS autor
  FROM jsonb_array_elements(orcamento_historico_de_versoes('00000000-0000-0000-0000-000000000217')) x ORDER BY 1;
\echo '-- tentativa de pedir nova aprovação hoje: não existe caminho'
DO $$ BEGIN
  BEGIN UPDATE orcamentos SET status = 'enviado' WHERE id = '00000000-0000-0000-0000-000000000217';
        RAISE EXCEPTION 'o banco deixou aprovado voltar a enviado antes da migração';
  EXCEPTION WHEN SQLSTATE 'OR001' THEN RAISE NOTICE 'antes: UPDATE aprovado -> enviado barrado (OR001), como hoje'; END;
  RAISE NOTICE 'antes: aprovar_orcamento de novo devolve %', aprovar_orcamento('00000000-0000-0000-0000-000000000217', NULL, NULL);
END $$;

-- ===================== os outros casos que a carga precisa respeitar (linhas como estão no vivo) ======================
SELECT set_config('request.jwt.claim.sub', '', false);
-- 159: duas aprovações legítimas, em dias diferentes, em versões diferentes
INSERT INTO orcamentos (id, numero, titulo, status, valor_total, aprovado_em) VALUES ('00000000-0000-0000-0000-000000000159', 159, 'Banner', 'enviado', 70.09, '2026-11-02 14:23:16.116+00');
INSERT INTO orcamento_versoes (id, orcamento_id, numero_versao, status, snapshot, valor_total, enviada_em, aprovada_em, aprovado_por, created_by, created_at) VALUES
 ('00000000-0000-0000-0000-0000000159b1','00000000-0000-0000-0000-000000000159',1,'enviada','{"hash":"h1","itens":[]}',70.09,'2026-11-01 10:00+00',null,null,null,'2026-11-01 10:00+00'),
 ('00000000-0000-0000-0000-0000000159b2','00000000-0000-0000-0000-000000000159',2,'aprovada','{"hash":"h2","itens":[]}',70.09,'2026-11-02 14:23:37+00','2026-11-02 14:23:15.457959+00','00000000-0000-0000-0000-0000000000a1','00000000-0000-0000-0000-0000000000a1','2026-11-02 14:23:15.457959+00'),
 ('00000000-0000-0000-0000-0000000159b3','00000000-0000-0000-0000-000000000159',3,'aprovada','{"hash":"h3","itens":[]}',70.09,null,'2026-11-03 11:51:58.049374+00','00000000-0000-0000-0000-0000000000a2','00000000-0000-0000-0000-0000000000a2','2026-11-03 11:51:58.049374+00');
INSERT INTO eventos_negocio (entidade, entidade_id, tipo, titulo, descricao, usuario_id, created_at) VALUES
 ('orcamento','00000000-0000-0000-0000-000000000159','orcamento_aprovado','Orçamento aprovado','Cliente confirmou no balcão.','00000000-0000-0000-0000-0000000000a2','2026-11-03 11:51:58.049374+00');
-- 1: retroativa de 22/10, aprovada sem data guardada
INSERT INTO orcamentos (id, numero, titulo, status, valor_total) VALUES ('00000000-0000-0000-0000-000000000001', 1, 'Placa', 'enviado', 121.15);
INSERT INTO orcamento_versoes (id, orcamento_id, numero_versao, status, snapshot, valor_total, created_at) VALUES
 ('00000000-0000-0000-0000-0000000001b1','00000000-0000-0000-0000-000000000001',1,'aprovada','{"hash":"r","retroativa":true,"itens":[]}',121.15,'2026-10-23 00:54:13+00');
-- 283: o cliente aprovou pelo link (mesmo instante); 106: o nome do link é de 41 minutos depois da versão
INSERT INTO orcamentos (id, numero, titulo, status, valor_total, aprovado_em, aprovado_por_nome) VALUES
 ('00000000-0000-0000-0000-000000000283', 283, 'Cartão', 'enviado', 50, '2026-12-02 14:44:52.077817+00', 'Joana Cliente'),
 ('00000000-0000-0000-0000-000000000106', 106, 'Folder', 'enviado', 32.64, '2026-10-23 14:08:46.408+00', 'Pedro Cliente');
INSERT INTO orcamento_versoes (id, orcamento_id, numero_versao, status, snapshot, valor_total, enviada_em, aprovada_em, created_at) VALUES
 ('00000000-0000-0000-0000-0000000283b1','00000000-0000-0000-0000-000000000283',1,'aprovada','{"hash":"x","itens":[]}',50,'2026-12-01 10:00+00','2026-12-02 14:44:52.077817+00','2026-12-01 10:00+00'),
 ('00000000-0000-0000-0000-0000000106b2','00000000-0000-0000-0000-000000000106',2,'aprovada','{"hash":"y","itens":[]}',32.64,'2026-10-23 13:28:14+00','2026-10-23 13:27:26.323789+00','2026-10-23 13:27:26.323789+00');
-- 36: aprovado em 13/10 e recusado depois (o Select antigo deixava): a aprovação daquele dia continua sendo fato
INSERT INTO orcamentos (id, numero, titulo, status, valor_total, aprovado_em) VALUES ('00000000-0000-0000-0000-000000000036', 36, 'Faixa', 'enviado', 45, '2026-10-13 13:03:11.046+00');
INSERT INTO orcamento_versoes (id, orcamento_id, numero_versao, status, snapshot, valor_total, aprovada_em, created_at) VALUES
 ('00000000-0000-0000-0000-0000000036b1','00000000-0000-0000-0000-000000000036',1,'aprovada','{"hash":"z","retroativa":true,"itens":[]}',45,'2026-10-13 13:03:11.046+00','2026-10-23 00:54:13+00');
-- status e ponteiro como no vivo (a trava não deixaria chegar aqui por UPDATE: desliga só para montar o retrato)
ALTER TABLE orcamentos DISABLE TRIGGER USER;
UPDATE orcamentos SET status = 'aprovado', versao_aprovada_id = '00000000-0000-0000-0000-0000000159b3' WHERE numero = 159;
UPDATE orcamentos SET status = 'convertido', versao_aprovada_id = '00000000-0000-0000-0000-0000000001b1' WHERE numero = 1;
UPDATE orcamentos SET status = 'aprovado', versao_aprovada_id = '00000000-0000-0000-0000-0000000283b1' WHERE numero = 283;
UPDATE orcamentos SET status = 'convertido', versao_aprovada_id = '00000000-0000-0000-0000-0000000106b2' WHERE numero = 106;
UPDATE orcamentos SET status = 'rejeitado', versao_aprovada_id = '00000000-0000-0000-0000-0000000036b1' WHERE numero = 36;
ALTER TABLE orcamentos ENABLE TRIGGER USER;

CREATE TABLE ensaio_retrato_versoes AS SELECT * FROM orcamento_versoes;
CREATE TABLE ensaio_retrato_eventos AS SELECT * FROM eventos_negocio;

-- ===================== MIGRAÇÃO A ======================
\echo '== aplica 20261216100000_aprovacoes_por_versao.sql'
\i supabase/migrations/20261216100000_aprovacoes_por_versao.sql

\echo '-- carga retroativa: uma linha por aprovação que aconteceu'
SELECT o.numero, a.numero_versao AS versao, a.valor_aprovado, a.aprovada_em, a.canal, a.registrada_por_nome, a.cliente_nome, a.observacao
  FROM orcamento_aprovacoes a JOIN orcamentos o ON o.id = a.orcamento_id ORDER BY o.numero, a.numero_versao;
DO $$
DECLARE n int;
BEGIN
  -- 217: só a versão 2; a marca da versão 1 ficou de fora (e a linha dela não mudou)
  IF (SELECT array_agg(numero_versao ORDER BY numero_versao) FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217') <> ARRAY[2] THEN
    RAISE EXCEPTION '217: carga errada';
  END IF;
  IF (SELECT observacao FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217') IS DISTINCT FROM 'Aprovado pela equipe: o cliente confirmou por WhatsApp ou no balcão.' THEN
    RAISE EXCEPTION '217: observação não veio do evento';
  END IF;
  -- 159: as duas aprovações legítimas, cada uma com a sua data
  IF (SELECT count(*) FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000159') <> 2 THEN RAISE EXCEPTION '159: perdeu aprovação'; END IF;
  -- 1: sem data, mas não perdida
  IF NOT EXISTS (SELECT 1 FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000001' AND aprovada_em IS NULL AND canal = 'nao_registrado') THEN RAISE EXCEPTION '1: perdida'; END IF;
  -- 283 pelo link com o nome; 106 sem nome (instantes distantes)
  IF (SELECT cliente_nome FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000283') IS DISTINCT FROM 'Joana Cliente' THEN RAISE EXCEPTION '283'; END IF;
  IF (SELECT cliente_nome FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000106') IS NOT NULL THEN RAISE EXCEPTION '106'; END IF;
  -- 36 recusado depois: a aprovação de 13/10 continua
  IF NOT EXISTS (SELECT 1 FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000036' AND aprovada_em = '2026-10-13 13:03:11.046+00') THEN RAISE EXCEPTION '36'; END IF;
  -- nenhuma versão e nenhum evento mudou
  SELECT count(*) INTO n FROM (SELECT * FROM orcamento_versoes EXCEPT SELECT * FROM ensaio_retrato_versoes) d;
  IF n > 0 THEN RAISE EXCEPTION 'carga alterou % versões', n; END IF;
  SELECT count(*) INTO n FROM (SELECT * FROM eventos_negocio EXCEPT SELECT * FROM ensaio_retrato_eventos) d;
  IF n > 0 THEN RAISE EXCEPTION 'carga alterou % eventos', n; END IF;
  RAISE NOTICE 'OK carga: 217 só V2, 159 com duas, 1 sem data, 283 com nome do link, 106 sem nome, 36 preservada, versões e eventos intactos';
END $$;

\echo '-- histórico do 217 (depois da A): a versão 1 deixa de mostrar a aprovação que não é dela'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
SELECT x->>'numero' AS versao, x->>'status' AS status, x->>'status_gravado' AS gravado, x->>'aprovada_em' AS aprovada_em,
       x->'aprovacao'->>'por' AS aprovada_por, x->'aprovacao'->>'valor' AS valor_aprovado, x->>'marca_de_aprovacao_sem_aprovacao' AS marca_sem_aprovacao
  FROM jsonb_array_elements(orcamento_historico_de_versoes('00000000-0000-0000-0000-000000000217')) x ORDER BY 1;
DO $$
DECLARE h jsonb := orcamento_historico_de_versoes('00000000-0000-0000-0000-000000000217');
BEGIN
  IF (SELECT x->>'aprovada_em' FROM jsonb_array_elements(h) x WHERE x->>'numero' = '1') IS NOT NULL
     OR (SELECT x->>'status' FROM jsonb_array_elements(h) x WHERE x->>'numero' = '1') <> 'enviada' THEN
    RAISE EXCEPTION 'V1 do 217 ainda mostra aprovação';
  END IF;
  RAISE NOTICE 'OK: V1 do 217 aparece como enviada, sem aprovação; V2 aprovada com valor e autor';
END $$;

\echo '-- imutável: UPDATE e DELETE no registro são barrados'
DO $$ BEGIN
  BEGIN UPDATE orcamento_aprovacoes SET aprovada_em = now(); RAISE EXCEPTION 'deixou alterar';
  EXCEPTION WHEN SQLSTATE '23001' THEN RAISE NOTICE 'OK: UPDATE barrado (%)', SQLERRM; END;
  BEGIN DELETE FROM orcamento_aprovacoes; RAISE EXCEPTION 'deixou apagar';
  EXCEPTION WHEN SQLSTATE '23001' THEN RAISE NOTICE 'OK: DELETE barrado'; END;
  BEGIN DELETE FROM orcamentos WHERE numero = 217; RAISE EXCEPTION 'deixou apagar o orçamento aprovado';
  EXCEPTION WHEN SQLSTATE '23503' THEN RAISE NOTICE 'OK: apagar orçamento com aprovação barrado pela chave'; END;
END $$;

-- ===================== MIGRAÇÃO B ======================
\echo '== aplica 20261216110000_pedir_nova_aprovacao_do_orcamento.sql'
\i supabase/migrations/20261216110000_pedir_nova_aprovacao_do_orcamento.sql
SELECT 'md5 novos' AS o_que, proname, md5(prosrc) FROM pg_proc
 WHERE pronamespace = 'public'::regnamespace AND proname IN ('orcamento_congelar_versao','_orcamento_criar_versao','tg_orcamento_transicao_de_status','pedir_nova_aprovacao_do_orcamento','aprovar_orcamento','tg_orcamento_congela_versao','orcamento_historico_de_versoes','_orcamento_registrar_aprovacao','tg_orcamento_aprovacoes_imutavel')
 ORDER BY proname;

CREATE TABLE ensaio_v2_antes AS SELECT * FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217';
CREATE TABLE ensaio_ap_antes AS SELECT * FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217';

\echo '== T4: sem permissão (operador, financeiro) e anon: recusado'
DO $$ BEGIN
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a3', false);
  BEGIN PERFORM pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217'); RAISE EXCEPTION 'operador passou';
  EXCEPTION WHEN SQLSTATE '42501' THEN RAISE NOTICE 'OK operador: %', SQLERRM; END;
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a4', false);
  BEGIN PERFORM pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217'); RAISE EXCEPTION 'financeiro passou';
  EXCEPTION WHEN SQLSTATE '42501' THEN RAISE NOTICE 'OK financeiro: %', SQLERRM; END;
  PERFORM set_config('request.jwt.claim.sub', '', false);
  BEGIN PERFORM pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217'); RAISE EXCEPTION 'sem sessão passou';
  EXCEPTION WHEN SQLSTATE '42501' THEN RAISE NOTICE 'OK sem sessão: %', SQLERRM; END;
END $$;
SET ROLE anon;
DO $$ BEGIN
  BEGIN PERFORM public.pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217'); RAISE EXCEPTION 'anon executou';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'OK anon: %', SQLERRM; END;
END $$;
RESET ROLE;
SELECT 'privilégio' AS o_que, has_function_privilege('anon', 'public.pedir_nova_aprovacao_do_orcamento(uuid, text)', 'EXECUTE') AS anon,
       has_function_privilege('authenticated', 'public.pedir_nova_aprovacao_do_orcamento(uuid, text)', 'EXECUTE') AS authenticated,
       has_function_privilege('authenticated', 'public._orcamento_criar_versao(public.orcamentos, boolean, uuid)', 'EXECUTE') AS interna_authenticated;

\echo '== trava: UPDATE direto aprovado -> enviado continua barrado, também com a marca de OUTRO orçamento'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
SET ROLE authenticated;
DO $$ BEGIN
  BEGIN UPDATE public.orcamentos SET status = 'enviado' WHERE numero = 217; RAISE EXCEPTION 'UPDATE direto passou';
  EXCEPTION WHEN SQLSTATE 'OR001' THEN RAISE NOTICE 'OK UPDATE direto: %', SQLERRM; END;
  PERFORM set_config('bex.nova_aprovacao_do_orcamento', '00000000-0000-0000-0000-000000000283', true);
  BEGIN UPDATE public.orcamentos SET status = 'enviado' WHERE numero = 217; RAISE EXCEPTION 'marca de outro orçamento passou';
  EXCEPTION WHEN SQLSTATE 'OR001' THEN RAISE NOTICE 'OK marca de outro orçamento: barrado'; END;
END $$;
RESET ROLE;

\echo '== T2: aprovado sem mudança (283): sem_mudanca, nada reaberto'
-- o 283 do ensaio não tem itens nem retrato completo; monta um aprovado limpo pelo caminho normal
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a5', false);
INSERT INTO orcamentos (id, numero, titulo, status, valor_total, validade_dias, token_publico) VALUES ('00000000-0000-0000-0000-000000000300', 300, 'Adesivo', 'rascunho', 80, 7, 'token-do-300-publico');
INSERT INTO orcamento_itens (orcamento_id, descricao, valor_unitario, valor_total, ordem) VALUES ('00000000-0000-0000-0000-000000000300', 'Adesivo 50x50', 80, 80, 1);
UPDATE orcamentos SET status = 'enviado', enviado_em = now() WHERE numero = 300;
SELECT aprovar_orcamento('00000000-0000-0000-0000-000000000300', NULL, 'Cliente confirmou por WhatsApp.') AS aprovou_300;
SELECT orcamento_diferenca_da_versao('00000000-0000-0000-0000-000000000300') ->> 'mudou' AS faixa_300_mudou;
SELECT pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000300') AS resposta_300;
DO $$ BEGIN
  IF (SELECT status::text FROM orcamentos WHERE numero = 300) <> 'aprovado' OR (SELECT count(*) FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000300') <> 1 THEN
    RAISE EXCEPTION 'sem mudança reabriu';
  END IF;
  IF NOT (pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000300') ->> 'sem_mudanca')::boolean THEN RAISE EXCEPTION 'não devolveu sem_mudanca'; END IF;
  IF EXISTS (SELECT 1 FROM eventos_negocio WHERE entidade_id = '00000000-0000-0000-0000-000000000300' AND tipo = 'nova_aprovacao_solicitada') THEN RAISE EXCEPTION 'gravou evento sem mudança'; END IF;
  RAISE NOTICE 'OK T2: sem mudança devolve sem_mudanca, continua aprovado, 1 versão, nenhum evento';
END $$;

\echo '== T3: convertido / com OS: bloqueado'
DO $$ BEGIN
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
  BEGIN PERFORM pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000106'); RAISE EXCEPTION 'convertido passou';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Este orçamento já virou ordem de serviço%' THEN RAISE; END IF;
    RAISE NOTICE 'OK convertido: %', SQLERRM;
  END;
END $$;
ALTER TABLE orcamentos DISABLE TRIGGER USER;
UPDATE orcamentos SET os_id = gen_random_uuid() WHERE numero = 300;
ALTER TABLE orcamentos ENABLE TRIGGER USER;
DO $$ BEGIN
  BEGIN PERFORM pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000300'); RAISE EXCEPTION 'com OS passou';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Este orçamento já virou ordem de serviço%' THEN RAISE; END IF;
    RAISE NOTICE 'OK aprovado com OS: %', SQLERRM;
  END;
END $$;

\echo '== T1: o 217, aprovado e alterado, pede nova aprovação (Maiara, vendedora)'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
\echo '-- a faixa de hoje (o que a tela usa para mostrar a ação)'
SELECT d->>'status' AS versao_status, d->>'valor_da_versao' AS aprovado, d->>'valor_atual' AS atual, d->>'mudou' AS mudou, d->'o_que_mudou'->'termos' AS termos
  FROM orcamento_diferenca_da_versao('00000000-0000-0000-0000-000000000217') d;
SELECT jsonb_pretty(pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217', 'Cliente trocou o adesivo e vai pagar no cartão.')) AS resposta_217;
SELECT o.status, o.enviado_em = (SELECT created_at FROM eventos_negocio WHERE entidade_id = o.id AND tipo = 'nova_aprovacao_solicitada') AS validade_conta_do_pedido, o.versao_aprovada_id IS NULL AS sem_aprovacao_vigente, o.aprovado_em, o.aprovado_por_nome
  FROM orcamentos o WHERE numero = 217;
SELECT v.numero_versao AS versao, v.status, v.valor_total, v.enviada_em, v.aprovada_em FROM orcamento_versoes v WHERE v.orcamento_id = '00000000-0000-0000-0000-000000000217' ORDER BY 1;
SELECT e.tipo, (SELECT nome FROM usuarios WHERE id = e.usuario_id) AS quem, e.descricao,
       e.dados_anteriores ->> 'numero_versao' AS de_versao, e.dados_anteriores ->> 'valor_aprovado' AS valor_aprovado,
       e.dados_posteriores ->> 'numero_versao' AS para_versao, e.dados_posteriores ->> 'valor_novo' AS valor_novo,
       e.dados_posteriores -> 'o_que_mudou' AS o_que_mudou
  FROM eventos_negocio e WHERE e.entidade_id = '00000000-0000-0000-0000-000000000217' AND e.tipo = 'nova_aprovacao_solicitada';
DO $$
DECLARE n int;
BEGIN
  IF (SELECT status::text FROM orcamentos WHERE numero = 217) <> 'enviado' THEN RAISE EXCEPTION 'T1: não voltou a enviado'; END IF;
  IF (SELECT count(*) FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217') <> 3 THEN RAISE EXCEPTION 'T1: não criou a versão 3'; END IF;
  SELECT count(*) INTO n FROM (SELECT * FROM ensaio_v2_antes EXCEPT SELECT * FROM orcamento_versoes) d;
  IF n > 0 THEN RAISE EXCEPTION 'T1: alterou % versões antigas', n; END IF;
  SELECT count(*) INTO n FROM (SELECT * FROM ensaio_ap_antes EXCEPT SELECT * FROM orcamento_aprovacoes) d;
  IF n > 0 THEN RAISE EXCEPTION 'T1: alterou a aprovação anterior'; END IF;
  IF EXISTS (SELECT 1 FROM notificacoes_fila WHERE entidade_id = '00000000-0000-0000-0000-000000000217') THEN RAISE EXCEPTION 'T1: enfileirou mensagem ao cliente'; END IF;
  IF (SELECT count(*) FROM eventos_negocio WHERE entidade_id = '00000000-0000-0000-0000-000000000217' AND tipo = 'nova_aprovacao_solicitada') <> 1 THEN RAISE EXCEPTION 'T1: evento'; END IF;
  IF (SELECT enviada_em FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217' AND numero_versao = 3) IS NOT NULL THEN RAISE EXCEPTION 'T1: V3 diz que foi enviada'; END IF;
  RAISE NOTICE 'OK T1: enviado, V3 criada sem data de envio, V1 e V2 e a aprovação anterior intactas, evento gravado, nenhuma mensagem na fila';
END $$;
\echo '-- clique duplo: a segunda chamada recusa sem mexer'
DO $$ BEGIN
  BEGIN PERFORM pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217'); RAISE EXCEPTION 'duas vezes passou';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Só um orçamento aprovado%' THEN RAISE; END IF;
    RAISE NOTICE 'OK segundo clique: %', SQLERRM;
  END;
END $$;
\echo '-- o link do cliente volta a aceitar resposta (a página deduz do status; o banco decide de novo)'
SELECT (SELECT status::text FROM orcamentos WHERE numero = 217) AS status_para_o_link,
       ((now() AT TIME ZONE 'America/Sao_Paulo')::date <= ((SELECT enviado_em FROM orcamentos WHERE numero = 217) AT TIME ZONE 'America/Sao_Paulo')::date + 25) AS dentro_da_validade;

\echo '== T5: enviar pelo fluxo normal, sem mudar nada, não duplica a versão (e grava a data de envio na V3)'
INSERT INTO whatsapp_mensagens (id, status, enviado_em) VALUES ('00000000-0000-0000-0000-00000000aa01', 'enviada', now());
INSERT INTO documentos_enviados (id, tipo, referencia_id, canal, enviado_por, mensagem_id, documento_id)
VALUES ('00000000-0000-0000-0000-00000000dd01', 'orcamento', '00000000-0000-0000-0000-000000000217', 'whatsapp_sistema', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000aa01', gen_random_uuid());
SELECT confirmar_envio_documento('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000dd01') AS envio;
SELECT confirmar_envio_documento('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000dd01') AS envio_repetido;
DO $$ BEGIN
  IF (SELECT count(*) FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217') <> 3 THEN RAISE EXCEPTION 'T5: envio duplicou versão'; END IF;
  IF (SELECT enviada_em FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217' AND numero_versao = 3) IS NULL THEN RAISE EXCEPTION 'T5: envio não gravou a data'; END IF;
  IF (SELECT orcamento_diferenca_da_versao('00000000-0000-0000-0000-000000000217') ->> 'mudou')::boolean THEN RAISE EXCEPTION 'T5: a faixa ficou acesa'; END IF;
  RAISE NOTICE 'OK T5: 3 versões, V3 com data de envio, faixa apagada';
END $$;

\echo '== T6: o cliente aprova a nova versão pelo link: duas aprovações, cada uma com o seu valor'
SELECT set_config('request.jwt.claim.sub', '', false);
SELECT responder_orcamento_publico('token-do-217-publico', 'aprovado', 'Cliente Fulano', 'Pode fazer.', '10.0.0.1') AS resposta_do_link;
SELECT a.numero_versao AS versao, a.valor_aprovado, a.canal, a.registrada_por_nome, a.cliente_nome, a.origem, a.aprovada_em IS NOT NULL AS com_data
  FROM orcamento_aprovacoes a WHERE a.orcamento_id = '00000000-0000-0000-0000-000000000217' ORDER BY 1;
SELECT count(*) AS avisos_ao_cliente_na_fila FROM notificacoes_fila WHERE entidade_id = '00000000-0000-0000-0000-000000000217';
DO $$
DECLARE n int;
BEGIN
  IF (SELECT array_agg(valor_aprovado ORDER BY numero_versao) FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217') <> ARRAY[404.38, 374.28]::numeric[] THEN
    RAISE EXCEPTION 'T6: aprovações erradas';
  END IF;
  SELECT count(*) INTO n FROM (SELECT * FROM ensaio_ap_antes EXCEPT SELECT * FROM orcamento_aprovacoes) d;
  IF n > 0 THEN RAISE EXCEPTION 'T6: a primeira aprovação mudou'; END IF;
  IF (SELECT versao_aprovada_id FROM orcamentos WHERE numero = 217) IS DISTINCT FROM (SELECT id FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217' AND numero_versao = 3) THEN
    RAISE EXCEPTION 'T6: versão aprovada vigente não é a 3';
  END IF;
  RAISE NOTICE 'OK T6: V2 R$ 404,38 (equipe, Maiara) e V3 R$ 374,28 (link, Cliente Fulano); a primeira intacta; V3 vigente';
END $$;
\echo '-- histórico final do 217 (a linha do tempo da tela)'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
SELECT x->>'numero' AS versao, x->>'status' AS status, x->>'e_a_aprovada' AS vigente, x->>'criada_por' AS criada_por, x->>'enviada_em' IS NOT NULL AS enviada,
       x->'aprovacao'->>'canal' AS canal, coalesce(x->'aprovacao'->>'por', x->'aprovacao'->>'cliente_nome') AS aprovada_por, x->'aprovacao'->>'valor' AS valor_aprovado,
       x->'pedido_de_nova_aprovacao'->>'por' AS nova_aprovacao_pedida_por, x->'pedido_de_nova_aprovacao'->>'versao_de_origem' AS de_versao
  FROM jsonb_array_elements(orcamento_historico_de_versoes('00000000-0000-0000-0000-000000000217')) x ORDER BY 1;

\echo '== T7: mudança SÓ nos termos (forma de pagamento): cria versão nova sem tocar a aprovada'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a5', false);
INSERT INTO orcamentos (id, numero, titulo, status, valor_total, validade_dias, condicao_pagamento, token_publico) VALUES
 ('00000000-0000-0000-0000-000000000301', 301, 'Placa PVC', 'rascunho', 150, 10, '{"forma":"pix","modelo":"a_vista","parcelas":1}', 'token-do-301-publico');
INSERT INTO orcamento_itens (orcamento_id, descricao, valor_unitario, valor_total, ordem) VALUES ('00000000-0000-0000-0000-000000000301', 'Placa', 150, 150, 1);
UPDATE orcamentos SET status = 'enviado', enviado_em = now() WHERE numero = 301;
SELECT aprovar_orcamento('00000000-0000-0000-0000-000000000301', NULL, NULL) AS aprovou_301;
CREATE TABLE ensaio_301_antes AS SELECT * FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000301';
UPDATE orcamentos SET condicao_pagamento = '{"forma":"boleto","modelo":"parcelado","parcelas":3}' WHERE numero = 301;
SELECT d->>'mudou' AS mudou_nos_itens, d->'o_que_mudou'->'termos' AS termos FROM orcamento_diferenca_da_versao('00000000-0000-0000-0000-000000000301') d;
SELECT pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000301') ->> 'versao_nova' AS versao_nova_301;
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM (SELECT * FROM ensaio_301_antes EXCEPT SELECT * FROM orcamento_versoes) d;
  IF n > 0 THEN RAISE EXCEPTION 'T7: tocou a versão aprovada'; END IF;
  IF (SELECT count(*) FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000301') <> 2 THEN RAISE EXCEPTION 'T7: sem versão nova'; END IF;
  IF (SELECT orcamento_diferenca_da_versao('00000000-0000-0000-0000-000000000301') -> 'o_que_mudou' -> 'termos') <> '[]'::jsonb THEN RAISE EXCEPTION 'T7: faixa continua acesa'; END IF;
  RAISE NOTICE 'OK T7: só termo mudou, V2 nasceu com os termos novos, V1 aprovada intacta, faixa apagada';
END $$;

\echo '== T8: o defeito do 217 não se repete: aprovar pela equipe depois de mudar sem reenviar'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a5', false);
UPDATE orcamento_itens SET valor_total = 160, valor_unitario = 160 WHERE orcamento_id = '00000000-0000-0000-0000-000000000301';
UPDATE orcamentos SET valor_total = 160 WHERE numero = 301;
CREATE TABLE ensaio_301_v2 AS SELECT * FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000301';
DO $$ BEGIN
  BEGIN PERFORM aprovar_orcamento('00000000-0000-0000-0000-000000000301', (SELECT id FROM orcamento_versoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000301' AND numero_versao = 2), NULL);
        RAISE EXCEPTION 'aprovou versão de outro conteúdo';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'A versão informada não é a do conteúdo de hoje%' THEN RAISE; END IF;
    RAISE NOTICE 'OK versão informada divergente: %', SQLERRM;
  END;
END $$;
SELECT aprovar_orcamento('00000000-0000-0000-0000-000000000301', NULL, 'Cliente confirmou o valor novo no balcão.') AS aprovou_de_novo;
SELECT v.numero_versao AS versao, v.status, v.valor_total, v.aprovada_em IS NOT NULL AS carimbada, a.id IS NOT NULL AS tem_aprovacao, a.valor_aprovado
  FROM orcamento_versoes v LEFT JOIN orcamento_aprovacoes a ON a.versao_id = v.id WHERE v.orcamento_id = '00000000-0000-0000-0000-000000000301' ORDER BY 1;
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM (SELECT * FROM ensaio_301_v2 EXCEPT SELECT * FROM orcamento_versoes) d;
  IF n > 0 THEN RAISE EXCEPTION 'T8: aprovar carimbou a versão anterior de novo (o defeito do 217)'; END IF;
  IF (SELECT count(*) FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000301') <> 2 THEN RAISE EXCEPTION 'T8: aprovações'; END IF;
  RAISE NOTICE 'OK T8: a aprovação foi para a V3 (conteúdo de hoje); a V2 enviada ficou como estava';
END $$;

\echo '== renovar_orcamento_vencido continua igual: aprovado não renova'
DO $$ BEGIN
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
  BEGIN PERFORM renovar_orcamento_vencido('00000000-0000-0000-0000-000000000301'); RAISE EXCEPTION 'renovou aprovado';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE 'Só um orçamento expirado ou enviado%' THEN RAISE; END IF;
    RAISE NOTICE 'OK renovar: %', SQLERRM;
  END;
END $$;


\echo '== T9: aprovação por UPDATE direto da equipe (outra porta) também ganha a sua linha'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);
INSERT INTO orcamentos (id, numero, titulo, status, valor_total, token_publico) VALUES ('00000000-0000-0000-0000-000000000302', 302, 'Totem', 'rascunho', 90, 'token-do-302-publico');
INSERT INTO orcamento_itens (orcamento_id, descricao, valor_unitario, valor_total, ordem) VALUES ('00000000-0000-0000-0000-000000000302', 'Totem', 90, 90, 1);
UPDATE orcamentos SET status = 'enviado', enviado_em = now() WHERE numero = 302;
SET ROLE authenticated;
UPDATE public.orcamentos SET status = 'aprovado' WHERE numero = 302;
RESET ROLE;
SELECT numero_versao, valor_aprovado, canal, registrada_por_nome FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000302';
DO $$ BEGIN
  IF (SELECT canal FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000302') IS DISTINCT FROM 'equipe' THEN RAISE EXCEPTION 'T9'; END IF;
  RAISE NOTICE 'OK T9: UPDATE direto registrou aprovação da equipe (Gestora Ana)';
END $$;

\echo '== T10: segunda volta no 217: muda, pede de novo, o mesmo cliente aprova pelo link de novo'
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', false);
UPDATE orcamentos SET prazo = current_date + 10 WHERE numero = 217;
UPDATE orcamentos SET observacao_cliente = 'Entrega no sábado' WHERE numero = 217;
UPDATE orcamentos SET titulo = 'Fachada e porta' WHERE numero = 217;
SELECT pedir_nova_aprovacao_do_orcamento('00000000-0000-0000-0000-000000000217') ->> 'versao_nova' AS versao_nova;
SELECT set_config('request.jwt.claim.sub', '', false);
SELECT responder_orcamento_publico('token-do-217-publico', 'aprovado', 'Cliente Fulano', NULL, '10.0.0.1') ->> 'codigo' AS link;
SELECT a.numero_versao AS versao, a.valor_aprovado, a.canal, a.cliente_nome FROM orcamento_aprovacoes a WHERE a.orcamento_id = '00000000-0000-0000-0000-000000000217' ORDER BY 1;
SELECT count(*) AS avisos_ao_cliente_na_fila FROM notificacoes_fila WHERE entidade_id = '00000000-0000-0000-0000-000000000217';
DO $$ BEGIN
  IF (SELECT count(*) FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217') <> 3 THEN RAISE EXCEPTION 'T10: aprovações'; END IF;
  IF (SELECT canal FROM orcamento_aprovacoes WHERE orcamento_id = '00000000-0000-0000-0000-000000000217' AND numero_versao = 4) <> 'link_do_cliente' THEN RAISE EXCEPTION 'T10: canal'; END IF;
  RAISE NOTICE 'OK T10: três aprovações (V2 equipe, V3 link, V4 link); a segunda aprovação pelo link com o mesmo nome não enfileira aviso novo';
END $$;

\echo '== ENSAIO COMPLETO'

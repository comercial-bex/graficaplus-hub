-- Ensaio local da 20261222150000. Cada cenário levanta erro se não bater (ON_ERROR_STOP). Nomes e valores inventados.
\set ON_ERROR_STOP on
\pset tuples_only on
INSERT INTO perfil_permissoes (perfil, permissao) SELECT 'gestor', p FROM unnest(ARRAY['financeiro.read','precos.read','orcamentos.approve',
  'orcamentos.create','orcamentos.read','orcamentos.send','orcamentos.update','orcamentos.convert','impressao3d.quote.approve']) p;
INSERT INTO usuarios (id, nome) VALUES ('00000000-0000-0000-0000-0000000000a2', 'Gestora Teste');
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a2', 'gestor');
INSERT INTO clientes (id, nome) VALUES ('00000000-0000-0000-0000-0000000000c1', 'Cliente Teste');
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a2', false);

CREATE FUNCTION t_id(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$ SELECT ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
-- Orçamento de R$ 300,00 com dois itens, enviado e aprovado pelas funções vivas.
CREATE FUNCTION t_novo(n int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO orcamentos (id, numero, cliente_id, titulo, valor_subtotal, valor_total, condicao_pagamento, token_publico)
  VALUES (t_id(n), n, '00000000-0000-0000-0000-0000000000c1', 'Pedido ' || n, 300, 300, '{"forma":"cartao","modelo":"a_vista","parcelas":1}', 'token-publico-' || n);
  INSERT INTO orcamento_itens (id, orcamento_id, descricao, quantidade, largura, altura, valor_unitario, custo_unitario, valor_total, ordem) VALUES
    (t_id(n * 10 + 1), t_id(n), 'Lona', 1, 2, 1, 200, 50, 200, 1), (t_id(n * 10 + 2), t_id(n), 'Adesivo', 2, 1, 1, 50, 10, 100, 2);
  UPDATE orcamentos SET status = 'enviado', enviado_em = now() WHERE id = t_id(n);
  PERFORM aprovar_orcamento(t_id(n), NULL, 'ok');
END $$;
CREATE FUNCTION t_os(n int) RETURNS int LANGUAGE sql AS $$ SELECT count(*)::int FROM ordens_servico WHERE orcamento_id = t_id(n) $$;
-- Converte e espera recusa com este texto, sem deixar OS nem conta a receber.
CREATE FUNCTION t_recusa(n int, p_like text, p_caso text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN PERFORM converter_orcamento_em_os(t_id(n));
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM NOT LIKE p_like THEN RAISE EXCEPTION '%: recusou com outro texto: %', p_caso, SQLERRM; END IF;
    IF t_os(n) <> 0 OR EXISTS (SELECT 1 FROM contas_receber WHERE orcamento_id = t_id(n)) THEN RAISE EXCEPTION '%: recusou e deixou resto', p_caso; END IF;
    RAISE NOTICE 'OK %: %', p_caso, SQLERRM;
    RETURN;
  END;
  RAISE EXCEPTION '%: converteu', p_caso;
END $$;
CREATE FUNCTION t_converte(n int, p_caso text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE r jsonb := converter_orcamento_em_os(t_id(n));
BEGIN
  IF t_os(n) <> 1 OR r->>'os_id' IS NULL THEN RAISE EXCEPTION '%: não converteu', p_caso; END IF;
  RAISE NOTICE 'OK %', p_caso;
END $$;

\echo '== ANTES: item trocado com o mesmo total vira OS (o defeito) e um orçamento convertido com a regra antiga'
SELECT t_novo(1);
UPDATE orcamento_itens SET descricao = 'Outro produto', largura = 5 WHERE id = t_id(11);
SELECT t_converte(1, 'defeito reproduzido: a OS nasceu com o item trocado');
CREATE TABLE antes AS SELECT 'orc' t, to_jsonb(o) j FROM orcamentos o UNION ALL SELECT 'ver', to_jsonb(v) FROM orcamento_versoes v
  UNION ALL SELECT 'apr', to_jsonb(a) FROM orcamento_aprovacoes a UNION ALL SELECT 'os', to_jsonb(s) FROM ordens_servico s;

\echo '== aplica a migração'
\i supabase/migrations/20261222150000_os_so_do_conteudo_aprovado.sql
DO $$ BEGIN
  IF EXISTS (SELECT t, j FROM antes EXCEPT (SELECT 'orc', to_jsonb(o) FROM orcamentos o UNION ALL SELECT 'ver', to_jsonb(v) FROM orcamento_versoes v
     UNION ALL SELECT 'apr', to_jsonb(a) FROM orcamento_aprovacoes a UNION ALL SELECT 'os', to_jsonb(s) FROM ordens_servico s)) THEN RAISE EXCEPTION 'a migração mexeu em dado'; END IF;
  IF NOT (converter_orcamento_em_os(t_id(1)) ->> 'idempotent')::boolean OR t_os(1) <> 1 THEN RAISE EXCEPTION 'já convertido: não devolveu a mesma OS'; END IF;
  UPDATE orcamentos SET observacao_interna = 'x' WHERE id = t_id(1);
  RAISE NOTICE 'OK registros antigos: nada mudou; o já convertido devolve a mesma OS e continua editável';
END $$;

\echo '== 1. conteúdo igual converte, e converter de novo não cria outra OS'
SELECT t_novo(2);
SELECT t_converte(2, 'conteúdo igual converte');
DO $$ BEGIN
  IF (converter_orcamento_em_os(t_id(2)) ->> 'idempotent') IS DISTINCT FROM 'true' OR t_os(2) <> 1 THEN RAISE EXCEPTION 'OS duplicada'; END IF;
  IF (SELECT count(*) FROM contas_receber WHERE orcamento_id = t_id(2)) <> 1 THEN RAISE EXCEPTION 'conta duplicada'; END IF;
  RAISE NOTICE 'OK segunda conversão devolve a mesma OS';
END $$;

\echo '== 2. mudou com o mesmo total: recusa'
SELECT t_novo(3);
DELETE FROM orcamento_itens WHERE id = t_id(32);
INSERT INTO orcamento_itens (id, orcamento_id, descricao, quantidade, valor_unitario, custo_unitario, valor_total, ordem) VALUES (t_id(33), t_id(3), 'Placa', 1, 100, 10, 100, 2);
SELECT t_recusa(3, 'Os itens deste orçamento mudaram depois da aprovação (1 item novo, 1 item tirado). O total é o mesmo%versão 1.%Pedir nova aprovação ao cliente%', 'item trocado');
SELECT t_novo(4); UPDATE orcamento_itens SET quantidade = 4, valor_unitario = 25 WHERE id = t_id(42);
SELECT t_recusa(4, '%(1 item alterado)%', 'quantidade');
SELECT t_novo(5); UPDATE orcamento_itens SET largura = 3 WHERE id = t_id(51);
SELECT t_recusa(5, '%(1 item alterado)%', 'medida');
SELECT t_novo(6); UPDATE orcamento_itens SET valor_unitario = 150, valor_total = 150 WHERE id = t_id(61);
UPDATE orcamento_itens SET valor_unitario = 75, valor_total = 150 WHERE id = t_id(62);
SELECT t_recusa(6, '%(2 itens alterados)%', 'valores redistribuídos');
SELECT t_novo(7); UPDATE orcamentos SET valor_total = 280 WHERE id = t_id(7);
SELECT t_recusa(7, 'O orçamento mudou depois de aprovado: o cliente aprovou R$ 300%hoje está R$ 280%', 'total');

\echo '== 3. nova aprovação libera; enquanto o cliente não responde, não converte'
SELECT pedir_nova_aprovacao_do_orcamento(t_id(3)) ->> 'versao_nova';
SELECT t_recusa(3, 'Orçamento sem versão aprovada', 'aguardando a nova aprovação');
SELECT aprovar_orcamento(t_id(3), NULL, 'ok de novo') ->> 'numero_versao';
SELECT t_converte(3, 'nova aprovação pela equipe libera');
DO $$ BEGIN
  IF (SELECT array_agg(descricao ORDER BY ordem) FROM itens_os i JOIN ordens_servico s ON s.id = i.os_id WHERE s.orcamento_id = t_id(3)) <> ARRAY['Lona', 'Placa'] THEN
    RAISE EXCEPTION 'a OS não tem os itens aprovados'; END IF;
  IF (SELECT count(*) FROM orcamento_aprovacoes WHERE orcamento_id = t_id(3)) <> 2 THEN RAISE EXCEPTION 'histórico de aprovações'; END IF;
END $$;
SELECT pedir_nova_aprovacao_do_orcamento(t_id(5)) ->> 'versao_nova';
SELECT responder_orcamento_publico('token-publico-5', 'aprovado', 'Cliente Teste', NULL, '10.0.0.1') ->> 'codigo';
SELECT t_converte(5, 'nova aprovação pelo link libera');

\echo '== 4. o que não é mudança de conteúdo não trava'
SELECT t_novo(8);
UPDATE orcamento_itens SET ordem = 3 - ordem WHERE orcamento_id = t_id(8);
UPDATE orcamento_itens SET custo_unitario = 60, arquivo_id = gen_random_uuid() WHERE id = t_id(81);
UPDATE orcamentos SET condicao_pagamento = '{"forma":"cartao","modelo":"metade_metade","parcelas":1}', prazo = current_date + 5 WHERE id = t_id(8);
SELECT t_converte(8, 'ordem, custo, arte, forma de pagamento e prazo não travam');
-- ordem E medida: trava
SELECT t_novo(9); UPDATE orcamento_itens SET ordem = 3 - ordem, altura = 2 WHERE orcamento_id = t_id(9);
SELECT t_recusa(9, '%itens alterados%', 'ordem junto com medida');

\echo '== 5. versão antiga que só guardou o total: confere o total, como antes'
SELECT t_novo(10);
UPDATE orcamento_versoes SET snapshot = '{"hash":"r","retroativa":true,"itens":[],"orcamento":{"valor_total":300}}' WHERE orcamento_id = t_id(10);
SELECT t_converte(10, 'retrato antigo sem itens');

\echo '== 6. as outras portas'
SELECT t_novo(11); UPDATE orcamento_itens SET largura = 9 WHERE id = t_id(111);
DO $$ BEGIN
  BEGIN UPDATE orcamentos SET os_id = gen_random_uuid() WHERE id = t_id(11); RAISE EXCEPTION 'aceitou';
  EXCEPTION WHEN raise_exception THEN IF SQLERRM NOT LIKE 'Os itens deste orçamento mudaram%' THEN RAISE; END IF; RAISE NOTICE 'OK UPDATE direto de os_id recusado'; END;
  -- ponteiro apagado ou apontando para versão sem aprovação não passa
  UPDATE orcamentos SET versao_aprovada_id = NULL WHERE id = t_id(11);
  PERFORM t_recusa(11, 'Este orçamento não tem uma aprovação%', 'ponteiro apagado');
  UPDATE orcamentos SET versao_aprovada_id = (SELECT versao_aprovada_id FROM orcamentos WHERE id = t_id(2)) WHERE id = t_id(11);
  PERFORM t_recusa(11, 'Este orçamento não tem uma aprovação%', 'versão de outro orçamento');
END $$;
-- 3D antigo: nunca aprovado segue como era; aprovado e com preço diferente é recusado
INSERT INTO orcamentos (id, numero, titulo, cliente_id, valor_total) VALUES (t_id(12), 12, 'Peça', '00000000-0000-0000-0000-0000000000c1', 80), (t_id(13), 13, 'Peça', '00000000-0000-0000-0000-0000000000c1', 80);
INSERT INTO orcamentos_3d (id, orcamento_id, cliente_id, titulo, quantidade, preco_comercial) VALUES
  (t_id(912), t_id(12), '00000000-0000-0000-0000-0000000000c1', 'Peça', 1, 80), (t_id(913), t_id(13), '00000000-0000-0000-0000-0000000000c1', 'Peça', 1, 80);
SELECT t_converte(12, '3D antigo sem aprovação registrada segue como era');
UPDATE orcamentos SET status = 'enviado', enviado_em = now() WHERE id = t_id(13);
SELECT aprovar_orcamento(t_id(13), NULL, 'ok') ->> 'numero_versao';
UPDATE orcamentos SET valor_total = 95 WHERE id = t_id(13);
SELECT t_recusa(13, 'O orçamento mudou depois de aprovado%', '3D aprovado com outro valor');
UPDATE orcamentos SET valor_total = 80 WHERE id = t_id(13);
SELECT t_converte(13, '3D aprovado e igual converte');

-- para a corrida entre duas conversões (rodar.sh) e o desfazer
SELECT t_novo(14); SELECT t_novo(15);

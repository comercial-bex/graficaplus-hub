-- O trabalho que já estava importado (e confirmado) ANTES da migração: não pode gerar nada depois.
CREATE FUNCTION u(n int) RETURNS uuid LANGUAGE sql IMMUTABLE AS $$ SELECT ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid $$;
CREATE FUNCTION confere(p_nome text, p_ok boolean) RETURNS void LANGUAGE plpgsql AS $$ BEGIN IF p_ok IS NOT TRUE THEN RAISE EXCEPTION 'FALHOU: %', p_nome; END IF; RAISE INFO 'OK %', p_nome; END $$;
CREATE FUNCTION recusa(p_nome text, p_sql text, p_trecho text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE p_sql; EXCEPTION WHEN OTHERS THEN
    IF position(p_trecho in SQLERRM) = 0 THEN RAISE EXCEPTION 'FALHOU: % (erro inesperado: %)', p_nome, SQLERRM; END IF;
    RAISE INFO 'OK % (%)', p_nome, SQLERRM; RETURN;
  END;
  RAISE EXCEPTION 'FALHOU: % (não recusou)', p_nome;
END $$;
-- 1 = pode tudo; 2 = vendedora (confirma Pix, não vê o caixa); 3 = operador.
INSERT INTO perfis SELECT u(1), p FROM unnest(ARRAY['os.status.override','pagamentos.confirm','financeiro.read','estoque.exit','estoque.reverse','producao.finish']) p;
INSERT INTO perfis VALUES (u(2), 'pagamentos.confirm'), (u(3), 'producao.finish');
SELECT set_config('t.uid', u(1)::text, false) \g /dev/null
INSERT INTO materiais (id, nome, unidade, largura_bobina_m) VALUES (u(10), 'Lona', 'm²', 1.6), (u(11), 'Tinta', 'ml', NULL);
INSERT INTO material_lotes (material_id, quantidade, unidade, custo_unitario_snapshot) VALUES (u(10), 10, 'm²', 20), (u(11), 100, 'ml', 0.5);
INSERT INTO maquinas VALUES (u(20), 'Plotter', 'plotter_impressao', 'Impressão', 60, 14, 10);
INSERT INTO ordens_servico (id, numero, status) SELECT u(100 + n), n, 'aguardando_producao' FROM generate_series(1, 9) n;
INSERT INTO orcamentos (id, numero, titulo, status, os_id) SELECT u(200 + n), n, 'Orçamento ' || n, 'convertido', u(100 + n) FROM generate_series(1, 9) n;
INSERT INTO orcamento_itens SELECT u(300 + n), u(200 + n), 'Banner' FROM generate_series(1, 9) n;
INSERT INTO itens_os SELECT u(400 + n), u(100 + n), u(300 + n), 1 FROM generate_series(1, 9) n;
INSERT INTO os_materiais_previstos (os_id, os_item_id, material_id, quantidade, unidade) SELECT u(100 + n), u(400 + n), u(10), 2, 'm²' FROM generate_series(1, 4) n;
INSERT INTO os_materiais_previstos (os_id, os_item_id, material_id, quantidade, unidade) SELECT u(100 + n), u(400 + n), u(11), 20, 'ml' FROM generate_series(1, 4) n;
CREATE FUNCTION job(p_id int, p_quando timestamptz, p_status text DEFAULT 'concluido', p_area numeric DEFAULT 1.5, p_filho boolean DEFAULT false, p_pai text DEFAULT NULL) RETURNS void LANGUAGE sql AS $$
  INSERT INTO rip_jobs (id, chave_externa, maquina_id, nome_job, status_flexi, largura_cm, altura_cm, copias, area_m2, impresso_em, aninhado, pai_chave)
  VALUES (u(p_id), 'k' || p_id, u(20), 'job ' || p_id, p_status, 100, 150, 1, p_area, p_quando, p_filho, p_pai) $$;
SELECT job(500, now() - interval '30 days') \g /dev/null
SELECT rip_decidir_vinculo(u(1), u(500), 'confirmar', u(301), NULL) \g /dev/null

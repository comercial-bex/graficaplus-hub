-- APLICADA no banco vivo em 24/12/2026, 15:20 (Belém), com conferência na mesma transação. Pode rodar de novo.
-- Cadastro de produtos: custo que não fica para trás, kit por peça e fórmula que chega ao estoque (24/12/2026).
-- Harison: "Principalmente a parte de onde os produtos são cadastrados com todas as suas fórmulas e estruturação.
-- Veja se está válido, se precisa melhorar algo." Nenhum preço de venda muda aqui.
SET LOCAL lock_timeout = '3s';

-- 1. Kit por peça (bastão e corda) entra UMA vez por banner, e não uma vez por m² -----------------------------------
DO $mig$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.custo_cheio_do_produto(uuid)'::regprocedure);
  n := replace(d, 'v_material numeric := 0; v_sem_custo int := 0;', 'v_material numeric := 0; v_por_peca numeric := 0; v_sem_custo int := 0;');
  n := replace(n,
$a$  SELECT COALESCE(sum(pm.quantidade_por_unidade * COALESCE(mt.custo_medio, mt.custo_unitario, 0)), 0),
         count(*) FILTER (WHERE COALESCE(mt.custo_medio, mt.custo_unitario, 0) <= 0)
    INTO v_material, v_sem_custo$a$,
$b$  SELECT COALESCE(sum(pm.quantidade_por_unidade * COALESCE(mt.custo_medio, mt.custo_unitario, 0)), 0),
         count(*) FILTER (WHERE COALESCE(mt.custo_medio, mt.custo_unitario, 0) <= 0),
         COALESCE(sum(pm.quantidade_por_unidade * COALESCE(mt.custo_medio, mt.custo_unitario, 0))
                    FILTER (WHERE pm.por_peca AND lower(replace(COALESCE(p.unidade, ''), '²', '2')) = 'm2'), 0)
    INTO v_material, v_sem_custo, v_por_peca$b$);
  n := replace(n, $a$    'custo_perdas', round(v_perdas, 4),$a$,
$b$    'custo_perdas', round(v_perdas, 4),
    'material_por_peca', round(v_por_peca, 4),
    'custo_por_peca', round(v_por_peca / v_div, 4),$b$);
  IF position('v_por_peca numeric := 0' in n) = 0 OR position('INTO v_material, v_sem_custo, v_por_peca' in n) = 0 OR position('custo_por_peca' in n) = 0 THEN RAISE EXCEPTION 'custo_cheio_do_produto não é a versão esperada'; END IF;
  EXECUTE n;

  d := pg_get_functiondef('public.desconto_avaliar(uuid,numeric,numeric,numeric)'::regprocedure);
  n := replace(d,
$a$            THEN r.area_cobrada
          ELSE v_q END;$a$,
$b$            THEN r.area_cobrada
          ELSE v_q END;
        -- O kit por peça (bastão e corda) é um por banner, qualquer que seja a área.
        IF lower(btrim(COALESCE(r.unidade_do_produto, ''))) IN ('m2', 'm²') AND COALESCE(r.area_cobrada, 0) > 0 THEN
          v_c := v_c + COALESCE((v_cc ->> 'custo_por_peca')::numeric, 0) * (v_q - r.area_cobrada);
        END IF;$b$);
  IF n = d THEN RAISE EXCEPTION 'desconto_avaliar não é a versão esperada'; END IF;
  EXECUTE n;

  d := pg_get_functiondef('public.tg_orcamento_item_custo_do_produto()'::regprocedure);
  n := replace(d, $a$  v_calc numeric;$a$, $b$  v_calc numeric;
  v_kit numeric := 0;$b$);
  n := replace(n,
$a$    v_calc := round(CASE WHEN v_por_area THEN v_custo * v_area ELSE v_custo END, 2);$a$,
$b$    IF v_por_area THEN
      v_kit := LEAST(public.material_por_peca_do_produto(NEW.produto_id), v_custo);
    END IF;
    v_calc := round(CASE WHEN v_por_area THEN (v_custo - v_kit) * v_area + v_kit ELSE v_custo END, 2);$b$);
  IF position('v_kit numeric := 0' in n) = 0 OR position('v_kit := LEAST(' in n) = 0 OR position('+ v_kit ELSE' in n) = 0 THEN RAISE EXCEPTION 'tg_orcamento_item_custo_do_produto não é a versão esperada'; END IF;
  EXECUTE n;

  d := pg_get_functiondef('public.tg_item_os_custo_do_produto()'::regprocedure);
  n := replace(d, $a$    NEW.custo_unitario := round(v_custo * v_area_peca, 2);$a$,
$b$    NEW.custo_unitario := round(
      (v_custo - LEAST(public.material_por_peca_do_produto(NEW.produto_id), v_custo)) * v_area_peca
      + LEAST(public.material_por_peca_do_produto(NEW.produto_id), v_custo), 2);$b$);
  IF n = d THEN RAISE EXCEPTION 'tg_item_os_custo_do_produto não é a versão esperada'; END IF;
  EXECUTE n;
END $mig$;

-- Quanto do custo de um produto por m² é por PEÇA. Zero em produto que não é por m².
CREATE OR REPLACE FUNCTION public.material_por_peca_do_produto(p_produto_id uuid)
RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
  SELECT COALESCE(sum(pm.quantidade_por_unidade * COALESCE(m.custo_medio, m.custo_unitario, 0)), 0)
    FROM public.produto_materiais pm
    JOIN public.materiais m ON m.id = pm.material_id
    JOIN public.produtos p ON p.id = pm.produto_id
   WHERE pm.produto_id = p_produto_id AND pm.por_peca
     AND lower(replace(COALESCE(p.unidade, ''), '²', '2')) = 'm2'
$f$;
REVOKE ALL ON FUNCTION public.material_por_peca_do_produto(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.material_por_peca_do_produto(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.custo_de_producao_do_produto(p_produto_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_c jsonb; v_taxa numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_see_financials(auth.uid()) THEN
    RAISE EXCEPTION 'Seu perfil não vê custo.' USING ERRCODE = '42501';
  END IF;
  v_c := public.custo_cheio_do_produto(p_produto_id);
  SELECT LEAST(GREATEST((COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
                       + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100, 0), 0.99)
    INTO v_taxa FROM public.custos_tabela ct WHERE ct.ativo;
  RETURN jsonb_build_object('custo_producao', (v_c ->> 'custo_producao')::numeric, 'taxa', COALESCE(v_taxa, 0),
    'custo_por_peca', (v_c ->> 'custo_por_peca')::numeric, 'material_por_peca', (v_c ->> 'material_por_peca')::numeric);
END $f$;

-- 2. O custo de produção de todos, para a lista e a pasta mostrarem a margem de verdade -------------------------------
CREATE OR REPLACE FUNCTION public.custos_de_producao_dos_produtos()
RETURNS TABLE(produto_id uuid, custo_producao numeric, taxa numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_taxa numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_see_financials(auth.uid()) THEN
    RAISE EXCEPTION 'Seu perfil não vê custo.' USING ERRCODE = '42501';
  END IF;
  SELECT LEAST(GREATEST((COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
                       + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100, 0), 0.99)
    INTO v_taxa FROM public.custos_tabela ct WHERE ct.ativo;
  RETURN QUERY
    SELECT p.id, (public.custo_cheio_do_produto(p.id) ->> 'custo_producao')::numeric, COALESCE(v_taxa, 0)
      FROM public.produtos p;
END $f$;
REVOKE ALL ON FUNCTION public.custos_de_producao_dos_produtos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.custos_de_producao_dos_produtos() TO authenticated, service_role;

-- 3. Produto com ficha completa: o custo é a soma da ficha. A tela aberta com o valor velho não grava mais por cima. ---
CREATE OR REPLACE FUNCTION public.tg_custo_segue_a_ficha()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_custo numeric; v_sem_custo integer;
BEGIN
  SELECT sum(pm.quantidade_por_unidade * COALESCE(m.custo_medio, m.custo_unitario, 0)),
         count(*) FILTER (WHERE COALESCE(m.custo_medio, m.custo_unitario, 0) <= 0)
    INTO v_custo, v_sem_custo
    FROM public.produto_materiais pm JOIN public.materiais m ON m.id = pm.material_id
   WHERE pm.produto_id = NEW.id;
  IF v_custo IS NOT NULL AND v_sem_custo = 0 THEN NEW.custo_medio := round(v_custo, 2); END IF;
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION public.tg_custo_segue_a_ficha() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS tg_custo_segue_a_ficha ON public.produtos;
CREATE TRIGGER tg_custo_segue_a_ficha BEFORE UPDATE OF custo_medio ON public.produtos
  FOR EACH ROW EXECUTE FUNCTION public.tg_custo_segue_a_ficha();

-- A composição mostrada na pasta era sobrescrita pelo custo antigo do formulário (o vinil recortado mostrava R$ 21,49
-- de material, com R$ 7,24 na ficha). Agora ela é sempre refeita pela conta do custo.
CREATE OR REPLACE FUNCTION public.tg_sync_produto_precificacao()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  IF NEW.preco_base IS NULL THEN RETURN NEW; END IF;
  INSERT INTO public.produto_precificacao (produto_id, nome, unidade, quantidade_base, custo_material, margem_percentual, preco_calculado, updated_at)
  VALUES (NEW.id, 'Preço base', NEW.unidade, 1, COALESCE(NEW.custo_medio,0), COALESCE(NEW.margem_sugerida, NEW.margem_minima, 0), NEW.preco_base, now())
  ON CONFLICT (produto_id, nome) DO UPDATE
    SET unidade = EXCLUDED.unidade,
        margem_percentual = EXCLUDED.margem_percentual,
        preco_calculado = EXCLUDED.preco_calculado,
        updated_at = now();
  PERFORM public.sincronizar_precificacao_do_produto(NEW.id);
  RETURN NEW;
END $f$;
REVOKE ALL ON FUNCTION public.tg_sync_produto_precificacao() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tg_produto_composicao ON public.produtos;
CREATE TRIGGER tg_produto_composicao
  AFTER INSERT OR UPDATE OF tempo_producao_min, maquina_padrao_id, custo_medio, unidade, tipo ON public.produtos
  FOR EACH ROW EXECUTE FUNCTION public.tg_produto_recalcula_composicao();

-- 4. Serviço de acabamento: o custo do produto acompanha o do acabamento ligado a ele ---------------------------------
CREATE OR REPLACE FUNCTION public.recalcular_custo_dos_servicos()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE r record; v_c jsonb; v_custo numeric; v_n integer := 0;
BEGIN
  FOR r IN
    SELECT a.id AS acabamento, p.id AS produto,
           CASE WHEN a.base = 'min' AND lower(p.unidade) IN ('hora', 'h') THEN 60
                WHEN a.base = 'metro_linear' AND lower(p.unidade) = 'm' THEN 1
                WHEN a.base = 'un' AND lower(p.unidade) = 'un' THEN 1
                WHEN a.base = 'm2' AND lower(replace(p.unidade, '²', '2')) = 'm2' THEN 1 END AS fator
      FROM public.acabamentos a JOIN public.produtos p ON p.id = a.produto_servico_id
     WHERE a.ativo AND p.ativo AND p.tipo::text = 'servico'
       AND NOT EXISTS (SELECT 1 FROM public.produto_materiais pm WHERE pm.produto_id = p.id)
  LOOP
    CONTINUE WHEN r.fator IS NULL;
    v_c := public.custo_do_acabamento_interno(r.acabamento);
    -- Custo com falta (máquina sem hora, material sem compra) seria menor que o verdadeiro: não troca.
    CONTINUE WHEN NOT (v_c ->> 'completo')::boolean;
    v_custo := round((v_c ->> 'custo_total')::numeric * r.fator, 2);
    UPDATE public.produtos SET custo_medio = v_custo
     WHERE id = r.produto AND v_custo > 0 AND custo_medio IS DISTINCT FROM v_custo;
    IF FOUND THEN v_n := v_n + 1; END IF;
  END LOOP;
  RETURN v_n;
END $f$;
REVOKE ALL ON FUNCTION public.recalcular_custo_dos_servicos() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recalcular_custo_dos_servicos() TO service_role;

CREATE OR REPLACE FUNCTION public.tg_recalcula_custo_dos_servicos()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
  BEGIN
    PERFORM public.recalcular_custo_dos_servicos();
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Não deu para refazer o custo dos serviços: %', SQLERRM;
  END;
  RETURN NULL;
END $f$;
REVOKE ALL ON FUNCTION public.tg_recalcula_custo_dos_servicos() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS tg_servicos_seguem_acabamento ON public.acabamentos;
CREATE TRIGGER tg_servicos_seguem_acabamento AFTER INSERT OR UPDATE ON public.acabamentos
  FOR EACH STATEMENT EXECUTE FUNCTION public.tg_recalcula_custo_dos_servicos();
DROP TRIGGER IF EXISTS tg_servicos_seguem_parametros ON public.custos_tabela;
CREATE TRIGGER tg_servicos_seguem_parametros AFTER INSERT OR DELETE OR UPDATE OF valor, ativo ON public.custos_tabela
  FOR EACH STATEMENT EXECUTE FUNCTION public.tg_recalcula_custo_dos_servicos();
DROP TRIGGER IF EXISTS tg_servicos_seguem_maquina ON public.maquinas;
CREATE TRIGGER tg_servicos_seguem_maquina AFTER UPDATE OF custo_hora, potencia_kw ON public.maquinas
  FOR EACH STATEMENT EXECUTE FUNCTION public.tg_recalcula_custo_dos_servicos();
DROP TRIGGER IF EXISTS tg_servicos_seguem_mao_de_obra ON public.custos_mao_de_obra;
CREATE TRIGGER tg_servicos_seguem_mao_de_obra AFTER INSERT OR DELETE OR UPDATE ON public.custos_mao_de_obra
  FOR EACH STATEMENT EXECUTE FUNCTION public.tg_recalcula_custo_dos_servicos();
DROP TRIGGER IF EXISTS tg_servicos_seguem_material ON public.materiais;
CREATE TRIGGER tg_servicos_seguem_material AFTER UPDATE OF custo_medio, custo_unitario ON public.materiais
  FOR EACH STATEMENT EXECUTE FUNCTION public.tg_recalcula_custo_dos_servicos();

-- 5. Material calculado por fórmula também vira material previsto da OS, com reserva e baixa ---------------------------
CREATE OR REPLACE FUNCTION public.gerar_materiais_previstos_os(p_os_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_count integer;
BEGIN
  INSERT INTO public.os_materiais_previstos (os_id, os_item_id, material_id, quantidade, unidade, custo_unitario_previsto)
  SELECT u.os_id, u.item_id, u.material_id, sum(u.quantidade), m.unidade, m.custo_unitario
  FROM (
    SELECT i.os_id, i.id AS item_id, pm.material_id,
           pm.quantidade_por_unidade * CASE WHEN pm.por_peca THEN greatest(coalesce(i.quantidade, 1), 1)
                                            ELSE public.base_de_consumo_item(i.area_cobrada, i.quantidade) END AS quantidade
      FROM public.itens_os i
      JOIN public.produto_materiais pm ON pm.produto_id = i.produto_id
     WHERE i.os_id = p_os_id
    UNION ALL
    -- A fórmula guarda a quantidade POR PEÇA no item do orçamento.
    SELECT i.os_id, i.id, (e ->> 'material_id')::uuid,
           (e ->> 'quantidade')::numeric * greatest(coalesce(i.quantidade, 1), 1)
      FROM public.itens_os i
      JOIN public.orcamento_itens oi ON oi.id = i.orcamento_item_id
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(oi.materiais_por_formula) = 'array' THEN oi.materiais_por_formula ELSE '[]'::jsonb END) e
     WHERE i.os_id = p_os_id
       AND (e ->> 'material_id') ~ '^[0-9a-fA-F-]{36}$' AND COALESCE((e ->> 'quantidade')::numeric, 0) > 0
  ) u
  JOIN public.materiais m ON m.id = u.material_id
  WHERE NOT EXISTS (
      SELECT 1 FROM public.os_materiais_previstos p
      WHERE p.os_item_id = u.item_id AND p.material_id = u.material_id
    )
  GROUP BY u.os_id, u.item_id, u.material_id, m.unidade, m.custo_unitario;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END $f$;

-- 6. Faixa de quantidade vencida ou que ainda não começou não dá preço -------------------------------------------------
DO $mig$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.preco_da_faixa_interno(uuid,integer)'::regprocedure);
  n := replace(d, 'where f.produto_id = p_produto_id',
    'where f.produto_id = p_produto_id
      and (f.vigencia_inicio is null or f.vigencia_inicio <= public.hoje_br())
      and (f.vigencia_fim is null or f.vigencia_fim >= public.hoje_br())');
  IF n = d THEN RAISE EXCEPTION 'preco_da_faixa_interno não é a versão esperada'; END IF;
  EXECUTE n;
END $mig$;

-- 7. Duplicar produto leva a ficha inteira. Roda com a permissão de quem chama: a RLS decide. --------------------------
CREATE OR REPLACE FUNCTION public.copiar_pasta_do_produto(p_origem uuid, p_destino uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $f$
BEGIN
  IF p_origem IS NULL OR p_destino IS NULL OR p_origem = p_destino THEN
    RAISE EXCEPTION 'Informe o produto de origem e o de destino.';
  END IF;
  INSERT INTO public.produto_ficha (produto_id, subfamilia, largura_padrao_m, altura_padrao_m, copias_padrao, ncm, cst_ipi,
      ipi_percentual, gera_comissao, disponivel_pdv, prazo_producao_dias, ia_habilitado, ia_personalidade, ia_como_medir, ia_perguntas)
    SELECT p_destino, subfamilia, largura_padrao_m, altura_padrao_m, copias_padrao, ncm, cst_ipi,
      ipi_percentual, gera_comissao, disponivel_pdv, prazo_producao_dias, false, ia_personalidade, ia_como_medir, ia_perguntas
      FROM public.produto_ficha WHERE produto_id = p_origem
    ON CONFLICT (produto_id) DO NOTHING;
  INSERT INTO public.produto_processos (produto_id, processo_id, ordem)
    SELECT p_destino, processo_id, ordem FROM public.produto_processos WHERE produto_id = p_origem;
  INSERT INTO public.produto_formulas (produto_id, material_id, descricao, script, ordem)
    SELECT p_destino, material_id, descricao, script, ordem FROM public.produto_formulas WHERE produto_id = p_origem;
  INSERT INTO public.produto_perguntas (produto_id, pergunta, descricao, obrigatoria, tipo_resposta, respostas, acoes, ordem,
      resposta_padrao, nao_perguntar, ia_modo, ia_resposta, ia_instrucao, finalidade)
    SELECT p_destino, pergunta, descricao, obrigatoria, tipo_resposta, respostas, acoes, ordem,
      resposta_padrao, nao_perguntar, ia_modo, ia_resposta, ia_instrucao, finalidade
      FROM public.produto_perguntas WHERE produto_id = p_origem;
  INSERT INTO public.produto_tamanhos (produto_id, nome, largura, altura, padrao, ordem, quando_usar)
    SELECT p_destino, nome, largura, altura, padrao, ordem, quando_usar FROM public.produto_tamanhos WHERE produto_id = p_origem;
  INSERT INTO public.produto_acabamentos (produto_id, acabamento_id, obrigatorio, padrao)
    SELECT p_destino, acabamento_id, obrigatorio, padrao FROM public.produto_acabamentos WHERE produto_id = p_origem;
  INSERT INTO public.produto_terceirizados (produto_id, descricao, fornecedor_id, valor, base, observacao, ordem)
    SELECT p_destino, descricao, fornecedor_id, valor, base, observacao, ordem FROM public.produto_terceirizados WHERE produto_id = p_origem;
  -- A ficha de material por último: é ela que refaz o custo.
  INSERT INTO public.produto_materiais (produto_id, material_id, quantidade_por_unidade, observacao, por_peca)
    SELECT p_destino, material_id, quantidade_por_unidade, observacao, por_peca FROM public.produto_materiais WHERE produto_id = p_origem;
END $f$;
REVOKE ALL ON FUNCTION public.copiar_pasta_do_produto(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.copiar_pasta_do_produto(uuid, uuid) TO authenticated, service_role;

-- 8. O banco recusa número impossível, venha de que tela vier ----------------------------------------------------------
ALTER TABLE public.produtos DROP CONSTRAINT IF EXISTS produtos_numeros_possiveis;
ALTER TABLE public.produtos ADD CONSTRAINT produtos_numeros_possiveis CHECK (
  COALESCE(preco_base, 0) >= 0 AND COALESCE(custo_medio, 0) >= 0 AND COALESCE(preco_parceiro, 0) >= 0
  AND COALESCE(margem_minima, 0) >= 0 AND COALESCE(margem_minima, 0) < 95 AND COALESCE(tempo_producao_min, 0) >= 0);
ALTER TABLE public.produto_materiais DROP CONSTRAINT IF EXISTS produto_materiais_quantidade_positiva;
ALTER TABLE public.produto_materiais ADD CONSTRAINT produto_materiais_quantidade_positiva CHECK (quantidade_por_unidade > 0);

-- 9. Dados -------------------------------------------------------------------------------------------------------------
-- Certificado A4: a folha era uma fórmula de valor fixo (1). Vira ficha de material, que entra no custo e no preço mínimo.
-- A OS aberta com certificado recebe antes a folha pela fórmula do item, para a ficha nova não somar outra.
SELECT public.gerar_materiais_previstos_os(i.os_id)
  FROM public.itens_os i
  JOIN public.ordens_servico os ON os.id = i.os_id
  JOIN public.orcamento_itens oi ON oi.id = i.orcamento_item_id
 WHERE os.status::text NOT IN ('concluido', 'faturado', 'cancelado')
   AND jsonb_typeof(oi.materiais_por_formula) = 'array' AND jsonb_array_length(oi.materiais_por_formula) > 0;
INSERT INTO public.produto_materiais (produto_id, material_id, quantidade_por_unidade, observacao)
  SELECT f.produto_id, f.material_id, 1, 'Uma folha por certificado (era fórmula até 24/12/2026)'
    FROM public.produto_formulas f WHERE btrim(f.script) = '1'
  ON CONFLICT (produto_id, material_id) DO NOTHING;
DELETE FROM public.produto_formulas f WHERE btrim(f.script) = '1'
   AND EXISTS (SELECT 1 FROM public.produto_materiais pm WHERE pm.produto_id = f.produto_id AND pm.material_id = f.material_id);

SELECT public.recalcular_custo_dos_servicos();
SELECT public.sincronizar_precificacao_do_produto(id) FROM public.produtos;

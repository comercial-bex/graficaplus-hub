-- APLICADA no banco vivo em 23/12/2026, a pedido do dono, pela consulta da Lovable (não está em drizzle/migrations).
-- Um custo só para margem, desconto e preço mínimo (23/12/2026). Pedido do dono depois do diagnóstico de fórmulas.
--
-- 1) produto_custo_real: a margem líquida passa a ser 1 - taxa - custo de produção / preço. A conta antiga usava
--    custo real / preço, e o custo real já é o preço de empate: a taxa entrava sobre o empate, não sobre o preço, e
--    a margem aparecia de 2 a 6 pontos maior. O aviso do preço de parceiro usa a mesma conta.
--    A regra de três deixa de valer para serviço com custo digitado (mão de obra não é material).
-- 2) _preco_proposta_numeros: a mesma margem na tela de propostas de preço.
-- 3) desconto_avaliar: usa o custo de produção do produto, o mesmo do preço mínimo; custo calculado em outra tela
--    (3D, troféu, catálogo) vale como está; a taxa de expresso não conta como item sem custo.
-- 4) custo_de_producao_do_produto: leitura para a margem do item na tela, só para quem vê o financeiro.
-- 5) Fichas: tinta que faltava em cinco produtos impressos e custo do cadastro igual à ficha em dois.
-- NENHUM preço muda e nenhuma mensagem sai.
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $guarda$
DECLARE v_h text;
BEGIN
  SELECT md5(prosrc) INTO v_h FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'desconto_avaliar';
  IF v_h IS DISTINCT FROM '292c1017cd5b43d4372a1333f7858fe9' THEN
    RAISE EXCEPTION 'desconto_avaliar mudou no banco (md5 %). Releia a definição viva antes de trocar.', v_h;
  END IF;
  SELECT md5(prosrc) INTO v_h FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = '_preco_proposta_numeros';
  IF v_h IS DISTINCT FROM '3ca6c1d5510e46e724ebf0273762f208' THEN
    RAISE EXCEPTION '_preco_proposta_numeros mudou no banco (md5 %). Releia a definição viva antes de trocar.', v_h;
  END IF;
  SELECT md5(prosrc) INTO v_h FROM pg_proc WHERE pronamespace = 'public'::regnamespace AND proname = 'custo_cheio_do_produto';
  IF v_h IS DISTINCT FROM 'a67875ec0aaaa9e94bc771b156175090' THEN
    RAISE EXCEPTION 'custo_cheio_do_produto mudou no banco (md5 %). Releia a definição viva antes de trocar.', v_h;
  END IF;
END $guarda$;

-- 1) ------------------------------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.produto_custo_real WITH (security_invoker = true) AS
WITH taxa AS (
  SELECT LEAST(GREATEST((COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
                       + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100, 0), 0.99) AS t,
         LEAST(GREATEST(COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'multiplicador_regra_de_tres'), 3), 1), 10) AS mult
    FROM public.custos_tabela ct WHERE ct.ativo
), base AS (
  SELECT p.id AS produto_id, p.nome, COALESCE(p.familia, p.categoria::text) AS familia,
         pr.preco_base AS preco_balcao, pr.preco_parceiro,
         COALESCE(NULLIF(p.margem_minima, 0), 30) AS margem_minima,
         f.c, taxa.t, taxa.mult
    FROM public.produtos p
    JOIN public.produto_precos pr ON pr.produto_id = p.id
    CROSS JOIN taxa
    CROSS JOIN LATERAL (SELECT public.custo_cheio_do_produto(p.id) AS c) f
   WHERE p.ativo AND COALESCE(pr.preco_base, 0) > 0
), calc AS (
  SELECT b.*, round((b.c ->> 'custo_producao')::numeric, 2) AS custo_producao,
         round((b.c ->> 'custo_producao')::numeric / (1 - b.t), 2) AS custo_real,
         -- Serviço com custo digitado já traz mão de obra e rateio dentro do custo: a regra de três é só de material.
         CASE WHEN b.c ->> 'origem_material' LIKE 'custo digitado no cadastro (serviço%' THEN NULL
              ELSE b.mult * ((b.c ->> 'custo_material')::numeric + (b.c ->> 'custo_perdas')::numeric) END AS tres_x_cru,
         CASE WHEN 1 - b.margem_minima / 100.0 - b.t > 0
              THEN (b.c ->> 'custo_producao')::numeric / (1 - b.margem_minima / 100.0 - b.t) END AS piso_cru
    FROM base b
), preco AS (
  SELECT c.*,
         ceil(c.tres_x_cru * 100) / 100 AS tres_x_material,
         ceil(c.piso_cru * 100) / 100 AS piso_custo_producao
    FROM calc c
)
SELECT c.produto_id,
       c.nome,
       c.familia,
       c.preco_balcao,
       c.custo_producao,
       c.custo_real,
       CASE WHEN c.custo_real > 0 THEN round((1 - c.t - (c.c ->> 'custo_producao')::numeric / c.preco_balcao) * 100, 2) END AS margem_liquida_pct,
       CASE WHEN c.custo_real > 0 THEN round(c.preco_balcao / c.custo_real, 2) END AS vezes_o_custo,
       round(c.custo_real * 3, 2) AS preco_regra_de_tres,
       (c.c ->> 'sem_tinta')::boolean AS sem_tinta,
       (c.c ->> 'material_sem_custo')::boolean AS material_sem_custo,
       (c.c ->> 'sem_mao_de_obra')::boolean AS sem_mao_de_obra,
       (c.c ->> 'custo_incompleto')::boolean AS custo_incompleto,
       (c.c ->> 'velocidade_usada_m2_h')::numeric AS velocidade_usada_m2_h,
       (c.c ->> 'velocidade_nominal_m2_h')::numeric AS velocidade_nominal_m2_h,
       (c.c ->> 'tempo_presumido')::boolean AS tempo_presumido,
       (COALESCE(c.preco_parceiro, 0) > 0 AND c.custo_real > 0
         AND round(1 - c.t - (c.c ->> 'custo_producao')::numeric / c.preco_parceiro, 4) < c.margem_minima / 100.0) AS parceiro_abaixo_do_piso,
       round((c.c ->> 'custo_ocupacao')::numeric, 2) AS custo_ocupacao,
       c.tres_x_material,
       c.piso_custo_producao,
       CASE WHEN GREATEST(c.tres_x_material, COALESCE(c.piso_custo_producao, 0)) > 0
            THEN GREATEST(c.tres_x_material, COALESCE(c.piso_custo_producao, 0)) END AS preco_minimo_recomendado,
       CASE WHEN GREATEST(c.tres_x_material, COALESCE(c.piso_custo_producao, 0)) > 0
            THEN CASE WHEN COALESCE(c.tres_x_material, 0) >= COALESCE(c.piso_custo_producao, 0) THEN 'regra_de_3' ELSE 'piso_custo' END
       END AS trava_que_manda,
       (c.c ->> 'ocupacao_alvo_pct')::numeric AS ocupacao_alvo_pct,
       c.mult AS multiplicador_regra_de_tres
  FROM preco c;

-- 2) ------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._preco_proposta_numeros(p_produto_id uuid, p_preco_atual numeric, p_preco_proposto numeric)
RETURNS TABLE (custo numeric, piso numeric, margem_minima numeric, margem_atual numeric, margem_proposta numeric, base text)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = public AS $f$
DECLARE
  v_real record;
  v_prod public.produtos;
  v_taxa numeric;
BEGIN
  SELECT * INTO v_prod FROM public.produtos WHERE id = p_produto_id;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT r.custo_producao, r.custo_real, r.preco_minimo_recomendado
    INTO v_real
    FROM public.produto_custo_real r
   WHERE r.produto_id = p_produto_id;

  IF FOUND AND COALESCE(v_real.custo_real, 0) > 0 AND COALESCE(v_real.preco_minimo_recomendado, 0) > 0 THEN
    SELECT LEAST(GREATEST((COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
                         + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100, 0), 0.99)
      INTO v_taxa FROM public.custos_tabela ct WHERE ct.ativo;
    RETURN QUERY SELECT
      v_real.custo_producao,
      v_real.preco_minimo_recomendado,
      COALESCE(NULLIF(v_prod.margem_minima, 0), 30),
      CASE WHEN COALESCE(p_preco_atual, 0) > 0 THEN round((1 - v_taxa - v_real.custo_producao / p_preco_atual) * 100, 2) END,
      CASE WHEN COALESCE(p_preco_proposto, 0) > 0 THEN round((1 - v_taxa - v_real.custo_producao / p_preco_proposto) * 100, 2) END,
      'custo_real'::text;
    RETURN;
  END IF;

  RETURN QUERY SELECT
    v_prod.custo_medio,
    public._preco_piso(v_prod.custo_medio, v_prod.margem_minima),
    v_prod.margem_minima,
    public._preco_margem(p_preco_atual, v_prod.custo_medio),
    public._preco_margem(p_preco_proposto, v_prod.custo_medio),
    'material'::text;
END $f$;

-- 3) ------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.desconto_avaliar(p_orcamento_id uuid, p_subtotal numeric, p_desconto numeric, p_credito numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_sub numeric := GREATEST(COALESCE(p_subtotal, 0), 0);
  v_desc numeric := GREATEST(COALESCE(p_desconto, 0), 0);
  v_cred numeric := GREATEST(COALESCE(p_credito, 0), 0);
  v_taxa numeric;
  v_custo numeric := 0;
  v_minimo numeric := 0;
  v_piso numeric := 0;
  v_itens_com_custo integer := 0;
  v_sem_custo integer := 0;
  v_so_material integer := 0;
  v_impossivel integer := 0;
  v_total numeric;
  v_regra text;
  v_alcada text;
  v_max_vendedor numeric;
  v_ate_piso numeric;
  v_c numeric;
  v_m numeric;
  v_f numeric;
  v_q numeric;
  v_cc jsonb;
  v_parcial numeric := 0;
  r record;
BEGIN
  SELECT (COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
        + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100
    INTO v_taxa
    FROM public.custos_tabela ct
   WHERE ct.ativo;
  v_taxa := LEAST(GREATEST(COALESCE(v_taxa, 0), 0), 0.99);

  -- O custo do produto é o custo de PRODUÇÃO (custo_cheio_do_produto), o mesmo do preço mínimo: material, máquina,
  -- mão de obra, rateio, perdas e ocupação. Antes vinha de produto_custo_cheio, sem perdas nem ocupação, e o
  -- desconto liberado podia passar do preço mínimo que a própria casa recomenda (23/12/2026).
  FOR r IN
    SELECT item.valor_total, item.quantidade, item.custo_unitario, item.custo_previsto, item.area_cobrada, item.custo_formulas,
           item.origem_calculo, item.custo_origem, item.produto_id,
           p.unidade AS unidade_do_produto, p.margem_minima
      FROM public.orcamento_itens item
      LEFT JOIN public.produtos p ON p.id = item.produto_id
     WHERE item.orcamento_id = p_orcamento_id
  LOOP
    -- A taxa de expresso é preço sem custo próprio: não é "item sem custo".
    IF r.origem_calculo = 'taxa_prazo' THEN CONTINUE; END IF;

    v_c := NULL;
    v_q := GREATEST(COALESCE(r.quantidade, 1), 1);
    IF COALESCE(r.custo_previsto, 0) > 0 THEN
      v_c := r.custo_previsto;
    ELSIF (r.origem_calculo IN ('orcamento_3d', 'trofeu', 'trofeu_arte', 'catalogo_fornecedor', 'motor')
           OR r.custo_origem IN ('calculado', 'motor')) AND COALESCE(r.custo_unitario, 0) > 0 THEN
      -- Custo já calculado inteiro em outra tela: vale ele, não o do cadastro do produto.
      v_c := r.custo_unitario * v_q;
    ELSIF r.produto_id IS NOT NULL THEN
      v_cc := public.custo_cheio_do_produto(r.produto_id);
      IF COALESCE((v_cc ->> 'custo_producao')::numeric, 0) > 0 THEN
        v_c := (v_cc ->> 'custo_producao')::numeric * CASE
          WHEN lower(btrim(COALESCE(r.unidade_do_produto, ''))) IN ('m2', 'm²') AND COALESCE(r.area_cobrada, 0) > 0
            THEN r.area_cobrada
          ELSE v_q END;
        IF COALESCE((v_cc ->> 'custo_maquina')::numeric, 0) = 0 AND COALESCE((v_cc ->> 'custo_mao_obra')::numeric, 0) = 0
           AND NOT COALESCE(v_cc ->> 'origem_material' LIKE 'custo digitado no cadastro (serviço%', false) THEN
          v_so_material := v_so_material + 1;
        END IF;
      END IF;
      -- Custo digitado maior que o do cadastro: na dúvida, vale o maior.
      IF COALESCE(r.custo_unitario, 0) * v_q > COALESCE(v_c, 0) THEN v_c := r.custo_unitario * v_q; END IF;
    ELSIF COALESCE(r.custo_unitario, 0) > 0 THEN
      v_c := r.custo_unitario * v_q;
    END IF;

    -- Material por fórmula e terceirizados (custo_formulas, por peça) também são custo da linha:
    -- sem eles o piso e a alçada saem menores que o custo real (revisão de 03/11/2026).
    -- Só soma quando o custo-base da linha existe: linha sem custo-base continua "sem custo" e cai
    -- no limite fixo de 10%, mais cauteloso que a margem calculada sobre um custo parcial.
    v_f := COALESCE(r.custo_formulas, 0) * COALESCE(r.quantidade, 0);
    IF v_f > 0 AND v_c IS NOT NULL THEN v_c := v_c + v_f; END IF;

    IF v_c IS NULL THEN
      -- Linha de valor zero sem custo (cortesia, observação) não muda a conta.
      IF COALESCE(r.valor_total, 0) > 0 THEN
        v_sem_custo := v_sem_custo + 1;
        -- O que já se sabe do custo da linha sem custo-base (fórmulas e terceirizados) é piso CERTO:
        -- o custo real é esse mais o que falta saber (revisão de 04/11/2026).
        v_parcial := v_parcial + v_f;
      END IF;
      CONTINUE;
    END IF;

    v_itens_com_custo := v_itens_com_custo + 1;
    v_m := COALESCE(NULLIF(r.margem_minima, 0), 30) / 100.0;
    v_custo := v_custo + v_c;
    v_piso := v_piso + v_c / (1 - v_taxa);
    IF 1 - v_m - v_taxa <= 0.0001 THEN
      -- margem + taxa ≥ 100%: não existe preço que entregue essa margem
      v_impossivel := v_impossivel + 1;
    ELSE
      v_minimo := v_minimo + v_c / (1 - v_m - v_taxa);
    END IF;
  END LOOP;

  v_custo := round(v_custo, 2);
  v_minimo := round(v_minimo, 2);
  v_piso := round(v_piso, 2);
  v_regra := CASE WHEN v_sem_custo = 0 AND v_itens_com_custo > 0 THEN 'margem' ELSE 'limite_fixo' END;
  v_total := GREATEST(round(v_sub - LEAST(v_desc, v_sub) - v_cred, 2), 0);

  IF v_desc <= 0 THEN
    v_alcada := 'sem_desconto';
  ELSIF v_regra = 'margem' THEN
    IF v_total < v_piso THEN
      v_alcada := 'abaixo_do_piso';
    ELSIF v_impossivel > 0 OR v_total < v_minimo THEN
      v_alcada := 'gerente';
    ELSE
      v_alcada := 'vendedor';
    END IF;
  ELSIF v_desc * 100 > v_sub * 10
     OR (v_parcial > 0 AND v_total < round((v_custo + v_parcial) / (1 - v_taxa), 2)) THEN
    v_alcada := 'gerente';
  ELSE
    v_alcada := 'vendedor';
  END IF;

  IF v_regra = 'margem' THEN
    v_max_vendedor := CASE WHEN v_impossivel > 0 THEN 0
                           ELSE LEAST(GREATEST(round(v_sub - v_cred - v_minimo, 2), 0), v_sub) END;
    v_ate_piso := LEAST(GREATEST(round(v_sub - v_cred - v_piso, 2), 0), v_sub);
  ELSE
    -- 10% do subtotal, arredondado para BAIXO no centavo: o limite é "até 10%".
    v_max_vendedor := round(floor(v_sub * 10) / 100, 2);
    -- Com custo parcial conhecido, o desconto de quem vende não pode levar o total abaixo dele.
    IF v_parcial > 0 THEN
      v_max_vendedor := LEAST(v_max_vendedor,
        GREATEST(round(v_sub - v_cred - round((v_custo + v_parcial) / (1 - v_taxa), 2), 2), 0));
    END IF;
    v_ate_piso := NULL;
  END IF;

  RETURN jsonb_build_object(
    'regra', v_regra,
    'alcada', v_alcada,
    'limite_fixo_pct', 10,
    'taxa', round(v_taxa, 4),
    'custo', CASE WHEN v_regra = 'margem' THEN v_custo END,
    'minimo', CASE WHEN v_regra = 'margem' AND v_impossivel = 0 THEN v_minimo END,
    'piso', CASE WHEN v_regra = 'margem' THEN v_piso END,
    'desconto_max_vendedor', v_max_vendedor,
    'desconto_ate_piso', v_ate_piso,
    'itens_sem_custo', v_sem_custo,
    'itens_so_material', v_so_material,
    'margem_impossivel', v_impossivel > 0,
    'piso_parcial', v_parcial > 0
  );
END
$function$;

-- 4) ------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.custo_de_producao_do_produto(p_produto_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_c jsonb; v_taxa numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_see_financials(auth.uid()) THEN
    RAISE EXCEPTION 'Seu perfil não vê custo.' USING ERRCODE = '42501';
  END IF;
  v_c := public.custo_cheio_do_produto(p_produto_id);
  SELECT LEAST(GREATEST((COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
                       + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100, 0), 0.99)
    INTO v_taxa FROM public.custos_tabela ct WHERE ct.ativo;
  RETURN jsonb_build_object('custo_producao', (v_c ->> 'custo_producao')::numeric, 'taxa', COALESCE(v_taxa, 0));
END $function$;
REVOKE ALL ON FUNCTION public.custo_de_producao_do_produto(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.custo_de_producao_do_produto(uuid) TO authenticated, service_role;

-- 5) ------------------------------------------------------------------------------------------------
-- Tinta: o mesmo consumo que a casa já usa no mesmo material impresso (lona 280 g 12 ml, lona 440 g 14 ml, vinil 10 ml).
INSERT INTO public.produto_materiais (produto_id, material_id, quantidade_por_unidade, observacao)
SELECT v.produto_id, 'dac08ad2-3edf-40b3-9729-e86ca242d9d0'::uuid, v.ml,
       'Mesmo consumo de tinta do produto impresso no mesmo material (23/12/2026)'
  FROM (VALUES
    ('cb58f5d8-1eaf-4019-a84c-6b311d0cf9c3'::uuid, 12), -- Banner com bastão e corda (lona 280 g)
    ('327ccf0d-9584-44c8-b292-a24da63cbb58'::uuid, 14), -- Banner com bastão e corda (lona 440 g)
    ('fc75848a-c4ab-4213-aefd-53733206ddd4'::uuid, 10), -- Placa PS 2mm com adesivo
    ('39dfc6e8-e929-42c7-ac5e-e7490a32b8be'::uuid, 10), -- Placa PVC expandido 3mm
    ('d64c2518-d40a-42a6-8800-794db7176eda'::uuid, 10)  -- Quadro Acrílico
  ) AS v(produto_id, ml)
 WHERE EXISTS (SELECT 1 FROM public.produtos p WHERE p.id = v.produto_id)
   AND NOT EXISTS (SELECT 1 FROM public.produto_materiais pm
                    WHERE pm.produto_id = v.produto_id AND pm.material_id = 'dac08ad2-3edf-40b3-9729-e86ca242d9d0'::uuid);

-- Custo do cadastro igual à soma da ficha. Itens de orçamento já gravados não mudam.
SELECT public.recalcular_custo_produto(p.id)
  FROM public.produtos p
 WHERE p.id IN ('622d3846-6b63-432f-8ee2-c073e7373c16', -- Adesivo vinil recortado
                '2fe3d50e-12e1-40a8-8296-c3eead2dd957', -- Laminação de adesivo
                '504a9190-317b-4e44-8e7c-e9214ea0d1dd'); -- Adesivo transparente

DO $confere$
BEGIN
  IF EXISTS (SELECT 1 FROM public.produto_custo_real r
              WHERE r.preco_minimo_recomendado < COALESCE(r.tres_x_material, 0)
                 OR r.preco_minimo_recomendado < COALESCE(r.piso_custo_producao, 0)) THEN
    RAISE EXCEPTION 'preço mínimo abaixo de uma das duas travas';
  END IF;
  -- Adesivo impresso a R$ 69,90 com custo de produção de R$ 21,00: 62,2%, não 67,4%.
  IF EXISTS (SELECT 1 FROM public.produto_custo_real r
              WHERE r.margem_liquida_pct > round((1 - 0.0775 - r.custo_producao / r.preco_balcao) * 100, 2) + 1) THEN
    RAISE EXCEPTION 'margem líquida maior do que a conta da casa';
  END IF;
  IF has_function_privilege('anon', 'public.custo_de_producao_do_produto(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.desconto_avaliar(uuid, numeric, numeric, numeric)', 'EXECUTE') THEN
    RAISE EXCEPTION 'permissão de execução maior do que devia';
  END IF;
END $confere$;

COMMIT;

-- APLICADA no banco vivo em 26/12/2026, 11:50 (Belém), conferida na mesma transação. Pode rodar de novo.
-- O "Novo produto em passos" sugeria o preço só pelo material: um adesivo de R$ 6,58 de vinil saía sugerido a
-- R$ 10,97 o m², quando produzir custa mais que isso. Esta função faz a conta de produção ANTES de o produto existir:
-- cria um produto de rascunho, calcula com a mesma função dos outros e desfaz. Nada fica gravado.
CREATE OR REPLACE FUNCTION public.custo_de_producao_previsto(
  p_tipo text, p_unidade text, p_maquina_id uuid, p_material_id uuid, p_custo numeric)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE v_id uuid; v_c jsonb; v_taxa numeric;
BEGIN
  IF auth.uid() IS NULL OR NOT public.can_see_financials(auth.uid()) THEN
    RAISE EXCEPTION 'Seu perfil não vê custo.' USING ERRCODE = '42501';
  END IF;
  BEGIN
    INSERT INTO public.produtos (nome, categoria, tipo, unidade, custo_medio, preco_base, margem_minima, maquina_padrao_id, ativo)
    VALUES ('Conta de custo ' || gen_random_uuid(), 'outros',
            (CASE WHEN p_tipo = 'servico' THEN 'servico' ELSE 'produto' END)::public.tipo_item,
            p_unidade, GREATEST(COALESCE(p_custo, 0), 0), 0, 0, p_maquina_id, false)
    RETURNING id INTO v_id;
    IF p_material_id IS NOT NULL THEN
      INSERT INTO public.produto_materiais (produto_id, material_id, quantidade_por_unidade) VALUES (v_id, p_material_id, 1);
    END IF;
    v_c := public.custo_cheio_do_produto(v_id);
    RAISE EXCEPTION USING ERRCODE = 'BX001', MESSAGE = 'desfazer';
  EXCEPTION WHEN SQLSTATE 'BX001' THEN
    NULL; -- a conta fica na variável; o rascunho some
  END;
  SELECT LEAST(GREATEST((COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'impostos_venda'), 0)
                       + COALESCE(max(ct.valor) FILTER (WHERE ct.codigo = 'taxa_cartao'), 0) / 2) / 100, 0), 0.99)
    INTO v_taxa FROM public.custos_tabela ct WHERE ct.ativo;
  RETURN jsonb_build_object('custo_producao', (v_c ->> 'custo_producao')::numeric, 'taxa', COALESCE(v_taxa, 0),
    'sem_tinta', COALESCE((v_c ->> 'sem_tinta')::boolean, false),
    'sem_tempo', COALESCE((v_c ->> 'horas_mao_obra')::numeric, 0) <= 0 AND p_tipo IS DISTINCT FROM 'servico');
END $f$;
REVOKE ALL ON FUNCTION public.custo_de_producao_previsto(text, text, uuid, uuid, numeric) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.custo_de_producao_previsto(text, text, uuid, uuid, numeric) TO authenticated, service_role;

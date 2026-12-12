-- Origem do custo do item e recálculo quando a base muda. Idempotente.
-- Sem backfill e sem UPDATE em linha existente.

ALTER TABLE public.orcamento_itens ADD COLUMN IF NOT EXISTS custo_origem text;
ALTER TABLE public.orcamento_itens DROP CONSTRAINT IF EXISTS orcamento_itens_custo_origem_valida;
ALTER TABLE public.orcamento_itens ADD CONSTRAINT orcamento_itens_custo_origem_valida
  CHECK (custo_origem IS NULL OR custo_origem IN ('produto','manual','motor','calculado'));
COMMENT ON COLUMN public.orcamento_itens.custo_origem IS
  'De onde veio custo_unitario. SEM SELECT para authenticated de propósito: lê-se pela view financeira (senão revela o custo por tentativa).';

-- NÃO conceder SELECT desta coluna. A leitura passa por orcamento_item_custos (RLS can_see_financials).
ALTER TABLE public.orcamento_item_custos ADD COLUMN IF NOT EXISTS custo_origem text;

CREATE OR REPLACE FUNCTION public.tg_sync_orcamento_item_custos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.orcamento_item_custos (orcamento_item_id, valor_unitario, custo_unitario, custo_formulas, valor_total, custo_origem, updated_at)
  VALUES (NEW.id, NEW.valor_unitario, NEW.custo_unitario, COALESCE(NEW.custo_formulas, 0), NEW.valor_total, NEW.custo_origem, now())
  ON CONFLICT (orcamento_item_id) DO UPDATE SET valor_unitario = EXCLUDED.valor_unitario, custo_unitario = EXCLUDED.custo_unitario, custo_formulas = EXCLUDED.custo_formulas, valor_total = EXCLUDED.valor_total, custo_origem = EXCLUDED.custo_origem, updated_at = now();
  RETURN NEW;
END $function$;

CREATE OR REPLACE VIEW public.orcamento_itens_financeiro WITH (security_invoker = true) AS
 SELECT oi.id, oi.orcamento_id, oi.descricao, oi.quantidade, oi.unidade,
    oic.valor_unitario, oic.custo_unitario, oic.valor_total,
    oi.ordem, oi.created_at, oi.largura, oi.altura, oi.area_unitaria, oi.area_total,
    oi.acabamento, oi.arquivo_id, oi.produto_id, oi.area_minima, oi.area_cobrada,
    oi.tipo_produto, oi.especificacao, oi.respostas, oi.gerado_por_item_id,
    oic.custo_formulas, oi.instala_item_id, oic.custo_origem
   FROM public.orcamento_itens oi
     LEFT JOIN public.orcamento_item_custos oic ON oic.orcamento_item_id = oi.id
  WHERE public.can_see_financials((SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.tg_orcamento_item_custo_do_produto()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  c_calculados constant text[] := ARRAY['orcamento_3d','trofeu','trofeu_arte','catalogo_fornecedor','taxa_prazo'];
  v_custo numeric;
  v_area_minima numeric;
  v_unidade text;
  v_tem_medida boolean;
  v_por_area boolean;
  v_area numeric;
  v_area_antes numeric;
  v_calc numeric;
  v_fechado boolean;
  v_produto_mudou boolean;
  v_base_mudou boolean;
BEGIN
  IF NEW.produto_id IS NOT NULL THEN
    SELECT p.custo_medio, p.area_minima_cobrada, lower(btrim(COALESCE(p.unidade, '')))
      INTO v_custo, v_area_minima, v_unidade
      FROM public.produtos p WHERE p.id = NEW.produto_id;
  END IF;

  v_tem_medida := COALESCE(NEW.largura, 0) > 0 AND COALESCE(NEW.altura, 0) > 0;
  v_por_area := v_tem_medida AND (NEW.preco_m2 IS NOT NULL
                 OR COALESCE(v_unidade, '') IN ('m2','m²')
                 OR lower(btrim(COALESCE(NEW.unidade, ''))) IN ('m2','m²'));
  IF v_tem_medida THEN
    v_area := GREATEST(round(NEW.largura * NEW.altura, 6), COALESCE(NEW.area_minima, v_area_minima, 0));
  END IF;
  IF COALESCE(v_custo, 0) > 0 THEN
    v_calc := round(CASE WHEN v_por_area THEN v_custo * v_area ELSE v_custo END, 2);
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.origem_calculo = ANY (c_calculados) THEN
      NEW.custo_origem := 'calculado';
    ELSIF NEW.custo_origem IN ('manual','motor','calculado') THEN
      NULL;
    ELSIF NEW.custo_origem = 'produto' AND v_calc IS NOT NULL THEN
      NEW.custo_unitario := v_calc;
    ELSIF COALESCE(NEW.custo_unitario, 0) = 0 THEN
      IF v_calc IS NOT NULL THEN
        NEW.custo_unitario := v_calc;
        NEW.custo_origem := 'produto';
      ELSE
        NEW.custo_origem := NULL;
      END IF;
    ELSIF NEW.origem_calculo = 'tabela_parceiro' THEN
      NEW.custo_origem := 'produto';
    ELSIF NEW.origem_calculo = 'motor' THEN
      NEW.custo_origem := 'motor';
    ELSIF v_calc IS NOT NULL AND abs(NEW.custo_unitario - v_calc) <= 0.01 THEN
      NEW.custo_origem := 'produto';
    ELSE
      NEW.custo_origem := 'manual';
    END IF;
    RETURN NEW;
  END IF;

  v_produto_mudou := NEW.produto_id IS DISTINCT FROM OLD.produto_id;
  v_base_mudou := v_produto_mudou
    OR NEW.largura IS DISTINCT FROM OLD.largura
    OR NEW.altura IS DISTINCT FROM OLD.altura
    OR NEW.area_minima IS DISTINCT FROM OLD.area_minima
    OR (NEW.preco_m2 IS NULL) IS DISTINCT FROM (OLD.preco_m2 IS NULL);

  -- Produto EXCLUÍDO do cadastro (a chave estrangeira põe produto_id nulo): ninguém trocou nada no
  -- item. O custo gravado fica; sem este ramo, excluir um produto zerava o custo dos itens abertos.
  IF v_produto_mudou AND NEW.produto_id IS NULL
     AND NOT EXISTS (SELECT 1 FROM public.produtos p WHERE p.id = OLD.produto_id) THEN
    IF NEW.custo_origem = 'produto' THEN
      NEW.custo_origem := NULL;
    END IF;
    RETURN NEW;
  END IF;

  -- A previsão da calculadora ou do catálogo valia para a base antiga; vale para todos os ramos,
  -- porque desconto_avaliar lê custo_previsto primeiro.
  IF (v_base_mudou OR NEW.quantidade IS DISTINCT FROM OLD.quantidade)
     AND NEW.custo_previsto IS NOT DISTINCT FROM OLD.custo_previsto THEN
    NEW.custo_previsto := 0;
    NEW.margem_prevista := NULL;
  END IF;

  -- Aprovado, convertido ou com OS: nunca recalcular, nem rotular como o que não é.
  SELECT (o.status::text IN ('aprovado','convertido') OR o.os_id IS NOT NULL)
    INTO v_fechado FROM public.orcamentos o WHERE o.id = NEW.orcamento_id;
  IF COALESCE(v_fechado, false) THEN
    IF NEW.custo_unitario IS DISTINCT FROM OLD.custo_unitario THEN
      IF NEW.custo_origem IS NOT DISTINCT FROM OLD.custo_origem OR NEW.custo_origem = 'produto' THEN
        NEW.custo_origem := 'manual';
      END IF;
    ELSIF NEW.custo_origem = 'produto' THEN
      NEW.custo_origem := OLD.custo_origem;
    END IF;
    RETURN NEW;
  END IF;

  -- Trocou o produto de uma linha calculada em outra tela: ela deixa de ser calculada.
  IF v_produto_mudou AND NEW.origem_calculo = ANY (c_calculados)
     AND NEW.origem_calculo IS NOT DISTINCT FROM OLD.origem_calculo
     AND NEW.origem_calculo <> 'taxa_prazo' THEN
    NEW.origem_calculo := 'manual';
  END IF;

  IF NOT v_produto_mudou AND (NEW.origem_calculo = ANY (c_calculados) OR OLD.custo_origem = 'calculado') THEN
    NEW.custo_origem := 'calculado';
    RETURN NEW;
  END IF;

  -- Quem grava mandou um custo novo.
  IF NEW.custo_unitario IS DISTINCT FROM OLD.custo_unitario THEN
    IF NEW.custo_origem IS NOT DISTINCT FROM OLD.custo_origem THEN
      NEW.custo_origem := CASE WHEN v_calc IS NOT NULL AND abs(NEW.custo_unitario - v_calc) <= 0.01
                               THEN 'produto' ELSE 'manual' END;
    ELSIF NEW.custo_origem = 'produto' THEN
      IF v_calc IS NOT NULL THEN
        NEW.custo_unitario := v_calc;
      ELSE
        NEW.custo_origem := 'manual';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  -- "Usar o custo do produto" (só a origem vem).
  IF NEW.custo_origem = 'produto' AND OLD.custo_origem IS DISTINCT FROM 'produto' THEN
    IF v_calc IS NOT NULL THEN
      NEW.custo_unitario := v_calc;
      NEW.custo_previsto := 0;
      NEW.margem_prevista := NULL;
    ELSE
      NEW.custo_origem := OLD.custo_origem;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.custo_origem IN ('manual','motor') AND NEW.custo_origem IS DISTINCT FROM OLD.custo_origem THEN
    RETURN NEW;
  END IF;

  IF v_base_mudou THEN
    IF NOT v_produto_mudou AND (OLD.custo_origem IN ('manual','motor') OR v_calc IS NULL) THEN
      -- Digitado, ou sem custo de cadastro: mantém o custo por m² e acompanha a área.
      IF v_por_area AND COALESCE(OLD.largura, 0) > 0 AND COALESCE(OLD.altura, 0) > 0 THEN
        v_area_antes := GREATEST(round(OLD.largura * OLD.altura, 6), COALESCE(OLD.area_minima, v_area_minima, 0));
        NEW.custo_unitario := round(OLD.custo_unitario * v_area / v_area_antes, 2);
      END IF;
    ELSIF v_calc IS NOT NULL THEN
      NEW.custo_unitario := v_calc;
      NEW.custo_origem := 'produto';
    ELSIF v_produto_mudou THEN
      NEW.custo_unitario := 0;
      NEW.custo_origem := NULL;
    END IF;
  ELSIF COALESCE(NEW.custo_unitario, 0) = 0 AND v_calc IS NOT NULL AND OLD.custo_origem IS DISTINCT FROM 'manual' THEN
    NEW.custo_unitario := v_calc;
    NEW.custo_origem := 'produto';
  END IF;

  RETURN NEW;
END
$function$;

REVOKE ALL ON FUNCTION public.tg_orcamento_item_custo_do_produto() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_sync_orcamento_item_custos() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tg_orcamento_soma_os_itens ON public.orcamento_itens;
CREATE TRIGGER tg_orcamento_soma_os_itens
  AFTER INSERT OR DELETE OR UPDATE OF valor_total, quantidade, valor_unitario, desconto, custo_unitario,
    custo_formulas, materiais_por_formula, largura, altura, produto_id, area_minima, custo_origem
  ON public.orcamento_itens FOR EACH ROW EXECUTE FUNCTION public.tg_orcamento_soma_os_itens();

NOTIFY pgrst, 'reload schema';

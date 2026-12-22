-- =====================================================================================================
-- COMPRAS LIGADAS: CONTA A PAGAR, FORNECEDOR, ESTOQUE MÍNIMO E BRINDE (22/12/2026)
--
-- NÃO APLICADA: espera o sim do dono. Aplicar ANTES de publicar a tela (a tela nova lê colunas criadas aqui; a tela
-- antiga continua funcionando com o banco novo). Ensaiada em banco LOCAL (Postgres 16):
--   bash docs/ensaio-compras-ligadas/rodar.sh
--
-- O QUE FALTAVA
--   1. Receber um pedido dava entrada no estoque e só; registrar a compra em Fornecedores era só registro. Nos dois
--      casos alguém digitava a conta a pagar de novo.
--   2. O fornecedor era um texto em pedidos_compra, contas_pagar e materiais, sem ligação com o cadastro.
--   3. Material abaixo do mínimo não levava ao pedido de compra.
--   4. O brinde do catálogo entrava na OS sem material, e o "Comprar o que falta" não o via.
--
-- O QUE ESTA MIGRAÇÃO FAZ
--   1. receber_pedido_compra e registrar_compra_fornecedor criam a conta a pagar na MESMA transação, pela função
--      interna _conta_da_compra. A pessoa escolhe: lançar, ligar a uma conta já lançada, ou não lançar (com motivo).
--      A conta nasce EM ABERTO: pagar continua sendo só do financeiro, por pagar_conta_pagar. Conta do mesmo
--      fornecedor com o mesmo valor por perto é recusada com o erro CP001 até a pessoa dizer se é a mesma compra.
--      Sem o parâmetro novo (tela antiga), nada muda: não cria conta.
--   2. fornecedor_id nas três tabelas, preenchido por gatilho quando o texto é o nome ou a razão social de UM
--      fornecedor do cadastro. O texto continua sendo aceito: quem compra de loja avulsa não precisa cadastrar.
--   3. materiais_abaixo_do_minimo(): o que repor, de quem, e quanto já está em pedido aberto.
--   4. pedido_compra_itens aceita linha sem material (o brinde), e comprar_falta_da_os() cria os rascunhos, um por
--      fornecedor, sem repetir o que já está pedido. Brinde recebido não entra no estoque: é da OS.
--   5. ponto_de_equilibrio: compra de material não é custo fixo (já entra no percentual de material).
--
-- O QUE NÃO MUDA
--   Nenhuma linha antiga é alterada: não há UPDATE de dados aqui, e as compras já registradas não ganham conta.
--   Material, pedido ou conta antigos só ganham fornecedor_id quando alguém gravar o fornecedor deles de novo.
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $g$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.receber_pedido_compra(uuid, jsonb, text)', '2937421f0b2b20f8af74811ae8ebfb60'),
    ('public.receber_item_compra(uuid, numeric, numeric, text)', '18bdb1f511232f553942115467c4c02b'),
    ('public.salvar_pedido_compra(uuid, text, jsonb, date, text, boolean)', 'eb0e6e813c6f67e112ec26cdff1329d9'),
    ('public.registrar_compra_fornecedor(jsonb)', 'e4594cf8cffa3a0cbee8a7ff522f01b1'),
    ('public.excluir_compra_fornecedor(uuid, text)', 'c7588a13f4c6b9e6befe06175fc3faed')) t(f, vivo)
  LOOP
    IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure(r.f)) IS DISTINCT FROM r.vivo THEN
      RAISE EXCEPTION '% não existe ou mudou desde a revisão (ou esta migração já rodou): refazer o ensaio', r.f;
    END IF;
  END LOOP;
END $g$;

-- 1. Colunas -------------------------------------------------------------------------------------------
ALTER TABLE public.contas_pagar
  ADD COLUMN fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  ADD COLUMN pedido_compra_id uuid REFERENCES public.pedidos_compra(id) ON DELETE SET NULL,
  ADD COLUMN origem_compra text CHECK (origem_compra IN ('pedido_compra', 'compra_fornecedor'));
ALTER TABLE public.pedidos_compra
  ADD COLUMN fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL;
ALTER TABLE public.materiais
  ADD COLUMN fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL;
ALTER TABLE public.compras_fornecedor
  ADD COLUMN conta_pagar_id uuid REFERENCES public.contas_pagar(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.contas_pagar.origem_compra IS
  'De onde a conta nasceu sozinha: do recebimento de um pedido de compra ou do registro da compra em Fornecedores. Nulo = digitada.';
COMMENT ON COLUMN public.compras_fornecedor.conta_pagar_id IS
  'A conta a pagar desta compra. A reserva e a venda da mesma compra apontam para a mesma conta; na devolução, a conta que ela abateu.';
COMMENT ON COLUMN public.materiais.fornecedor_id IS
  'Preenchido por gatilho a partir do texto. Não está nas visões materiais_*: quem lê é materiais_abaixo_do_minimo().';

CREATE INDEX contas_pagar_fornecedor_idx ON public.contas_pagar (fornecedor_id) WHERE fornecedor_id IS NOT NULL;
CREATE INDEX contas_pagar_pedido_compra_idx ON public.contas_pagar (pedido_compra_id) WHERE pedido_compra_id IS NOT NULL;
CREATE INDEX compras_fornecedor_conta_idx ON public.compras_fornecedor (conta_pagar_id) WHERE conta_pagar_id IS NOT NULL;

ALTER TABLE public.pedido_compra_itens
  ALTER COLUMN material_id DROP NOT NULL,
  ADD COLUMN descricao text,
  ADD COLUMN unidade text,
  ADD COLUMN os_item_id uuid REFERENCES public.itens_os(id) ON DELETE SET NULL,
  ADD COLUMN catalogo_item_id uuid REFERENCES public.fornecedor_itens(id) ON DELETE SET NULL,
  ADD CONSTRAINT pedido_compra_itens_material_ou_descricao
    CHECK (material_id IS NOT NULL OR btrim(coalesce(descricao, '')) <> '');
CREATE INDEX pedido_compra_itens_os_item_idx ON public.pedido_compra_itens (os_item_id) WHERE os_item_id IS NOT NULL;
COMMENT ON COLUMN public.pedido_compra_itens.descricao IS
  'Só nas linhas sem material do estoque: o brinde do catálogo comprado para um item da OS.';

-- 2. O fornecedor do cadastro --------------------------------------------------------------------------
CREATE FUNCTION public._nome_comparavel(p text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$ SELECT nullif(lower(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g')), '') $function$;

/* Só quando UM fornecedor tem esse nome ou razão social: na dúvida, fica o texto. */
CREATE FUNCTION public._fornecedor_do_cadastro(p_nome text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE WHEN count(*) = 1 THEN min(f.id::text)::uuid END
    FROM public.fornecedores f
   WHERE public._nome_comparavel(p_nome) IN (public._nome_comparavel(f.nome), public._nome_comparavel(f.razao_social))
$function$;

CREATE FUNCTION public.tg_liga_ao_fornecedor() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.fornecedor_id := coalesce(NEW.fornecedor_id, public._fornecedor_do_cadastro(NEW.fornecedor));
  ELSIF NEW.fornecedor_id IS NOT DISTINCT FROM OLD.fornecedor_id
        AND (NEW.fornecedor IS DISTINCT FROM OLD.fornecedor OR NEW.fornecedor_id IS NULL) THEN
    NEW.fornecedor_id := public._fornecedor_do_cadastro(NEW.fornecedor);
  END IF;
  RETURN NEW;
END $function$;

CREATE TRIGGER tg_liga_ao_fornecedor BEFORE INSERT OR UPDATE OF fornecedor ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public.tg_liga_ao_fornecedor();
CREATE TRIGGER tg_liga_ao_fornecedor BEFORE INSERT OR UPDATE OF fornecedor ON public.pedidos_compra
  FOR EACH ROW EXECUTE FUNCTION public.tg_liga_ao_fornecedor();
CREATE TRIGGER tg_liga_ao_fornecedor BEFORE INSERT OR UPDATE OF fornecedor ON public.materiais
  FOR EACH ROW EXECUTE FUNCTION public.tg_liga_ao_fornecedor();

-- 3. A conta a pagar da compra -------------------------------------------------------------------------
CREATE FUNCTION public._reais(p numeric) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $function$ SELECT translate(to_char(p, 'FM999,999,999,990.00'), ',.', '.,') $function$;

/*
 * A conta que pode ser a mesma compra: mesmo fornecedor, mesmo valor, lançada ou vencendo por perto.
 * p_tipo diz de onde vem a compra nova. Conta que já é de outro pedido (ou de outra venda, ou de outra reserva)
 * é outra compra e fica de fora; a da reserva aparece para a venda, porque a reserva paga vira venda depois.
 */
CREATE FUNCTION public._conta_parecida(p_tipo text, p_fornecedor_id uuid, p_fornecedor text, p_valor numeric, p_conta_id uuid DEFAULT NULL)
RETURNS SETOF public.contas_pagar
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.* FROM public.contas_pagar c
   WHERE (p_conta_id IS NULL OR c.id = p_conta_id)
     AND c.status <> 'cancelada' AND c.compromisso_id IS NULL
     AND c.valor = p_valor
     AND (c.fornecedor_id = p_fornecedor_id
          OR public._nome_comparavel(c.fornecedor) = public._nome_comparavel(p_fornecedor)
          OR (p_fornecedor_id IS NOT NULL AND public._fornecedor_do_cadastro(c.fornecedor) = p_fornecedor_id))
     AND (c.created_at > now() - interval '60 days' OR abs(c.vencimento - public.hoje_br()) <= 45)
     AND NOT (p_tipo = 'pedido' AND c.pedido_compra_id IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM public.compras_fornecedor f WHERE f.conta_pagar_id = c.id AND f.tipo = p_tipo)
   ORDER BY c.created_at DESC
$function$;

/*
 * p_conta, escolhido na tela:
 *   {"acao": "lancar", "vencimento": "2027-01-10", "confirmar_outra": false}
 *   {"acao": "ligar", "conta_id": "..."}      a conta já estava lançada
 *   {"acao": "nao_lancar", "motivo": "..."}
 * Quem recebe ou registra a compra não precisa ver o financeiro: a conta é consequência da compra, como a do
 * reembolso. Por isso é interna, e só as funções da compra a chamam, depois de conferir a permissão delas.
 */
CREATE FUNCTION public._conta_da_compra(
  p_conta jsonb, p_tipo text, p_pedido_id uuid, p_fornecedor_id uuid, p_fornecedor text, p_valor numeric,
  p_descricao text, p_categoria text, p_observacoes text, p_forma_pagamento text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_acao text := p_conta ->> 'acao';
  v_motivo text := btrim(coalesce(p_conta ->> 'motivo', ''));
  v_venc date := nullif(p_conta ->> 'vencimento', '')::date;
  v_c public.contas_pagar%ROWTYPE;
BEGIN
  IF p_conta IS NULL OR jsonb_typeof(p_conta) = 'null' THEN RETURN NULL; END IF;
  IF v_acao IS NULL OR v_acao NOT IN ('lancar', 'ligar', 'nao_lancar') THEN
    RAISE EXCEPTION 'Diga o que fazer com a conta a pagar desta compra.' USING ERRCODE = '22023';
  END IF;

  IF v_acao = 'nao_lancar' THEN
    IF length(v_motivo) < 5 THEN
      RAISE EXCEPTION 'Diga por que esta compra não gera conta a pagar (pelo menos 5 letras).' USING ERRCODE = '22023';
    END IF;
    RETURN jsonb_build_object('acao', v_acao, 'motivo', v_motivo);
  END IF;

  IF p_valor IS NULL OR p_valor <= 0 THEN
    RAISE EXCEPTION 'A compra está sem valor: informe o custo dos itens ou o total da nota.' USING ERRCODE = '22023';
  END IF;

  -- Duas pessoas lançando a mesma compra ao mesmo tempo: a segunda espera e enxerga a conta da primeira.
  PERFORM pg_advisory_xact_lock(hashtextextended('conta_da_compra:' || p_valor::text, 0));

  IF v_acao = 'ligar' THEN
    SELECT * INTO v_c
      FROM public._conta_parecida(p_tipo, p_fornecedor_id, p_fornecedor, p_valor, (p_conta ->> 'conta_id')::uuid);
    IF v_c.id IS NULL OR p_conta ->> 'conta_id' IS NULL THEN
      RAISE EXCEPTION 'Essa conta não é mais a desta compra (fornecedor, valor ou situação mudou). Tente de novo.' USING ERRCODE = '22023';
    END IF;
    IF p_pedido_id IS NOT NULL THEN
      UPDATE public.contas_pagar SET pedido_compra_id = p_pedido_id WHERE id = v_c.id;
    END IF;
    RETURN jsonb_build_object('acao', v_acao, 'conta_id', v_c.id, 'valor', v_c.valor, 'vencimento', v_c.vencimento);
  END IF;

  IF v_venc IS NULL THEN
    RAISE EXCEPTION 'Informe o vencimento da conta a pagar.' USING ERRCODE = '22023';
  END IF;
  IF v_venc > public.hoje_br() + 730 OR v_venc < public.hoje_br() - 730 THEN
    RAISE EXCEPTION 'Confira o ano do vencimento: %.', to_char(v_venc, 'DD/MM/YYYY') USING ERRCODE = '22023';
  END IF;

  IF NOT coalesce((p_conta ->> 'confirmar_outra')::boolean, false) THEN
    SELECT * INTO v_c FROM public._conta_parecida(p_tipo, p_fornecedor_id, p_fornecedor, p_valor) LIMIT 1;
    IF v_c.id IS NOT NULL THEN
      RAISE EXCEPTION 'Já existe uma conta de R$ % deste fornecedor (%, vencimento %).',
        public._reais(v_c.valor), v_c.descricao, to_char(v_c.vencimento, 'DD/MM/YYYY')
        USING ERRCODE = 'CP001',
              DETAIL = jsonb_build_object('conta_id', v_c.id, 'descricao', v_c.descricao, 'valor', v_c.valor,
                                          'vencimento', v_c.vencimento, 'paga', v_c.status = 'paga')::text;
    END IF;
  END IF;

  INSERT INTO public.contas_pagar (descricao, fornecedor, fornecedor_id, categoria, valor, vencimento, forma_pagamento,
                                   observacoes, created_by, pedido_compra_id, origem_compra)
  VALUES (p_descricao, p_fornecedor, p_fornecedor_id, p_categoria, p_valor, v_venc, p_forma_pagamento,
          p_observacoes, auth.uid(), p_pedido_id,
          CASE WHEN p_tipo = 'pedido' THEN 'pedido_compra' ELSE 'compra_fornecedor' END)
  RETURNING * INTO v_c;
  RETURN jsonb_build_object('acao', v_acao, 'conta_id', v_c.id, 'valor', v_c.valor, 'vencimento', v_c.vencimento);
END $function$;

/* A compra registrada como "ainda não paga" passa a paga quando o financeiro paga a conta, e volta no estorno. */
CREATE FUNCTION public.tg_compra_paga_com_a_conta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF (NEW.status = 'paga') IS DISTINCT FROM (OLD.status = 'paga') THEN
    UPDATE public.compras_fornecedor SET pago = (NEW.status = 'paga')
     WHERE conta_pagar_id = NEW.id AND tipo <> 'devolucao' AND pago IS DISTINCT FROM (NEW.status = 'paga');
  END IF;
  RETURN NULL;
END $function$;
CREATE TRIGGER tg_compra_paga_com_a_conta AFTER UPDATE OF status ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public.tg_compra_paga_com_a_conta();

-- 4. Registrar e excluir a compra em Fornecedores ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.registrar_compra_fornecedor(p jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_forn uuid := nullif(p ->> 'fornecedor_id', '')::uuid;
  v_documento text := nullif(btrim(coalesce(p ->> 'documento', '')), '');
  v_tipo text := p ->> 'tipo';
  v_data timestamptz := nullif(p ->> 'data_operacao', '')::timestamptz;
  v_comprador text := nullif(btrim(coalesce(p ->> 'comprador_nome', '')), '');
  v_devolve uuid := nullif(p ->> 'devolve_compra_id', '')::uuid;
  v_itens jsonb := coalesce(p -> 'itens', '[]'::jsonb);
  v_item jsonb;
  v_ordem int := 0;
  v_qtd numeric;
  v_preco numeric;
  v_lista numeric;
  v_desc numeric;
  v_material uuid;
  v_rende numeric;
  v_total numeric := 0;
  v_bruto numeric := 0;
  v_venda record;
  v_ja_devolvido numeric;
  v_id uuid;
  v_conta jsonb;
  v_conta_id uuid;
  v_materia numeric := 0;
  v_forn_nome text;
BEGIN
  IF NOT (public.has_permission(v_uid, 'pagamentos.create') OR public.has_permission(v_uid, 'compras.create')) THEN
    RAISE EXCEPTION 'Você não pode registrar compra.' USING ERRCODE = '42501';
  END IF;
  IF v_forn IS NULL OR NOT EXISTS (SELECT 1 FROM public.fornecedores WHERE id = v_forn) THEN
    RAISE EXCEPTION 'Fornecedor não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_documento IS NULL THEN
    RAISE EXCEPTION 'Informe o número do documento do fornecedor.' USING ERRCODE = '22023';
  END IF;
  IF v_tipo IS NULL OR v_tipo NOT IN ('venda', 'reserva', 'devolucao') THEN
    RAISE EXCEPTION 'Tipo do documento: venda, reserva ou devolução.' USING ERRCODE = '22023';
  END IF;
  IF v_data IS NULL THEN
    RAISE EXCEPTION 'Informe a data da compra.' USING ERRCODE = '22023';
  END IF;
  IF v_data > now() + interval '1 day' THEN
    RAISE EXCEPTION 'A data da compra está no futuro.' USING ERRCODE = '22023';
  END IF;
  IF v_comprador IS NULL THEN
    RAISE EXCEPTION 'Informe quem comprou (Bex Print ou Agência Bex).' USING ERRCODE = '22023';
  END IF;
  IF jsonb_typeof(v_itens) <> 'array' OR jsonb_array_length(v_itens) = 0 THEN
    RAISE EXCEPTION 'A compra precisa de pelo menos um item.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(v_itens) > 200 THEN
    RAISE EXCEPTION 'No máximo 200 itens por documento.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.compras_fornecedor WHERE fornecedor_id = v_forn AND documento = v_documento) THEN
    RAISE EXCEPTION 'O documento % já está registrado neste fornecedor.', v_documento USING ERRCODE = '23505';
  END IF;

  IF v_tipo = 'devolucao' THEN
    IF v_devolve IS NULL THEN
      RAISE EXCEPTION 'Devolução precisa dizer qual venda ela desfaz.' USING ERRCODE = '22023';
    END IF;
    SELECT id, tipo, total, fornecedor_id, documento INTO v_venda
      FROM public.compras_fornecedor WHERE id = v_devolve;
    IF v_venda.id IS NULL OR v_venda.fornecedor_id <> v_forn OR v_venda.tipo <> 'venda' THEN
      RAISE EXCEPTION 'A devolução tem de apontar para uma venda deste fornecedor.' USING ERRCODE = '22023';
    END IF;
  ELSIF v_devolve IS NOT NULL THEN
    RAISE EXCEPTION 'Só devolução aponta para outra compra.' USING ERRCODE = '22023';
  END IF;

  -- Conta os itens antes de gravar qualquer coisa.
  FOR v_item IN SELECT value FROM jsonb_array_elements(v_itens) LOOP
    v_ordem := v_ordem + 1;
    IF nullif(btrim(coalesce(v_item ->> 'descricao', '')), '') IS NULL THEN
      RAISE EXCEPTION 'Item %: falta a descrição.', v_ordem USING ERRCODE = '22023';
    END IF;
    v_qtd := nullif(v_item ->> 'quantidade', '')::numeric;
    v_preco := nullif(v_item ->> 'preco_unitario', '')::numeric;
    v_lista := nullif(v_item ->> 'preco_lista', '')::numeric;
    v_desc := nullif(v_item ->> 'desconto_pct', '')::numeric;
    v_material := nullif(v_item ->> 'material_id', '')::uuid;
    v_rende := nullif(v_item ->> 'rende_do_material', '')::numeric;
    IF v_qtd IS NULL OR v_qtd = 0 THEN
      RAISE EXCEPTION 'Item %: informe a quantidade.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_tipo = 'devolucao' AND v_qtd > 0 THEN
      RAISE EXCEPTION 'Item %: na devolução a quantidade é negativa.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_tipo <> 'devolucao' AND v_qtd < 0 THEN
      RAISE EXCEPTION 'Item %: quantidade negativa só em devolução.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_preco IS NULL OR v_preco < 0 THEN
      RAISE EXCEPTION 'Item %: informe o preço pago.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_lista IS NOT NULL AND v_lista < 0 THEN
      RAISE EXCEPTION 'Item %: preço de tabela negativo.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_desc IS NOT NULL AND (v_desc < 0 OR v_desc > 100) THEN
      RAISE EXCEPTION 'Item %: desconto entre 0 e 100%%.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF coalesce(v_item ->> 'finalidade', '') NOT IN ('materia_prima', 'tinta', 'ferramenta', 'consumo', 'outro') THEN
      RAISE EXCEPTION 'Item %: para que é (matéria-prima, tinta, ferramenta, consumo ou outro).', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_material IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.materiais WHERE id = v_material) THEN
      RAISE EXCEPTION 'Item %: material do estoque não encontrado.', v_ordem USING ERRCODE = '22023';
    END IF;
    IF v_material IS NOT NULL AND (v_rende IS NULL OR v_rende <= 0) THEN
      RAISE EXCEPTION 'Item %: diga quanto do material uma unidade rende (ex.: rolo 1,06 × 50 = 53 m²).', v_ordem USING ERRCODE = '22023';
    END IF;
    v_total := v_total + round(v_qtd * v_preco, 2);
    IF v_item ->> 'finalidade' IN ('materia_prima', 'tinta') THEN
      v_materia := v_materia + round(v_qtd * v_preco, 2);
    END IF;
    v_bruto := v_bruto + round(v_qtd * coalesce(v_lista, v_preco), 2);
  END LOOP;

  IF v_tipo = 'devolucao' THEN
    -- Como o fornecedor mostra a devolução: bruto = total, sem desconto.
    v_bruto := v_total;
    SELECT coalesce(sum(-total), 0) INTO v_ja_devolvido
      FROM public.compras_fornecedor WHERE devolve_compra_id = v_venda.id;
    IF v_ja_devolvido + (-v_total) > v_venda.total THEN
      RAISE EXCEPTION 'A devolução passa do valor da %: % já devolvido de %.', v_venda.documento, v_ja_devolvido, v_venda.total
        USING ERRCODE = '22023';
    END IF;
  END IF;

  INSERT INTO public.compras_fornecedor (fornecedor_id, documento, tipo, data_operacao, comprador_nome, comprador_cnpj,
    codigo_cliente, forma_pagamento, condicao_pagamento, pago, total_bruto, desconto, total, devolve_compra_id,
    observacoes, fonte, created_by)
  VALUES (v_forn, v_documento, v_tipo, v_data, v_comprador, nullif(btrim(coalesce(p ->> 'comprador_cnpj', '')), ''),
    nullif(btrim(coalesce(p ->> 'codigo_cliente', '')), ''), nullif(btrim(coalesce(p ->> 'forma_pagamento', '')), ''),
    nullif(btrim(coalesce(p ->> 'condicao_pagamento', '')), ''), coalesce((p ->> 'pago')::boolean, true),
    v_bruto, v_bruto - v_total, v_total, v_devolve,
    nullif(btrim(coalesce(p ->> 'observacoes', '')), ''), 'Registrado na tela Fornecedores', v_uid)
  RETURNING id INTO v_id;

  INSERT INTO public.compras_fornecedor_itens (compra_id, ordem, codigo, descricao, unidade, quantidade, preco_lista,
    desconto_pct, preco_unitario, total, finalidade, material_id, rende_do_material)
  SELECT v_id, e.ordinality::int,
         nullif(btrim(coalesce(e.value ->> 'codigo', '')), ''),
         btrim(e.value ->> 'descricao'),
         nullif(btrim(coalesce(e.value ->> 'unidade', '')), ''),
         (e.value ->> 'quantidade')::numeric,
         nullif(e.value ->> 'preco_lista', '')::numeric,
         nullif(e.value ->> 'desconto_pct', '')::numeric,
         (e.value ->> 'preco_unitario')::numeric,
         round((e.value ->> 'quantidade')::numeric * (e.value ->> 'preco_unitario')::numeric, 2),
         e.value ->> 'finalidade',
         nullif(e.value ->> 'material_id', '')::uuid,
         nullif(e.value ->> 'rende_do_material', '')::numeric
    FROM jsonb_array_elements(v_itens) WITH ORDINALITY AS e(value, ordinality);

  -- A conta a pagar da compra (22/12/2026). Sem p.conta (tela antiga), só o registro, como antes.
  IF v_tipo = 'devolucao' THEN
    -- A devolução abate a conta da venda enquanto ela não foi paga. Paga, o dinheiro que volta é entrada no Caixa.
    SELECT c.id INTO v_conta_id
      FROM public.compras_fornecedor v
      JOIN public.contas_pagar c ON c.id = v.conta_pagar_id
     WHERE v.id = v_venda.id AND c.status IN ('aberta', 'atrasada') AND c.valor + v_total >= 0
       FOR UPDATE OF c;
    IF v_conta_id IS NOT NULL THEN
      UPDATE public.contas_pagar
         SET valor = valor + v_total,
             status = CASE WHEN valor + v_total = 0 THEN 'cancelada'::public.status_conta_pagar ELSE status END,
             observacoes = concat_ws(E'\n', nullif(btrim(coalesce(observacoes, '')), ''),
                                     format('%s abateu R$ %s desta conta.', v_documento, public._reais(-v_total)))
       WHERE id = v_conta_id;
    END IF;
  ELSE
    SELECT nome INTO v_forn_nome FROM public.fornecedores WHERE id = v_forn;
    v_conta := public._conta_da_compra(
      p -> 'conta', v_tipo, NULL, v_forn, v_forn_nome, v_total,
      format('%s — %s', v_documento, v_forn_nome),
      CASE WHEN v_materia * 2 >= v_total THEN 'materia_prima' ELSE 'geral' END,
      CASE WHEN coalesce((p ->> 'pago')::boolean, true)
           THEN 'O documento do fornecedor diz que já foi pago: confira e dê baixa em Pagar.' END,
      nullif(btrim(coalesce(p ->> 'forma_pagamento', '')), ''));
    v_conta_id := (v_conta ->> 'conta_id')::uuid;
    IF v_conta ->> 'acao' = 'nao_lancar' THEN
      UPDATE public.compras_fornecedor
         SET observacoes = concat_ws(E'\n', observacoes, 'Sem conta a pagar: ' || (v_conta ->> 'motivo'))
       WHERE id = v_id;
    END IF;
  END IF;
  IF v_conta_id IS NOT NULL THEN
    -- Ligada a uma conta que o financeiro já pagou, a compra está paga, ainda que o documento não diga.
    UPDATE public.compras_fornecedor f
       SET conta_pagar_id = v_conta_id,
           pago = f.pago OR EXISTS (SELECT 1 FROM public.contas_pagar c WHERE c.id = v_conta_id AND c.status = 'paga')
     WHERE f.id = v_id;
  END IF;

  RETURN v_id;
END
$function$;

CREATE OR REPLACE FUNCTION public.excluir_compra_fornecedor(p_id uuid, p_motivo text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_doc record;
  v_itens jsonb;
  v_devolucao text;
  v_conta public.contas_pagar%ROWTYPE;
BEGIN
  IF NOT (public.has_permission(v_uid, 'pagamentos.reverse') OR public.has_permission(v_uid, 'compras.cancel')) THEN
    RAISE EXCEPTION 'Você não pode excluir registro de compra.' USING ERRCODE = '42501';
  END IF;
  IF v_motivo IS NULL OR length(v_motivo) < 5 THEN
    RAISE EXCEPTION 'Diga por que o registro sai (pelo menos 5 letras).' USING ERRCODE = '22023';
  END IF;
  SELECT id, documento, tipo, total, conta_pagar_id INTO v_doc
    FROM public.compras_fornecedor WHERE id = p_id FOR UPDATE;
  IF v_doc.id IS NULL THEN
    RAISE EXCEPTION 'Registro de compra não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  SELECT string_agg(documento, ', ') INTO v_devolucao FROM public.compras_fornecedor WHERE devolve_compra_id = p_id;
  IF v_devolucao IS NOT NULL THEN
    RAISE EXCEPTION 'A % tem devolução registrada (%): exclua a devolução antes.', v_doc.documento, v_devolucao
      USING ERRCODE = '23503';
  END IF;

  -- A conta a pagar que nasceu deste registro sai com ele; conta paga ou com anexo, não (22/12/2026).
  IF v_doc.conta_pagar_id IS NOT NULL THEN
    SELECT * INTO v_conta FROM public.contas_pagar WHERE id = v_doc.conta_pagar_id FOR UPDATE;
    IF v_doc.tipo = 'devolucao' THEN
      IF v_conta.status = 'paga' THEN
        RAISE EXCEPTION 'A conta desta compra já foi paga com o abatimento da %: peça ao administrador para estornar o pagamento antes.', v_doc.documento
          USING ERRCODE = '22023';
      END IF;
      UPDATE public.contas_pagar
         SET valor = valor - v_doc.total,
             status = CASE WHEN status = 'cancelada' THEN 'aberta'::public.status_conta_pagar ELSE status END,
             observacoes = concat_ws(E'\n', nullif(btrim(coalesce(observacoes, '')), ''),
                                     format('%s excluída: o abatimento voltou para a conta.', v_doc.documento))
       WHERE id = v_conta.id;
    ELSIF v_conta.origem_compra = 'compra_fornecedor' AND v_conta.pedido_compra_id IS NULL
          AND NOT EXISTS (SELECT 1 FROM public.compras_fornecedor o WHERE o.conta_pagar_id = v_conta.id AND o.id <> p_id) THEN
      IF v_conta.status = 'paga' THEN
        RAISE EXCEPTION 'A conta a pagar da % já foi paga: peça ao administrador para estornar o pagamento antes.', v_doc.documento
          USING ERRCODE = '22023';
      END IF;
      IF EXISTS (SELECT 1 FROM public.contas_pagar_anexos a WHERE a.conta_pagar_id = v_conta.id) THEN
        RAISE EXCEPTION 'A conta a pagar da % tem arquivo anexado: remova o anexo antes de excluir o registro.', v_doc.documento
          USING ERRCODE = '22023';
      END IF;
      -- O histórico da conta (contas_pagar_historico) guarda a exclusão com valor e vencimento.
      DELETE FROM public.contas_pagar WHERE id = v_conta.id;
    END IF;
  END IF;

  SELECT coalesce(jsonb_agg(to_jsonb(i) - 'compra_id' ORDER BY i.ordem), '[]'::jsonb) INTO v_itens
    FROM public.compras_fornecedor_itens i WHERE i.compra_id = p_id;

  DELETE FROM public.compras_fornecedor WHERE id = p_id;

  -- O gatilho de auditoria acabou de gravar a exclusão; o motivo e os itens
  -- (que saem em cascata, sem auditoria própria) vão na mesma linha.
  UPDATE public.logs_auditoria
     SET detalhes = coalesce(detalhes, '{}'::jsonb) || jsonb_build_object('motivo', v_motivo, 'itens', v_itens)
   WHERE entidade = 'compras_fornecedor' AND entidade_id = p_id AND acao = 'delete' AND created_at = now();
END
$function$;

-- 5. O pedido de compra: linha sem material e a conta no recebimento -----------------------------------
CREATE OR REPLACE FUNCTION public.salvar_pedido_compra(
  p_pedido_id uuid,
  p_fornecedor text,
  p_itens jsonb,
  p_previsao_entrega date DEFAULT NULL,
  p_observacoes text DEFAULT NULL,
  p_enviar boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
DECLARE
  v_pedido public.pedidos_compra%ROWTYPE;
  v_item jsonb;
  v_material uuid;
  v_qtd numeric;
  v_custo numeric;
  v_nome text;
  v_vistos uuid[] := ARRAY[]::uuid[];
  v_linha uuid;
  v_linhas uuid[] := ARRAY[]::uuid[];
  v_total numeric := 0;
  v_fornecedor text := btrim(coalesce(p_fornecedor, ''));
BEGIN
  PERFORM public.require_permission('compras.create');

  IF v_fornecedor = '' THEN
    RAISE EXCEPTION 'Informe o fornecedor.';
  END IF;
  -- "A definir" é o palpite do "Comprar o que falta" da OS: serve para rascunho,
  -- não para pedido registrado.
  IF p_enviar AND lower(v_fornecedor) = 'a definir' THEN
    RAISE EXCEPTION 'Defina o fornecedor antes de registrar o pedido.';
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION 'O pedido precisa de pelo menos um material.';
  END IF;

  -- Confere todas as linhas antes de gravar qualquer uma.
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens) LOOP
    v_material := NULLIF(v_item->>'material_id', '')::uuid;
    v_linha := NULLIF(v_item->>'item_id', '')::uuid;
    IF v_material IS NULL AND v_linha IS NOT NULL THEN
      -- Linha sem material do estoque (brinde da OS): só se corrige a que já existe neste pedido.
      SELECT i.descricao INTO v_nome FROM public.pedido_compra_itens i
       WHERE i.id = v_linha AND i.pedido_id = p_pedido_id AND i.material_id IS NULL;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Um dos itens informados não é deste pedido.';
      END IF;
      IF v_linha = ANY (v_linhas) THEN
        RAISE EXCEPTION 'O item % aparece duas vezes.', v_nome;
      END IF;
      v_linhas := v_linhas || v_linha;
    ELSE
      IF v_material IS NULL THEN
        RAISE EXCEPTION 'Escolha o material de todas as linhas.';
      END IF;
      SELECT m.nome INTO v_nome FROM public.materiais m WHERE m.id = v_material;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'Material não encontrado.';
      END IF;
      IF v_material = ANY (v_vistos) THEN
        RAISE EXCEPTION 'O material % aparece duas vezes. Junte as quantidades numa linha só.', v_nome;
      END IF;
      v_vistos := v_vistos || v_material;
    END IF;
    v_qtd := NULLIF(v_item->>'quantidade', '')::numeric;
    v_custo := NULLIF(v_item->>'custo_unitario', '')::numeric;
    IF v_qtd IS NULL OR v_qtd <= 0 THEN
      RAISE EXCEPTION 'Informe a quantidade de %.', v_nome;
    END IF;
    IF v_custo IS NULL OR v_custo < 0 THEN
      RAISE EXCEPTION 'Informe o custo unitário de %.', v_nome;
    END IF;
    v_total := v_total + v_qtd * v_custo;
  END LOOP;

  IF p_pedido_id IS NULL THEN
    INSERT INTO public.pedidos_compra (fornecedor, status, previsao_entrega, observacoes, created_by)
    VALUES (v_fornecedor,
            CASE WHEN p_enviar THEN 'enviado' ELSE 'rascunho' END,
            p_previsao_entrega,
            NULLIF(btrim(coalesce(p_observacoes, '')), ''),
            auth.uid())
    RETURNING * INTO v_pedido;
  ELSE
    SELECT * INTO v_pedido FROM public.pedidos_compra WHERE id = p_pedido_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Pedido não encontrado.';
    END IF;
    IF v_pedido.status = 'cancelado' THEN
      RAISE EXCEPTION 'O pedido #% foi cancelado e não pode mais ser alterado.', v_pedido.numero;
    END IF;
    -- Depois que algo chegou, o pedido é histórico: o lote e o custo médio já
    -- foram gravados a partir dele.
    IF v_pedido.status IN ('recebido', 'recebido_parcial')
       OR EXISTS (SELECT 1 FROM public.pedido_compra_itens i
                   WHERE i.pedido_id = p_pedido_id AND i.quantidade_recebida > 0) THEN
      RAISE EXCEPTION 'O pedido #% já teve material recebido e não pode mais ser alterado.', v_pedido.numero;
    END IF;

    -- Rascunho vira enviado quando a pessoa registra; enviado não volta a rascunho.
    UPDATE public.pedidos_compra
       SET fornecedor = v_fornecedor,
           previsao_entrega = p_previsao_entrega,
           observacoes = NULLIF(btrim(coalesce(p_observacoes, '')), ''),
           status = CASE WHEN p_enviar THEN 'enviado' ELSE status END,
           updated_at = now()
     WHERE id = p_pedido_id
    RETURNING * INTO v_pedido;

    DELETE FROM public.pedido_compra_itens i
     WHERE i.pedido_id = p_pedido_id
       AND NOT (CASE WHEN i.material_id IS NULL THEN i.id = ANY (v_linhas) ELSE i.material_id = ANY (v_vistos) END);

    UPDATE public.pedido_compra_itens i
       SET quantidade = (e.value->>'quantidade')::numeric, custo_unitario = (e.value->>'custo_unitario')::numeric
      FROM jsonb_array_elements(p_itens) e
     WHERE i.pedido_id = p_pedido_id AND i.material_id IS NULL
       AND NULLIF(e.value->>'material_id', '') IS NULL AND i.id = (e.value->>'item_id')::uuid;
  END IF;

  INSERT INTO public.pedido_compra_itens (pedido_id, material_id, quantidade, custo_unitario)
  SELECT v_pedido.id, (e.value->>'material_id')::uuid, (e.value->>'quantidade')::numeric,
         (e.value->>'custo_unitario')::numeric
    FROM jsonb_array_elements(p_itens) e
   WHERE NULLIF(e.value->>'material_id', '') IS NOT NULL
  ON CONFLICT (pedido_id, material_id)
  DO UPDATE SET quantidade = EXCLUDED.quantidade, custo_unitario = EXCLUDED.custo_unitario;

  RETURN jsonb_build_object(
    'pedido_id', v_pedido.id,
    'numero', v_pedido.numero,
    'status', v_pedido.status,
    'itens', jsonb_array_length(p_itens),
    'total', round(v_total, 2)
  );
END $function$;

CREATE OR REPLACE FUNCTION public.receber_item_compra(p_item_id uuid, p_quantidade numeric, p_custo_unitario numeric DEFAULT NULL::numeric, p_nota text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_item public.pedido_compra_itens%rowtype; v_pedido public.pedidos_compra%rowtype;
        v_entrada jsonb; v_falta numeric; v_pendentes int;
begin
  v_uid := public.require_permission('compras.receive');
  select * into v_item from public.pedido_compra_itens where id = p_item_id for update;
  if not found then raise exception 'Item do pedido não encontrado'; end if;
  select * into v_pedido from public.pedidos_compra where id = v_item.pedido_id for update;
  if v_pedido.status = 'cancelado' then raise exception 'Este pedido foi cancelado.'; end if;
  if p_quantidade is null or p_quantidade <= 0 then raise exception 'Informe a quantidade recebida.'; end if;
  v_falta := v_item.quantidade - v_item.quantidade_recebida;
  if p_quantidade > v_falta then
    raise exception 'O pedido tem % pendente e o recebimento informa %.', v_falta, p_quantidade;
  end if;
  -- Brinde comprado para a OS não tem material: chega direto para o pedido do cliente, sem passar pelo estoque.
  if v_item.material_id is not null then
    v_entrada := public.registrar_entrada_material(
      v_item.material_id, p_quantidade, coalesce(p_custo_unitario, v_item.custo_unitario),
      v_pedido.fornecedor, coalesce(p_nota, 'Pedido de compra #' || v_pedido.numero));
  end if;
  update public.pedido_compra_itens set quantidade_recebida = quantidade_recebida + p_quantidade
   where id = p_item_id;
  select count(*) into v_pendentes from public.pedido_compra_itens i
   where i.pedido_id = v_pedido.id and i.quantidade_recebida < i.quantidade;
  update public.pedidos_compra
     set status = case when v_pendentes = 0 then 'recebido' else 'recebido_parcial' end, updated_at = now()
   where id = v_pedido.id;
  return jsonb_build_object('item_id', p_item_id, 'recebido', p_quantidade,
    'lote_id', v_entrada->'lote_id', 'custo_medio', v_entrada->'custo_medio',
    'pedido_status', case when v_pendentes = 0 then 'recebido' else 'recebido_parcial' end,
    'itens_pendentes', v_pendentes);
end; $function$;

-- Assinatura nova: a de três parâmetros sai, senão o PostgREST não sabe qual chamar. A tela antiga, que manda três,
-- continua valendo pelo DEFAULT.
DROP FUNCTION public.receber_pedido_compra(uuid, jsonb, text);
CREATE FUNCTION public.receber_pedido_compra(
  p_pedido_id uuid, p_itens jsonb, p_nota text DEFAULT NULL::text, p_conta jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_pedido public.pedidos_compra%ROWTYPE;
  v_item jsonb;
  v_item_id uuid;
  v_qtd numeric;
  v_custo numeric;
  v_nota text;
  v_r jsonb;
  v_recebidos int := 0;
  v_falta numeric;
  v_material text;
  v_unidade text;
  v_custo_pedido numeric;
  v_valor numeric := 0;
  v_nf text;
  v_conta jsonb;
BEGIN
  PERFORM public.require_permission('compras.receive');
  -- Receber é dar entrada no estoque, e a entrada exige estoque.entry.
  -- Conferir antes troca o erro do meio do caminho por um aviso claro.
  PERFORM public.require_permission('estoque.entry');

  SELECT * INTO v_pedido FROM public.pedidos_compra WHERE id = p_pedido_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pedido não encontrado.';
  END IF;
  -- Rascunho ainda pode estar com fornecedor "A definir", e a entrada grava o
  -- fornecedor no lote e no cadastro do material. Registrar primeiro.
  IF v_pedido.status = 'rascunho' THEN
    RAISE EXCEPTION 'O pedido #% ainda é rascunho: confira o fornecedor e registre o pedido antes de receber.', v_pedido.numero;
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' THEN
    RAISE EXCEPTION 'Informe o que chegou.';
  END IF;

  -- A NF vai junto com o número do pedido: é o motivo da movimentação de estoque.
  -- Quem digita "NF 123" não pode virar "NF NF 123" no histórico.
  v_nota := 'Pedido de compra #' || v_pedido.numero
            || COALESCE(' — NF ' || NULLIF(regexp_replace(btrim(coalesce(p_nota, '')),
                 '^(nf-?e?|nota fiscal)\s*[:nº°#.-]*\s*', '', 'i'), ''), '');

  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens) LOOP
    v_qtd := COALESCE(NULLIF(v_item->>'quantidade', '')::numeric, 0);
    CONTINUE WHEN v_qtd <= 0;
    v_item_id := NULLIF(v_item->>'item_id', '')::uuid;
    SELECT i.quantidade - i.quantidade_recebida, coalesce(m.nome, i.descricao), coalesce(m.unidade, i.unidade, 'un'),
           i.custo_unitario
      INTO v_falta, v_material, v_unidade, v_custo_pedido
      FROM public.pedido_compra_itens i
      LEFT JOIN public.materiais m ON m.id = i.material_id
     WHERE i.id = v_item_id AND i.pedido_id = p_pedido_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Um dos itens informados não é do pedido #%.', v_pedido.numero;
    END IF;
    -- receber_item_compra também recusa, mas com o número cru ("3.0000"):
    -- aqui a pessoa lê o material e a unidade.
    IF v_qtd > v_falta THEN
      RAISE EXCEPTION 'De %, faltam % % neste pedido e foram informados % %.',
        v_material, trim_scale(v_falta), v_unidade, trim_scale(v_qtd), v_unidade;
    END IF;
    v_custo := NULLIF(v_item->>'custo_unitario', '')::numeric;
    -- A via oficial, item a item: lote, movimentação e custo médio saem de
    -- registrar_entrada_material, chamada por dentro de receber_item_compra.
    v_r := public.receber_item_compra(v_item_id, v_qtd, v_custo, v_nota);
    v_recebidos := v_recebidos + 1;
    v_valor := v_valor + round(v_qtd * coalesce(v_custo, v_custo_pedido), 2);
  END LOOP;

  IF v_recebidos = 0 THEN
    RAISE EXCEPTION 'Informe a quantidade que chegou de pelo menos um item.';
  END IF;

  -- O que chegou vira conta a pagar, na mesma transação da entrada: ou os dois, ou nenhum (22/12/2026).
  -- Uma conta por recebimento. O total da nota (com frete ou desconto) manda sobre a soma dos itens.
  v_nf := NULLIF(regexp_replace(btrim(coalesce(p_nota, '')), '^(nf-?e?|nota fiscal)\s*[:nº°#.-]*\s*', '', 'i'), '');
  v_conta := public._conta_da_compra(
    p_conta, 'pedido', p_pedido_id, v_pedido.fornecedor_id, v_pedido.fornecedor,
    coalesce(round(nullif(p_conta ->> 'valor', '')::numeric, 2), v_valor),
    format('Pedido de compra #%s — %s', v_pedido.numero, v_pedido.fornecedor) || coalesce(' — NF ' || v_nf, ''),
    'materia_prima', NULL, NULL);
  IF v_conta ->> 'acao' = 'nao_lancar' THEN
    UPDATE public.pedidos_compra
       SET observacoes = concat_ws(E'\n', NULLIF(btrim(coalesce(observacoes, '')), ''),
                                   'Recebido sem conta a pagar: ' || (v_conta ->> 'motivo'))
     WHERE id = p_pedido_id;
  END IF;

  RETURN jsonb_build_object(
    'pedido_id', p_pedido_id,
    'numero', v_pedido.numero,
    'itens_recebidos', v_recebidos,
    'pedido_status', v_r->'pedido_status',
    'itens_pendentes', v_r->'itens_pendentes',
    'conta', v_conta
  );
END $function$;

-- 6. O que repor ---------------------------------------------------------------------------------------
/* Mínimo zero = ninguém definiu mínimo: fica fora. Sugestão: até o máximo do cadastro; sem máximo, o dobro do mínimo. */
CREATE FUNCTION public.materiais_abaixo_do_minimo()
RETURNS TABLE(material_id uuid, material text, unidade text, estoque numeric, minimo numeric, em_pedido numeric,
              sugerido numeric, ultimo_custo numeric, fornecedor text, fornecedor_id uuid)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := public.require_permission('compras.create');
  v_ve_custo boolean := public.has_permission(v_uid, 'estoque.cost.read') OR public.can_see_financials(v_uid);
BEGIN
  RETURN QUERY
  SELECT m.id, m.nome, m.unidade, coalesce(m.estoque, 0), m.estoque_minimo, p.qtd,
         greatest(greatest(coalesce(m.estoque_maximo, m.estoque_minimo * 2), m.estoque_minimo) - coalesce(m.estoque, 0) - p.qtd, 0),
         CASE WHEN v_ve_custo THEN coalesce(nullif(m.custo_unitario, 0), m.custo_medio) END,
         coalesce(f.nome, m.fornecedor), coalesce(m.fornecedor_id, f.id)
    FROM public.materiais m
    LEFT JOIN public.fornecedores f ON f.id = coalesce(m.fornecedor_id, public._fornecedor_do_cadastro(m.fornecedor))
    CROSS JOIN LATERAL (
      SELECT coalesce(sum(i.quantidade - i.quantidade_recebida), 0) AS qtd
        FROM public.pedido_compra_itens i JOIN public.pedidos_compra pc ON pc.id = i.pedido_id
       WHERE i.material_id = m.id AND pc.status IN ('rascunho', 'enviado', 'recebido_parcial')) p
   WHERE m.status = 'ativo' AND m.estoque_minimo > 0 AND coalesce(m.estoque, 0) <= m.estoque_minimo
   ORDER BY coalesce(f.nome, m.fornecedor) NULLS LAST, m.nome;
END $function$;

-- 7. O que falta comprar para a OS, com os brindes -----------------------------------------------------
CREATE FUNCTION public.brindes_da_os(p_os_id uuid)
RETURNS TABLE(os_item_id uuid, descricao text, unidade text, necessario numeric, pedido numeric, recebido numeric,
              faltante numeric, fornecedor text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT i.id, i.descricao, i.unidade, i.quantidade, c.pedido, c.recebido, greatest(i.quantidade - c.pedido, 0),
         CASE WHEN public.has_permission(auth.uid(), 'compras.read') THEN i.produto_snapshot ->> 'fornecedor' END
    FROM public.itens_os i
    CROSS JOIN LATERAL (
      -- Pedido cancelado só conta pelo que chegou dele.
      SELECT coalesce(sum(CASE WHEN pc.status = 'cancelado' THEN pi.quantidade_recebida ELSE pi.quantidade END), 0) AS pedido,
             coalesce(sum(pi.quantidade_recebida), 0) AS recebido
        FROM public.pedido_compra_itens pi JOIN public.pedidos_compra pc ON pc.id = pi.pedido_id
       WHERE pi.os_item_id = i.id) c
   WHERE i.os_id = p_os_id AND i.produto_snapshot ->> 'origem' = 'catalogo_fornecedor'
     AND public.is_staff(auth.uid())
   ORDER BY i.ordem
$function$;

CREATE FUNCTION public.comprar_falta_da_os(p_os_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := public.require_permission('compras.create');
  -- Quem não vê custo abre o rascunho com custo zero, e o comprador preenche em Compras.
  v_ve_custo boolean := public.has_permission(v_uid, 'estoque.cost.read') OR public.can_see_financials(v_uid);
  v_status text;
  v_f record;
  v_pedido public.pedidos_compra%ROWTYPE;
  v_pedidos jsonb := '[]'::jsonb;
BEGIN
  -- A trava na OS faz o segundo clique esperar e encontrar os rascunhos do primeiro.
  SELECT status::text INTO v_status FROM public.ordens_servico WHERE id = p_os_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Ordem de serviço não encontrada.'; END IF;
  IF v_status IN ('concluido', 'faturado', 'cancelado') THEN
    RAISE EXCEPTION 'Esta OS já foi encerrada: não há o que comprar para ela.';
  END IF;

  FOR v_f IN
    WITH falta AS (
      SELECT f.material_id, NULL::uuid AS os_item_id, NULL::uuid AS catalogo_item_id, NULL::text AS descricao,
             NULL::text AS unidade,
             f.faltante - coalesce((SELECT sum(pi.quantidade - pi.quantidade_recebida)
                                      FROM public.pedido_compra_itens pi JOIN public.pedidos_compra pc ON pc.id = pi.pedido_id
                                     WHERE pc.os_id = p_os_id AND pi.material_id = f.material_id
                                       AND pc.status IN ('rascunho', 'enviado', 'recebido_parcial')), 0) AS quantidade,
             CASE WHEN v_ve_custo THEN coalesce(nullif(m.custo_unitario, 0), m.custo_medio, 0) ELSE 0 END AS custo,
             coalesce(nullif(btrim(m.fornecedor), ''), 'A definir') AS fornecedor
        FROM (SELECT x.material_id, max(x.faltante) AS faltante FROM public.materiais_faltantes_os(p_os_id) x GROUP BY 1) f
        JOIN public.materiais m ON m.id = f.material_id
      UNION ALL
      SELECT NULL, b.os_item_id,
             (SELECT fi.id FROM public.fornecedor_itens fi WHERE fi.id::text = i.produto_snapshot ->> 'catalogo_item_id'),
             b.descricao || coalesce(' (código ' || nullif(i.produto_snapshot ->> 'codigo_fornecedor', '') || ')', ''),
             b.unidade, b.faltante, CASE WHEN v_ve_custo THEN coalesce(i.custo_unitario, 0) ELSE 0 END,
             coalesce(nullif(btrim(i.produto_snapshot ->> 'fornecedor'), ''), 'A definir')
        FROM public.brindes_da_os(p_os_id) b JOIN public.itens_os i ON i.id = b.os_item_id
    )
    SELECT fornecedor, jsonb_agg(to_jsonb(falta)) AS itens, count(*) AS n FROM falta WHERE quantidade > 0
     GROUP BY fornecedor ORDER BY fornecedor
  LOOP
    INSERT INTO public.pedidos_compra (fornecedor, status, os_id, created_by)
    VALUES (v_f.fornecedor, 'rascunho', p_os_id, v_uid) RETURNING * INTO v_pedido;
    INSERT INTO public.pedido_compra_itens
      (pedido_id, material_id, os_item_id, catalogo_item_id, descricao, unidade, quantidade, custo_unitario)
    SELECT v_pedido.id, x.material_id, x.os_item_id, x.catalogo_item_id, x.descricao, x.unidade, x.quantidade, x.custo
      FROM jsonb_to_recordset(v_f.itens) AS x(material_id uuid, os_item_id uuid, catalogo_item_id uuid, descricao text,
                                              unidade text, quantidade numeric, custo numeric);
    v_pedidos := v_pedidos || jsonb_build_object('id', v_pedido.id, 'numero', v_pedido.numero,
                                                 'fornecedor', v_pedido.fornecedor, 'itens', v_f.n);
  END LOOP;

  IF jsonb_array_length(v_pedidos) = 0 THEN
    RAISE EXCEPTION 'Nada a comprar: o que falta nesta OS já está em pedido de compra.';
  END IF;
  RETURN jsonb_build_object('pedidos', v_pedidos);
END $function$;

-- 8. Ponto de equilíbrio: compra de material não é custo fixo ------------------------------------------
-- O material já entra na conta pelo percentual do preço. Troca só um trecho do texto vivo, para não desfazer mudança
-- feita por outra migração na mesma função.
DO $p$
DECLARE
  v_def text := pg_get_functiondef('public.ponto_de_equilibrio(date)'::regprocedure);
  v_antes text := 'FROM public.contas_pagar WHERE vencimento >= v_ini AND vencimento < v_fim';
BEGIN
  IF (length(v_def) - length(replace(v_def, v_antes, ''))) / length(v_antes) <> 1 THEN
    RAISE EXCEPTION 'ponto_de_equilibrio mudou desde a revisão: conferir o trecho do custo fixo';
  END IF;
  EXECUTE replace(v_def, v_antes, v_antes || '
    AND NOT (categoria = ''materia_prima''
             AND (origem_compra IS NOT NULL OR pedido_compra_id IS NOT NULL
                  OR EXISTS (SELECT 1 FROM public.compras_fornecedor cf WHERE cf.conta_pagar_id = contas_pagar.id)))');
END $p$;

-- 9. Quem chama o quê ----------------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.tg_liga_ao_fornecedor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tg_compra_paga_com_a_conta() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._nome_comparavel(text), public._fornecedor_do_cadastro(text), public._reais(numeric),
  public._conta_parecida(text, uuid, text, numeric, uuid),
  public._conta_da_compra(jsonb, text, uuid, uuid, text, numeric, text, text, text, text)
  FROM PUBLIC, anon, authenticated;
-- Receber item a item, por fora do pedido, deixaria a compra sem conta: só receber_pedido_compra chama.
REVOKE ALL ON FUNCTION public.receber_item_compra(uuid, numeric, numeric, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.receber_pedido_compra(uuid, jsonb, text, jsonb), public.materiais_abaixo_do_minimo(),
  public.brindes_da_os(uuid), public.comprar_falta_da_os(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.receber_pedido_compra(uuid, jsonb, text, jsonb), public.materiais_abaixo_do_minimo(),
  public.brindes_da_os(uuid), public.comprar_falta_da_os(uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;

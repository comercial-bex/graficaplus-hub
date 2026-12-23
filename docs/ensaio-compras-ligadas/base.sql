-- Base do ensaio: as tabelas que a migração toca, com as colunas do banco vivo (22/12/2026) que as funções leem, e o texto
-- vivo das funções que ela substitui (o md5 é conferido pela própria migração). Dados inventados. Só para banco descartável.
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
CREATE TYPE status_conta_pagar AS ENUM ('aberta', 'paga', 'atrasada', 'cancelada');
CREATE TYPE app_role AS ENUM ('admin', 'gestor', 'financeiro', 'estoque', 'vendedor');
CREATE TABLE usuarios (id uuid PRIMARY KEY, nome text);
CREATE TABLE user_roles (user_id uuid, role app_role);
CREATE TABLE perfil_permissoes (perfil text, permissao text);
-- As chaves de cada papel, como no banco vivo.
INSERT INTO perfil_permissoes SELECT unnest(string_to_array(p, ',')), k FROM (VALUES
  ('compras.read','gestor,estoque,financeiro,admin'), ('compras.create','gestor,estoque,admin'), ('compras.cancel','gestor,admin'),
  ('compras.receive','gestor,estoque,admin'), ('estoque.entry','admin,estoque,gestor'), ('estoque.cost.read','admin,estoque,gestor'),
  ('financeiro.read','admin,gestor,financeiro'), ('pagamentos.create','admin,vendedor,financeiro'),
  ('pagamentos.reverse','admin,financeiro')) t(k, p);
CREATE FUNCTION _reais(p numeric) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO '' AS $function$
  SELECT 'R$ ' || translate(to_char(coalesce(p, 0), 'FM999,999,990.00'), ',.', '.,')
$function$;
CREATE FUNCTION hoje_br() RETURNS date LANGUAGE sql STABLE AS $$ SELECT (now() AT TIME ZONE 'America/Belem')::date $$;
CREATE FUNCTION has_role(u uuid, r app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = u AND role = r) $$;
CREATE FUNCTION has_permission(u uuid, p text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT EXISTS (SELECT 1 FROM user_roles ur JOIN perfil_permissoes pp ON pp.perfil = ur.role::text WHERE ur.user_id = u AND pp.permissao = p) $$;
CREATE FUNCTION is_staff(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = u) $$;
CREATE FUNCTION can_see_financials(u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$ SELECT has_permission(u, 'financeiro.read') $$;
CREATE FUNCTION require_permission(_permission text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Usuário não autenticado'; END IF;
IF NOT has_permission(auth.uid(), _permission) THEN RAISE EXCEPTION 'Permissão necessária: %', _permission; END IF; RETURN auth.uid(); END $$;

CREATE TABLE logs_auditoria (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), usuario_id uuid, entidade text, entidade_id uuid, acao text, detalhes jsonb, created_at timestamptz DEFAULT now());
CREATE TABLE fornecedores (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text NOT NULL, razao_social text, ativo boolean NOT NULL DEFAULT true);
CREATE TABLE fornecedor_itens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text);
CREATE TABLE materiais (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nome text NOT NULL, unidade text NOT NULL DEFAULT 'un', estoque numeric NOT NULL DEFAULT 0,
  custo_unitario numeric, estoque_minimo numeric NOT NULL DEFAULT 10, fornecedor text, custo_medio numeric, estoque_maximo numeric, status text NOT NULL DEFAULT 'ativo');
CREATE TABLE material_lotes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), material_id uuid, quantidade numeric, quantidade_reservada numeric DEFAULT 0, fornecedor text);
CREATE TABLE ordens_servico (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), numero int, status text NOT NULL DEFAULT 'entrada');
CREATE TABLE itens_os (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid NOT NULL, descricao text NOT NULL, quantidade numeric NOT NULL DEFAULT 1,
  unidade text NOT NULL DEFAULT 'un', custo_unitario numeric NOT NULL DEFAULT 0, ordem int NOT NULL DEFAULT 0, produto_snapshot jsonb NOT NULL DEFAULT '{}');
CREATE TABLE os_materiais_previstos (os_id uuid, material_id uuid, quantidade numeric, unidade text);
CREATE TABLE pedidos_compra (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), numero serial UNIQUE, fornecedor text NOT NULL,
  status text NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho','enviado','recebido_parcial','recebido','cancelado')), previsao_entrega date, observacoes text,
  os_id uuid REFERENCES ordens_servico(id) ON DELETE SET NULL, created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE pedido_compra_itens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), pedido_id uuid NOT NULL REFERENCES pedidos_compra(id) ON DELETE CASCADE,
  material_id uuid NOT NULL REFERENCES materiais(id), quantidade numeric NOT NULL CHECK (quantidade > 0), quantidade_recebida numeric NOT NULL DEFAULT 0,
  custo_unitario numeric NOT NULL CHECK (custo_unitario >= 0), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (pedido_id, material_id));
CREATE TABLE compras_fornecedor (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), fornecedor_id uuid NOT NULL REFERENCES fornecedores(id), documento text NOT NULL,
  tipo text NOT NULL, data_operacao timestamptz NOT NULL, comprador_nome text NOT NULL, comprador_cnpj text, codigo_cliente text, forma_pagamento text,
  condicao_pagamento text, pago boolean NOT NULL DEFAULT false, total_bruto numeric NOT NULL, desconto numeric NOT NULL DEFAULT 0, total numeric NOT NULL,
  devolve_compra_id uuid REFERENCES compras_fornecedor(id) ON DELETE RESTRICT, observacoes text, fonte text, created_by uuid, created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fornecedor_id, documento));
CREATE TABLE compras_fornecedor_itens (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), compra_id uuid NOT NULL REFERENCES compras_fornecedor(id) ON DELETE CASCADE,
  ordem int, codigo text, descricao text NOT NULL, unidade text, quantidade numeric, preco_lista numeric, desconto_pct numeric, preco_unitario numeric, total numeric,
  finalidade text, material_id uuid, rende_do_material numeric);
CREATE TABLE contas_pagar (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), descricao text NOT NULL, fornecedor text, categoria text NOT NULL DEFAULT 'geral',
  valor numeric NOT NULL DEFAULT 0, vencimento date NOT NULL DEFAULT hoje_br(), data_pagamento date, status status_conta_pagar NOT NULL DEFAULT 'aberta', forma_pagamento text,
  observacoes text, created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), compromisso_id uuid, parcela_numero int);
CREATE TABLE contas_pagar_anexos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_pagar_id uuid REFERENCES contas_pagar(id) ON DELETE CASCADE);
-- RLS como no banco vivo: quem cuida do estoque não vê nem lança conta a pagar pela tabela.
ALTER TABLE contas_pagar ENABLE ROW LEVEL SECURITY;
CREATE POLICY fin ON contas_pagar USING (can_see_financials(auth.uid())) WITH CHECK (can_see_financials(auth.uid()) AND has_permission(auth.uid(), 'pagamentos.create'));
ALTER TABLE pedidos_compra ENABLE ROW LEVEL SECURITY; ALTER TABLE pedido_compra_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY w ON pedidos_compra USING (has_permission(auth.uid(), 'compras.create')) WITH CHECK (has_permission(auth.uid(), 'compras.create'));
CREATE POLICY w ON pedido_compra_itens USING (has_permission(auth.uid(), 'compras.create')) WITH CHECK (has_permission(auth.uid(), 'compras.create'));
GRANT USAGE ON SCHEMA public TO authenticated, anon; GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated; GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- A entrada no estoque, reduzida ao que o ensaio confere: lote, saldo, custo e fornecedor do material.
CREATE FUNCTION registrar_entrada_material(p_material_id uuid, p_quantidade numeric, p_custo_unitario numeric, p_fornecedor text DEFAULT NULL, p_nota text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_lote uuid; BEGIN
  PERFORM require_permission('estoque.entry');
  INSERT INTO material_lotes (material_id, quantidade, fornecedor) VALUES (p_material_id, p_quantidade, p_fornecedor) RETURNING id INTO v_lote;
  UPDATE materiais SET estoque = estoque + p_quantidade, custo_unitario = p_custo_unitario, custo_medio = p_custo_unitario,
         fornecedor = coalesce(nullif(btrim(coalesce(p_fornecedor, '')), ''), fornecedor) WHERE id = p_material_id;
  RETURN jsonb_build_object('lote_id', v_lote, 'custo_medio', p_custo_unitario); END $$;
CREATE FUNCTION materiais_faltantes_os(p_os_id uuid) RETURNS TABLE(material_id uuid, material text, unidade text, necessario numeric, disponivel numeric, faltante numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.material_id, m.nome, m.unidade, sum(p.quantidade), m.estoque, greatest(sum(p.quantidade) - m.estoque, 0)
    FROM os_materiais_previstos p JOIN materiais m ON m.id = p.material_id WHERE p.os_id = p_os_id GROUP BY 1, 2, 3, 5 $$;
-- Só o trecho do custo fixo, com o texto do banco vivo.
CREATE FUNCTION ponto_de_equilibrio(p_mes date DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_ini date := date_trunc('month', coalesce(p_mes, hoje_br()))::date; v_fim date := (date_trunc('month', coalesce(p_mes, hoje_br())) + interval '1 month')::date; v_custo_fixo numeric;
BEGIN
  SELECT COALESCE(sum(valor), 0) INTO v_custo_fixo
  FROM public.contas_pagar WHERE vencimento >= v_ini AND vencimento < v_fim;
  RETURN jsonb_build_object('custo_fixo', v_custo_fixo);
END $$;

-- Texto vivo das funções que a migração substitui ---------------------------------------------------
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
  v_entrada := public.registrar_entrada_material(
    v_item.material_id, p_quantidade, coalesce(p_custo_unitario, v_item.custo_unitario),
    v_pedido.fornecedor, coalesce(p_nota, 'Pedido de compra #' || v_pedido.numero));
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

CREATE OR REPLACE FUNCTION public.receber_pedido_compra(
  p_pedido_id uuid,
  p_itens jsonb,
  p_nota text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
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
BEGIN
  PERFORM public.require_permission('compras.receive');
  -- Receber é dar entrada no estoque, e a entrada exige estoque.entry.
  -- Conferir antes troca o erro do meio do caminho por um aviso claro.
  PERFORM public.require_permission('estoque.entry');

  SELECT * INTO v_pedido FROM public.pedidos_compra WHERE id = p_pedido_id;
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
    SELECT i.quantidade - i.quantidade_recebida, m.nome, coalesce(m.unidade, 'un')
      INTO v_falta, v_material, v_unidade
      FROM public.pedido_compra_itens i
      JOIN public.materiais m ON m.id = i.material_id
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
  END LOOP;

  IF v_recebidos = 0 THEN
    RAISE EXCEPTION 'Informe a quantidade que chegou de pelo menos um item.';
  END IF;

  RETURN jsonb_build_object(
    'pedido_id', p_pedido_id,
    'numero', v_pedido.numero,
    'itens_recebidos', v_recebidos,
    'pedido_status', v_r->'pedido_status',
    'itens_pendentes', v_r->'itens_pendentes'
  );
END $function$;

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
     WHERE i.pedido_id = p_pedido_id AND NOT (i.material_id = ANY (v_vistos));
  END IF;

  INSERT INTO public.pedido_compra_itens (pedido_id, material_id, quantidade, custo_unitario)
  SELECT v_pedido.id, (e.value->>'material_id')::uuid, (e.value->>'quantidade')::numeric,
         (e.value->>'custo_unitario')::numeric
    FROM jsonb_array_elements(p_itens) e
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
BEGIN
  IF NOT (public.has_permission(v_uid, 'pagamentos.reverse') OR public.has_permission(v_uid, 'compras.cancel')) THEN
    RAISE EXCEPTION 'Você não pode excluir registro de compra.' USING ERRCODE = '42501';
  END IF;
  IF v_motivo IS NULL OR length(v_motivo) < 5 THEN
    RAISE EXCEPTION 'Diga por que o registro sai (pelo menos 5 letras).' USING ERRCODE = '22023';
  END IF;
  SELECT id, documento INTO v_doc FROM public.compras_fornecedor WHERE id = p_id;
  IF v_doc.id IS NULL THEN
    RAISE EXCEPTION 'Registro de compra não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  SELECT string_agg(documento, ', ') INTO v_devolucao FROM public.compras_fornecedor WHERE devolve_compra_id = p_id;
  IF v_devolucao IS NOT NULL THEN
    RAISE EXCEPTION 'A % tem devolução registrada (%): exclua a devolução antes.', v_doc.documento, v_devolucao
      USING ERRCODE = '23503';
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

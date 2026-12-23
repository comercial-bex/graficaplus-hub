-- =====================================================================================================
-- COMPRA PARCELADA: UMA CONTA A PAGAR POR PARCELA (22/12/2026)
--
-- APLICADA no banco vivo em 22/12/2026, com o sim do dono, ANTES de publicar a tela: a tela nova lê contas_pagar.parcela_grupo; a
-- tela antiga continua funcionando com o banco novo. Ensaio local (Postgres 16):
--   bash docs/ensaio-compras-ligadas/rodar.sh
--
-- O QUE FALTAVA
--   A compra ligada ao contas a pagar (20261222160000) nascia como UMA conta, com um vencimento, mesmo comprada em 3x.
--
-- O QUE ESTA MIGRAÇÃO FAZ
--   1. _conta_da_compra aceita {"acao": "lancar", "parcelas": [{"vencimento": "...", "valor": 100}, ...]}: uma conta por
--      parcela, com número e vencimento. Sem "valor" em nenhuma, o banco divide o total, e os centavos que sobram vão na
--      primeira. Com valor, a soma tem de bater com o total. Sem "parcelas", tudo como antes.
--   2. As parcelas da mesma compra têm o mesmo parcela_grupo, que é o id da PRIMEIRA. A compra continua apontando para
--      uma conta só (conta_pagar_id): a primeira. Quem precisa de todas usa _contas_da_compra(conta).
--   3. Conta repetida: a compra parcelada é comparada pela SOMA das parcelas. E parcela com o mesmo valor e vencimento de
--      uma conta já digitada também para, com "so_parcela" no aviso (não dá para ligar a compra inteira a um boleto).
--   4. Devolução abate da última parcela em aberto para a primeira, e guarda quanto tirou de cada uma (abatimentos), para
--      a exclusão devolver certo. O que passa do que está em aberto fica escrito na devolução.
--   5. A compra vira "paga" quando a última parcela é paga. Excluir o registro tira todas as parcelas, ou nenhuma.
--
-- O QUE NÃO MUDA
--   Nenhuma linha é alterada: compra já lançada com uma conta só continua com ela.
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $g$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public._conta_parecida(text, uuid, text, numeric, uuid)', 'eab4a9551d8fbb254eaac152bb634b7d'),
    ('public._conta_da_compra(jsonb, text, uuid, uuid, text, numeric, text, text, text, text)', '3a90c7046a78d6e5eb344724c8afe778'),
    ('public.tg_compra_paga_com_a_conta()', '1b5ff9eea8023f4e7cc9451a8b118a3d'),
    ('public.registrar_compra_fornecedor(jsonb)', '7e39a7dc60cbbaa6e166fed2fc3c722f'),
    ('public.excluir_compra_fornecedor(uuid, text)', 'f6951080258bd536132fd68650ae6e40')) t(f, vivo)
  LOOP
    IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure(r.f)) IS DISTINCT FROM r.vivo THEN
      RAISE EXCEPTION '% não existe ou mudou desde a revisão (ou esta migração já rodou): refazer o ensaio', r.f;
    END IF;
  END LOOP;
END $g$;

-- 1. Colunas -------------------------------------------------------------------------------------------
-- parcela_numero já existe (parcelas de compromisso); a parcela de compra usa a mesma coluna.
ALTER TABLE public.contas_pagar ADD COLUMN parcela_grupo uuid;
ALTER TABLE public.compras_fornecedor ADD COLUMN abatimentos jsonb;
CREATE INDEX contas_pagar_parcela_grupo_idx ON public.contas_pagar (parcela_grupo) WHERE parcela_grupo IS NOT NULL;
COMMENT ON COLUMN public.contas_pagar.parcela_grupo IS
  'Parcelas da mesma compra: o id da primeira parcela, inclusive nela mesma. Nulo = conta única ou parcela de compromisso.';
COMMENT ON COLUMN public.compras_fornecedor.abatimentos IS
  'Só na devolução: quanto ela tirou de cada conta em aberto, [{"conta_id", "valor"}]. É o que a exclusão devolve.';

/* Todas as contas da compra, a partir da conta para a qual ela aponta: a própria, ou as parcelas do grupo. */
CREATE FUNCTION public._contas_da_compra(p_conta_id uuid) RETURNS SETOF public.contas_pagar
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$ SELECT c.* FROM public.contas_pagar c WHERE c.id = p_conta_id OR c.parcela_grupo = p_conta_id $function$;

/* Paga por inteiro. Parcela cancelada (a devolução a zerou) não segura; tudo cancelado não é "paga". */
CREATE FUNCTION public._compra_quitada(p_conta_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT coalesce(bool_and(status IN ('paga', 'cancelada')) AND bool_or(status = 'paga'), false)
    FROM public._contas_da_compra(p_conta_id)
$function$;

-- 2. A conta repetida ----------------------------------------------------------------------------------
/* Igual à de 20261222160000, menos o valor: a compra parcelada aparece uma vez, pela primeira parcela e pela soma. */
CREATE OR REPLACE FUNCTION public._conta_parecida(p_tipo text, p_fornecedor_id uuid, p_fornecedor text, p_valor numeric, p_conta_id uuid DEFAULT NULL)
RETURNS SETOF public.contas_pagar
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT c.* FROM public.contas_pagar c
   WHERE (p_conta_id IS NULL OR c.id = p_conta_id)
     AND c.status <> 'cancelada' AND c.compromisso_id IS NULL
     AND CASE WHEN c.parcela_grupo IS NULL THEN c.valor = p_valor
              ELSE c.parcela_grupo = c.id
                   AND p_valor = (SELECT sum(g.valor) FROM public._contas_da_compra(c.id) g WHERE g.status <> 'cancelada') END
     AND (c.fornecedor_id = p_fornecedor_id
          OR public._nome_comparavel(c.fornecedor) = public._nome_comparavel(p_fornecedor)
          OR (p_fornecedor_id IS NOT NULL AND public._fornecedor_do_cadastro(c.fornecedor) = p_fornecedor_id))
     AND (c.created_at > now() - interval '60 days' OR abs(c.vencimento - public.hoje_br()) <= 45)
     AND NOT (p_tipo = 'pedido' AND c.pedido_compra_id IS NOT NULL)
     AND NOT EXISTS (SELECT 1 FROM public.compras_fornecedor f WHERE f.conta_pagar_id = c.id AND f.tipo = p_tipo)
   ORDER BY c.created_at DESC
$function$;

-- 3. A conta, ou as parcelas ---------------------------------------------------------------------------
/*
 * p_conta, escolhido na tela:
 *   {"acao": "lancar", "vencimento": "2027-01-10", "confirmar_outra": false}
 *   {"acao": "lancar", "parcelas": [{"vencimento": "2027-01-10", "valor": 100}, ...], "confirmar_outra": false}
 *   {"acao": "ligar", "conta_id": "..."}      a conta já estava lançada (parcelada: a primeira parcela)
 *   {"acao": "nao_lancar", "motivo": "..."}
 * Continua interna: só as funções da compra a chamam, depois de conferir a permissão delas.
 */
CREATE OR REPLACE FUNCTION public._conta_da_compra(
  p_conta jsonb, p_tipo text, p_pedido_id uuid, p_fornecedor_id uuid, p_fornecedor text, p_valor numeric,
  p_descricao text, p_categoria text, p_observacoes text, p_forma_pagamento text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_acao text := p_conta ->> 'acao';
  v_motivo text := btrim(coalesce(p_conta ->> 'motivo', ''));
  v_parcelas jsonb := coalesce(nullif(p_conta -> 'parcelas', 'null'::jsonb), '[]'::jsonb);
  v_n int;
  v_com_valor int;
  v_vencs date[];
  v_valores numeric[];
  v_so_parcela boolean := false;
  v_primeira uuid := gen_random_uuid();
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
      UPDATE public.contas_pagar SET pedido_compra_id = p_pedido_id WHERE id = v_c.id OR parcela_grupo = v_c.id;
    END IF;
    RETURN jsonb_build_object('acao', v_acao, 'conta_id', v_c.id, 'valor', p_valor, 'vencimento', v_c.vencimento,
                              'parcelas', (SELECT count(*) FROM public._contas_da_compra(v_c.id)));
  END IF;

  -- À vista é uma parcela só, sem número nem grupo.
  IF jsonb_typeof(v_parcelas) <> 'array' THEN
    RAISE EXCEPTION 'As parcelas vieram em formato inválido.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(v_parcelas) = 0 THEN
    v_parcelas := jsonb_build_array(jsonb_build_object('vencimento', p_conta ->> 'vencimento'));
  END IF;
  v_n := jsonb_array_length(v_parcelas);
  IF v_n > 24 THEN
    RAISE EXCEPTION 'No máximo 24 parcelas.' USING ERRCODE = '22023';
  END IF;
  SELECT array_agg(nullif(e.value ->> 'vencimento', '')::date ORDER BY e.ordinality),
         array_agg(round(nullif(e.value ->> 'valor', '')::numeric, 2) ORDER BY e.ordinality),
         count(nullif(e.value ->> 'valor', ''))
    INTO v_vencs, v_valores, v_com_valor
    FROM jsonb_array_elements(v_parcelas) WITH ORDINALITY AS e(value, ordinality);

  FOR i IN 1..v_n LOOP
    IF v_vencs[i] IS NULL THEN
      RAISE EXCEPTION '%', CASE WHEN v_n = 1 THEN 'Informe o vencimento da conta a pagar.'
                                ELSE format('Informe o vencimento da parcela %s.', i) END USING ERRCODE = '22023';
    END IF;
    -- As outras parcelas vêm depois da primeira: o limite delas é maior.
    IF v_vencs[i] > public.hoje_br() + (CASE WHEN i = 1 THEN 730 ELSE 1500 END) OR v_vencs[i] < public.hoje_br() - 730 THEN
      RAISE EXCEPTION 'Confira o ano do vencimento: %.', to_char(v_vencs[i], 'DD/MM/YYYY') USING ERRCODE = '22023';
    END IF;
    IF i > 1 AND v_vencs[i] <= v_vencs[i - 1] THEN
      RAISE EXCEPTION 'A parcela % precisa vencer depois da parcela %.', i, i - 1 USING ERRCODE = '22023';
    END IF;
  END LOOP;

  IF v_com_valor = 0 THEN
    v_valores := array_fill(trunc(p_valor / v_n, 2), ARRAY[v_n]);
    v_valores[1] := p_valor - v_valores[1] * (v_n - 1);
  ELSIF v_com_valor <> v_n THEN
    RAISE EXCEPTION 'Informe o valor de todas as parcelas, ou de nenhuma.' USING ERRCODE = '22023';
  END IF;
  IF (SELECT min(x) FROM unnest(v_valores) x) <= 0 THEN
    RAISE EXCEPTION 'Toda parcela precisa ter valor maior que zero.' USING ERRCODE = '22023';
  END IF;
  IF (SELECT sum(x) FROM unnest(v_valores) x) <> p_valor THEN
    RAISE EXCEPTION 'As parcelas somam %, e a compra é de %.',
      public._reais((SELECT sum(x) FROM unnest(v_valores) x)), public._reais(p_valor) USING ERRCODE = '22023';
  END IF;

  IF NOT coalesce((p_conta ->> 'confirmar_outra')::boolean, false) THEN
    SELECT * INTO v_c FROM public._conta_parecida(p_tipo, p_fornecedor_id, p_fornecedor, p_valor) LIMIT 1;
    IF v_c.id IS NULL AND v_n > 1 THEN
      -- O boleto de uma parcela que alguém já digitou à mão.
      SELECT c.* INTO v_c
        FROM unnest(v_vencs, v_valores) AS p(venc, valor)
        CROSS JOIN LATERAL public._conta_parecida(p_tipo, p_fornecedor_id, p_fornecedor, p.valor) c
       WHERE c.vencimento = p.venc AND c.parcela_grupo IS NULL
       ORDER BY p.venc LIMIT 1;
      v_so_parcela := v_c.id IS NOT NULL;
    END IF;
    IF v_c.id IS NOT NULL THEN
      RAISE EXCEPTION 'Já existe uma conta de % deste fornecedor (%, vencimento %).',
        public._reais(CASE WHEN v_so_parcela THEN v_c.valor ELSE p_valor END), v_c.descricao, to_char(v_c.vencimento, 'DD/MM/YYYY')
        USING ERRCODE = 'CP001',
              DETAIL = jsonb_build_object('conta_id', v_c.id, 'descricao', v_c.descricao,
                                          'valor', CASE WHEN v_so_parcela THEN v_c.valor ELSE p_valor END,
                                          'vencimento', v_c.vencimento, 'so_parcela', v_so_parcela,
                                          'paga', CASE WHEN v_so_parcela THEN v_c.status = 'paga'
                                                       ELSE public._compra_quitada(v_c.id) END)::text;
    END IF;
  END IF;

  INSERT INTO public.contas_pagar (id, descricao, fornecedor, fornecedor_id, categoria, valor, vencimento, forma_pagamento,
                                   observacoes, created_by, pedido_compra_id, origem_compra, parcela_grupo, parcela_numero)
  SELECT CASE WHEN p.n = 1 THEN v_primeira ELSE gen_random_uuid() END,
         p_descricao || CASE WHEN v_n > 1 THEN format(' (%s/%s)', p.n, v_n) ELSE '' END,
         p_fornecedor, p_fornecedor_id, p_categoria, p.valor, p.venc, p_forma_pagamento,
         p_observacoes, auth.uid(), p_pedido_id,
         CASE WHEN p_tipo = 'pedido' THEN 'pedido_compra' ELSE 'compra_fornecedor' END,
         CASE WHEN v_n > 1 THEN v_primeira END, CASE WHEN v_n > 1 THEN p.n END
    FROM unnest(v_vencs, v_valores) WITH ORDINALITY AS p(venc, valor, n);
  RETURN jsonb_build_object('acao', v_acao, 'conta_id', v_primeira, 'valor', p_valor, 'vencimento', v_vencs[1], 'parcelas', v_n);
END $function$;

/* A compra passa a paga quando a última parcela é paga (ou a que faltava é cancelada), e volta no estorno de qualquer uma. */
CREATE OR REPLACE FUNCTION public.tg_compra_paga_com_a_conta() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_ref uuid := coalesce(NEW.parcela_grupo, NEW.id);
  v_pago boolean;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NULL; END IF;
  -- Duas pessoas pagando as duas últimas parcelas ao mesmo tempo: a segunda espera e enxerga a parcela da primeira.
  IF NEW.parcela_grupo IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('parcelas_da_compra:' || v_ref::text, 0));
  END IF;
  IF NEW.status IN ('paga', 'cancelada') AND public._compra_quitada(v_ref) THEN
    v_pago := true;
  ELSIF OLD.status = 'paga'
        OR (OLD.status = 'cancelada' AND EXISTS (SELECT 1 FROM public._contas_da_compra(v_ref) WHERE status = 'paga')) THEN
    -- O segundo caso: excluir a devolução reabre a parcela que ela tinha zerado.
    v_pago := false;
  ELSE
    RETURN NULL;
  END IF;
  UPDATE public.compras_fornecedor SET pago = v_pago
   WHERE conta_pagar_id = v_ref AND tipo <> 'devolucao' AND pago IS DISTINCT FROM v_pago;
  RETURN NULL;
END $function$;

-- 4. Devolução, exclusão e "paga" ----------------------------------------------------------------------
/*
 * Tira p_valor das contas em aberto da compra, da última parcela para a primeira: as próximas a vencer continuam como
 * no boleto. Devolve o que saiu de cada uma; o que não coube, quem chama escreve na devolução.
 */
CREATE FUNCTION public._abater_da_compra(p_conta_id uuid, p_valor numeric, p_documento text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_c record;
  v_falta numeric := p_valor;
  v_tira numeric;
  v_feito jsonb := '[]'::jsonb;
BEGIN
  -- Todas as linhas antes da trava do gatilho de "paga": quem paga uma parcela segue a mesma ordem.
  PERFORM 1 FROM public.contas_pagar WHERE id = p_conta_id OR parcela_grupo = p_conta_id ORDER BY id FOR UPDATE;
  FOR v_c IN
    SELECT id, valor FROM public.contas_pagar
     WHERE (id = p_conta_id OR parcela_grupo = p_conta_id) AND status IN ('aberta', 'atrasada') AND valor > 0
     ORDER BY parcela_numero DESC NULLS LAST
  LOOP
    EXIT WHEN v_falta <= 0;
    v_tira := least(v_falta, v_c.valor);
    UPDATE public.contas_pagar
       SET valor = valor - v_tira,
           status = CASE WHEN valor = v_tira THEN 'cancelada'::public.status_conta_pagar ELSE status END,
           observacoes = concat_ws(E'\n', nullif(btrim(coalesce(observacoes, '')), ''),
                                   format('%s abateu %s desta conta.', p_documento, public._reais(v_tira)))
     WHERE id = v_c.id;
    v_feito := v_feito || jsonb_build_object('conta_id', v_c.id, 'valor', v_tira);
    v_falta := v_falta - v_tira;
  END LOOP;
  RETURN nullif(v_feito, '[]'::jsonb);
END $function$;

/* Troca um trecho que precisa aparecer uma vez só no corpo da função. */
CREATE FUNCTION pg_temp.trocar(p_funcao regprocedure, p_antes text, p_depois text) RETURNS void
LANGUAGE plpgsql AS $function$
DECLARE v_def text := pg_get_functiondef(p_funcao);
BEGIN
  IF (length(v_def) - length(replace(v_def, p_antes, ''))) / length(p_antes) <> 1 THEN
    RAISE EXCEPTION '% não tem exatamente uma vez o trecho: %', p_funcao, left(p_antes, 80);
  END IF;
  EXECUTE replace(v_def, p_antes, p_depois);
END $function$;

SELECT pg_temp.trocar('public.registrar_compra_fornecedor(jsonb)', $a$  v_materia numeric := 0;$a$, $d$  v_abatimentos jsonb;
  v_resto numeric;
  v_materia numeric := 0;$d$);

SELECT pg_temp.trocar('public.registrar_compra_fornecedor(jsonb)', $a$    SELECT c.id INTO v_conta_id
      FROM public.compras_fornecedor v
      JOIN public.contas_pagar c ON c.id = v.conta_pagar_id
     WHERE v.id = v_venda.id AND c.status IN ('aberta', 'atrasada') AND c.valor + v_total >= 0
       FOR UPDATE OF c;
    IF v_conta_id IS NOT NULL THEN
      UPDATE public.contas_pagar
         SET valor = valor + v_total,
             status = CASE WHEN valor + v_total = 0 THEN 'cancelada'::public.status_conta_pagar ELSE status END,
             observacoes = concat_ws(E'\n', nullif(btrim(coalesce(observacoes, '')), ''),
                                     format('%s abateu %s desta conta.', v_documento, public._reais(-v_total)))
       WHERE id = v_conta_id;
    END IF;$a$, $d$    -- Parcelada, abate da última parcela em aberto para a primeira.
    SELECT v.conta_pagar_id INTO v_conta_id FROM public.compras_fornecedor v WHERE v.id = v_venda.id;
    v_abatimentos := public._abater_da_compra(v_conta_id, -v_total, v_documento);
    IF v_abatimentos IS NULL THEN
      v_conta_id := NULL;
    ELSE
      v_resto := -v_total - (SELECT sum((a.value ->> 'valor')::numeric) FROM jsonb_array_elements(v_abatimentos) a);
      UPDATE public.compras_fornecedor
         SET abatimentos = v_abatimentos,
             observacoes = CASE WHEN v_resto > 0 THEN concat_ws(E'\n', observacoes,
               format('%s passam do que estava em aberto: lance no Caixa a entrada quando o dinheiro voltar.', public._reais(v_resto)))
               ELSE observacoes END
       WHERE id = v_id;
    END IF;$d$);

SELECT pg_temp.trocar('public.registrar_compra_fornecedor(jsonb)',
  $a$pago = f.pago OR EXISTS (SELECT 1 FROM public.contas_pagar c WHERE c.id = v_conta_id AND c.status = 'paga')$a$,
  $d$pago = f.pago OR public._compra_quitada(v_conta_id)$d$);

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)',
  'SELECT id, documento, tipo, total, conta_pagar_id INTO v_doc',
  'SELECT id, documento, tipo, total, conta_pagar_id, abatimentos INTO v_doc');

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)', $a$    SELECT * INTO v_conta FROM public.contas_pagar WHERE id = v_doc.conta_pagar_id FOR UPDATE;
    IF v_doc.tipo = 'devolucao' THEN
      IF v_conta.status = 'paga' THEN$a$, $d$    PERFORM 1 FROM public.contas_pagar
      WHERE id = v_doc.conta_pagar_id OR parcela_grupo = v_doc.conta_pagar_id ORDER BY id FOR UPDATE;
    SELECT * INTO v_conta FROM public.contas_pagar WHERE id = v_doc.conta_pagar_id;
    IF v_doc.tipo = 'devolucao' THEN
      -- Devolução de antes das parcelas: abateu tudo de uma conta só.
      v_doc.abatimentos := coalesce(v_doc.abatimentos,
        jsonb_build_array(jsonb_build_object('conta_id', v_conta.id, 'valor', -v_doc.total)));
      IF EXISTS (SELECT 1 FROM jsonb_array_elements(v_doc.abatimentos) a
                   JOIN public.contas_pagar c ON c.id = (a.value ->> 'conta_id')::uuid WHERE c.status = 'paga') THEN$d$);

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)', $a$      UPDATE public.contas_pagar
         SET valor = valor - v_doc.total,$a$, $d$      UPDATE public.contas_pagar c
         SET valor = c.valor + (a.value ->> 'valor')::numeric,$d$);

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)', $a$format('%s excluída: o abatimento voltou para a conta.', v_doc.documento))
       WHERE id = v_conta.id;$a$, $d$format('%s excluída: o abatimento voltou para a conta.', v_doc.documento))
        FROM jsonb_array_elements(v_doc.abatimentos) a
       WHERE c.id = (a.value ->> 'conta_id')::uuid;$d$);

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)', $a$      IF v_conta.status = 'paga' THEN
        RAISE EXCEPTION 'A conta a pagar da % já foi paga:$a$, $d$      IF EXISTS (SELECT 1 FROM public._contas_da_compra(v_conta.id) c WHERE c.status = 'paga') THEN
        RAISE EXCEPTION 'A conta a pagar da % (ou uma parcela dela) já foi paga:$d$);

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)',
  'IF EXISTS (SELECT 1 FROM public.contas_pagar_anexos a WHERE a.conta_pagar_id = v_conta.id) THEN',
  'IF EXISTS (SELECT 1 FROM public.contas_pagar_anexos a JOIN public._contas_da_compra(v_conta.id) c ON c.id = a.conta_pagar_id) THEN');

SELECT pg_temp.trocar('public.excluir_compra_fornecedor(uuid, text)',
  'DELETE FROM public.contas_pagar WHERE id = v_conta.id;',
  'DELETE FROM public.contas_pagar WHERE id = v_conta.id OR parcela_grupo = v_conta.id;');

-- 5. Quem chama o quê: ninguém de fora -----------------------------------------------------------------
REVOKE ALL ON FUNCTION public.tg_compra_paga_com_a_conta() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._contas_da_compra(uuid), public._compra_quitada(uuid),
  public._abater_da_compra(uuid, numeric, text) FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;

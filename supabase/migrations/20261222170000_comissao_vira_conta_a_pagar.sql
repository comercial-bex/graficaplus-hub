-- =====================================================================================================
-- COMISSÃO VIRA CONTA A PAGAR (22/12/2026). APLICADA no banco vivo em 22/12/2026, com o sim do dono.
--
-- O defeito: "Marcar como paga" só mudava comissoes.status. Nenhuma conta a pagar e nenhuma saída no caixa:
-- o dinheiro saía e o Caixa não sabia.
--
-- Como fica (o mesmo desenho dos reembolsos):
--   1. O financeiro escolhe as comissões e gera a conta: UMA conta a pagar por pessoa, com o vencimento
--      informado (comissoes_gerar_contas). A comissão continua "a pagar", agora ligada à conta.
--   2. A conta é paga onde toda conta é paga (pagar_conta_pagar): é ela que lança a saída, com conta de origem.
--      Pagou a conta, as comissões dela viram pagas, na data do pagamento, por gatilho.
--   3. Estornou a conta, as comissões voltam a "a pagar". Cancelou ou apagou a conta em aberto, a comissão
--      fica livre para entrar em outra conta.
--   4. Marcar como paga sem conta deixa de existir: comissoes_pagar recusa e o UPDATE direto na tabela sai.
--
-- Registros antigos: nada é alterado. Comissão já paga continua paga, sem conta.
-- Não toca pagar_conta_pagar nem estornar_conta_pagar.
-- Desfazer: docs/ensaio-comissao-e-manutencao/desfazer.sql
-- =====================================================================================================
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $guarda$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
      ('public.comissoes_painel()',      '1ec4452ab11f28f52b3813a858ab0732'),
      ('public.comissoes_pagar(uuid[])', '5730dd076431c18fe2806191e0bb45c4')
    ) AS t(funcao, md5)
  LOOP
    IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = to_regprocedure(r.funcao)) IS DISTINCT FROM r.md5 THEN
      RAISE EXCEPTION '% mudou no banco desde 22/12: releia a definição viva antes de trocar.', r.funcao;
    END IF;
  END LOOP;
END $guarda$;

-- 1. O elo.
ALTER TABLE public.comissoes
  ADD COLUMN conta_pagar_id uuid REFERENCES public.contas_pagar(id) ON DELETE SET NULL;
CREATE INDEX comissoes_conta_pagar ON public.comissoes (conta_pagar_id) WHERE conta_pagar_id IS NOT NULL;
COMMENT ON COLUMN public.comissoes.conta_pagar_id IS
  'A conta a pagar que paga esta comissão. Só comissoes_gerar_contas e o gatilho de contas_pagar escrevem.';

-- 2. Gerar a conta: uma por pessoa.
CREATE FUNCTION public.comissoes_gerar_contas(p_ids uuid[], p_vencimento date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_ids     uuid[];
  v_pedidas integer;
  v_conta   uuid;
  v_contas  integer := 0;
  v_total   numeric := 0;
  r         record;
BEGIN
  -- As chaves de lançar conta a pagar: ver o financeiro E pagamentos.create. A vendedora tem create e
  -- confirm (recebimento da OS) sem ver o financeiro, e não gera a própria comissão.
  IF v_uid IS NULL OR NOT (public.has_role(v_uid, 'admin'::public.app_role)
                           OR (public.can_see_financials(v_uid)
                               AND public.has_permission(v_uid, 'pagamentos.create'))) THEN
    RAISE EXCEPTION 'Gerar conta a pagar de comissão é com o financeiro.' USING ERRCODE = '42501';
  END IF;
  IF p_vencimento IS NULL THEN RAISE EXCEPTION 'Informe o vencimento.'; END IF;

  SELECT array_agg(DISTINCT x) INTO v_ids FROM unnest(p_ids) x WHERE x IS NOT NULL;
  v_pedidas := coalesce(cardinality(v_ids), 0);
  IF v_pedidas = 0 THEN RAISE EXCEPTION 'Escolha pelo menos uma comissão.'; END IF;

  -- Trava as linhas: dois cliques (ou duas pessoas) ao mesmo tempo não geram a mesma conta duas vezes.
  PERFORM 1 FROM public.comissoes WHERE id = ANY(v_ids) ORDER BY id FOR UPDATE;
  IF (SELECT count(*) FROM public.comissoes
       WHERE id = ANY(v_ids) AND status = 'a_pagar' AND conta_pagar_id IS NULL AND valor > 0) <> v_pedidas THEN
    RAISE EXCEPTION 'Alguma comissão escolhida já tem conta a pagar ou não está mais em aberto. Atualize a página e escolha de novo.';
  END IF;

  FOR r IN
    SELECT c.usuario_id, coalesce(nullif(btrim(u.nome), ''), 'colaborador') AS nome,
           sum(c.valor) AS valor, count(*) AS qtd,
           string_agg('#' || coalesce(o.numero::text, 'sem número'), ', ' ORDER BY o.numero) AS ordens
      FROM public.comissoes c
      JOIN public.usuarios u ON u.id = c.usuario_id
      JOIN public.ordens_servico o ON o.id = c.os_id
     WHERE c.id = ANY(v_ids)
     GROUP BY c.usuario_id, u.nome
     ORDER BY u.nome, c.usuario_id
  LOOP
    INSERT INTO public.contas_pagar
      (descricao, fornecedor, categoria, valor, vencimento, status, created_by, observacoes)
    VALUES ('Comissão de ' || r.nome || ' (' || r.qtd || ' OS)',
            r.nome, 'comissao', r.valor, p_vencimento, 'aberta', v_uid,
            'Comissão das OS ' || r.ordens || '. Ao pagar esta conta, as comissões viram pagas sozinhas.')
    RETURNING id INTO v_conta;

    UPDATE public.comissoes SET conta_pagar_id = v_conta
     WHERE id = ANY(v_ids) AND usuario_id = r.usuario_id;
    v_contas := v_contas + 1;
    v_total := v_total + r.valor;
  END LOOP;

  RETURN jsonb_build_object('contas', v_contas, 'comissoes', v_pedidas, 'total', v_total, 'vencimento', p_vencimento);
END
$function$;
COMMENT ON FUNCTION public.comissoes_gerar_contas(uuid[], date) IS
  'Gera uma conta a pagar por pessoa com as comissões escolhidas. Exige admin, ou financeiro.read E pagamentos.create. Pagar a conta (pagar_conta_pagar) é o que marca as comissões como pagas.';
REVOKE ALL ON FUNCTION public.comissoes_gerar_contas(uuid[], date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comissoes_gerar_contas(uuid[], date) TO authenticated;

-- 3. A comissão segue a conta: paga, estornada ou cancelada.
CREATE FUNCTION public.tg_comissao_segue_a_conta()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NULL; END IF;
  IF NEW.status = 'paga' THEN
    -- Meio-dia de Macapá: a data não escorrega de dia em fuso nenhum do Brasil.
    UPDATE public.comissoes
       SET status = 'paga', pago_por = auth.uid(),
           pago_em = (coalesce(NEW.data_pagamento, public.hoje_br()) + time '12:00') AT TIME ZONE 'America/Belem'
     WHERE conta_pagar_id = NEW.id AND status = 'a_pagar';
  ELSIF OLD.status = 'paga' THEN
    UPDATE public.comissoes SET status = 'a_pagar', pago_em = NULL, pago_por = NULL
     WHERE conta_pagar_id = NEW.id AND status = 'paga';
  END IF;
  IF NEW.status = 'cancelada' THEN
    UPDATE public.comissoes SET conta_pagar_id = NULL
     WHERE conta_pagar_id = NEW.id AND status = 'a_pagar';
  END IF;
  RETURN NULL;
END
$function$;
REVOKE ALL ON FUNCTION public.tg_comissao_segue_a_conta() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER tg_comissao_segue_a_conta
  AFTER UPDATE OF status ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public.tg_comissao_segue_a_conta();

-- 4. Marcar como paga sem conta: acabou. A função fica para a página antiga ouvir o motivo.
CREATE OR REPLACE FUNCTION public.comissoes_pagar(p_ids uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RAISE EXCEPTION 'A comissão agora é paga pela conta a pagar. Atualize a página e use "Gerar conta a pagar".';
END
$function$;
DROP POLICY IF EXISTS "comissao: pagar" ON public.comissoes;

-- 5. O painel mostra a conta (colunas novas no fim; as antigas não mudam).
DROP FUNCTION public.comissoes_painel();
CREATE FUNCTION public.comissoes_painel()
 RETURNS TABLE(id uuid, usuario_id uuid, usuario_nome text, os_numero integer, os_titulo text, cliente text,
               base numeric, pct numeric, valor numeric, status text, quando timestamptz, pago_em timestamptz,
               conta_pagar_id uuid, conta_vencimento date)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'gestor') OR public.has_permission(auth.uid(),'financeiro.read')) THEN RETURN; END IF;
  RETURN QUERY
  SELECT c.id, c.usuario_id, u.nome, o.numero, o.titulo, cl.nome, c.base, c.pct, c.valor, c.status, c.created_at, c.pago_em,
         c.conta_pagar_id, cp.vencimento
  FROM public.comissoes c JOIN public.usuarios u ON u.id = c.usuario_id
  JOIN public.ordens_servico o ON o.id = c.os_id LEFT JOIN public.clientes cl ON cl.id = o.cliente_id
  LEFT JOIN public.contas_pagar cp ON cp.id = c.conta_pagar_id
  ORDER BY (c.status = 'a_pagar') DESC, c.created_at DESC;
END;
$function$;
REVOKE ALL ON FUNCTION public.comissoes_painel() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comissoes_painel() TO authenticated, service_role;

-- 6. Textos. Pendência e lembrete diário: só a comissão que ainda não virou conta (a conta já tem os avisos dela).
--    Troca de texto na função viva, para não congelar uma cópia; se o trecho não estiver lá, uma vez só, para tudo.
DO $textos$
DECLARE r record; d text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
      ('public.pendencias_do_sistema()',
       $a$FROM public.comissoes WHERE status = 'a_pagar' HAVING$a$,
       $b$FROM public.comissoes WHERE status = 'a_pagar' AND conta_pagar_id IS NULL HAVING$b$),
      ('public.pendencias_do_sistema()',
       'Pague no fechamento e marque como paga em Financeiro › Comissões.',
       'No fechamento, gere a conta a pagar em Financeiro › Comissões: ao pagar a conta, a comissão vira paga.'),
      ('public.lembretes_da_equipe()',
       $a$WHERE co.status = 'a_pagar'$a$,
       $b$WHERE co.status = 'a_pagar' AND co.conta_pagar_id IS NULL$b$),
      ('public.lembretes_da_equipe()',
       'Pague no fechamento e marque como paga em Pagamentos e comissões.',
       'No fechamento, gere a conta a pagar em Pagamentos e comissões.'),
      -- O ponto de equilíbrio soma as contas do mês como custo FIXO. Comissão varia com a venda e nunca esteve
      -- nessa soma: continua fora. Só acrescenta no fim do trecho, que a migração de compras também estende.
      ('public.ponto_de_equilibrio(date)',
       'FROM public.contas_pagar WHERE vencimento >= v_ini AND vencimento < v_fim',
       $a$FROM public.contas_pagar WHERE vencimento >= v_ini AND vencimento < v_fim AND categoria IS DISTINCT FROM 'comissao'$a$)
    ) AS t(funcao, de, para)
  LOOP
    d := pg_get_functiondef(to_regprocedure(r.funcao));
    IF (length(d) - length(replace(d, r.de, ''))) / length(r.de) <> 1 THEN
      RAISE EXCEPTION '%: o trecho "%" não aparece exatamente uma vez.', r.funcao, r.de;
    END IF;
    EXECUTE replace(d, r.de, r.para);
  END LOOP;
END $textos$;

COMMIT;

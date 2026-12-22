-- Desfaz as migrações 20261222170000, 20261222171000 e 20261222172000. Ensaiado por rodar.sh. Só rode a pedido do dono.
-- Não apaga conta a pagar, saída de caixa, comissão nem manutenção. Os elos (comissoes.conta_pagar_id,
-- manutencoes.conta_pagar_id e maquinas_agenda.manutencao_id) SOMEM: guarde-os antes se já houver uso.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP FUNCTION IF EXISTS public.conciliar_extrato_com_contas_pagas(boolean);

DROP FUNCTION IF EXISTS public.manutencao_salvar(uuid, uuid, text, text, timestamptz, timestamptz, numeric, boolean);
DROP FUNCTION IF EXISTS public.manutencao_iniciar(uuid);
DROP FUNCTION IF EXISTS public.manutencao_cancelar(uuid);
DROP FUNCTION IF EXISTS public.manutencao_concluir(uuid, numeric, text, date, boolean);
DROP FUNCTION IF EXISTS public.manutencao_lancar_gasto(uuid, numeric, text, date, boolean);
DROP FUNCTION IF EXISTS public._manutencao_exigir_permissao();
ALTER TABLE public.maquinas_agenda DROP COLUMN manutencao_id;
ALTER TABLE public.manutencoes DROP COLUMN conta_pagar_id;
GRANT INSERT, UPDATE, DELETE, TRUNCATE ON public.manutencoes TO anon, authenticated;
CREATE POLICY "manutencoes staff write" ON public.manutencoes FOR ALL TO authenticated
  USING (public.is_staff((SELECT auth.uid()))) WITH CHECK (public.is_staff((SELECT auth.uid())));
CREATE POLICY "manutencoes: delete por permissao" ON public.manutencoes AS RESTRICTIVE FOR DELETE TO authenticated
  USING (public.has_permission((SELECT auth.uid()), 'manutencao.manage'));

DROP TRIGGER IF EXISTS tg_comissao_segue_a_conta ON public.contas_pagar;
DROP FUNCTION IF EXISTS public.tg_comissao_segue_a_conta();
DROP FUNCTION IF EXISTS public.comissoes_gerar_contas(uuid[], date);
DROP FUNCTION public.comissoes_painel();
CREATE FUNCTION public.comissoes_painel()
 RETURNS TABLE(id uuid, usuario_id uuid, usuario_nome text, os_numero integer, os_titulo text, cliente text, base numeric, pct numeric, valor numeric, status text, quando timestamp with time zone, pago_em timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'gestor') OR public.has_permission(auth.uid(),'financeiro.read')) THEN RETURN; END IF;
  RETURN QUERY
  SELECT c.id, c.usuario_id, u.nome, o.numero, o.titulo, cl.nome, c.base, c.pct, c.valor, c.status, c.created_at, c.pago_em
  FROM public.comissoes c JOIN public.usuarios u ON u.id = c.usuario_id
  JOIN public.ordens_servico o ON o.id = c.os_id LEFT JOIN public.clientes cl ON cl.id = o.cliente_id
  ORDER BY (c.status = 'a_pagar') DESC, c.created_at DESC;
END;
$function$;
REVOKE ALL ON FUNCTION public.comissoes_painel() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comissoes_painel() TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.comissoes_pagar(p_ids uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_n integer; v_total numeric;
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.has_permission(auth.uid(),'pagamentos.confirm')) THEN
    RAISE EXCEPTION 'Sem permissão para pagar comissões' USING ERRCODE = '42501';
  END IF;
  WITH pagas AS (UPDATE public.comissoes SET status='paga', pago_em=now(), pago_por=auth.uid()
                 WHERE id = ANY(p_ids) AND status='a_pagar' RETURNING valor)
  SELECT count(*), COALESCE(sum(valor),0) INTO v_n, v_total FROM pagas;
  RETURN jsonb_build_object('pagas', v_n, 'total', v_total);
END;
$function$;
CREATE POLICY "comissao: pagar" ON public.comissoes FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin') OR public.has_permission(auth.uid(), 'pagamentos.confirm'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_permission(auth.uid(), 'pagamentos.confirm'));
DO $textos$
DECLARE r record; d text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
      ('public.pendencias_do_sistema()',
       $b$FROM public.comissoes WHERE status = 'a_pagar' AND conta_pagar_id IS NULL HAVING$b$,
       $a$FROM public.comissoes WHERE status = 'a_pagar' HAVING$a$),
      ('public.pendencias_do_sistema()',
       'No fechamento, gere a conta a pagar em Financeiro › Comissões: ao pagar a conta, a comissão vira paga.',
       'Pague no fechamento e marque como paga em Financeiro › Comissões.'),
      ('public.lembretes_da_equipe()',
       $b$WHERE co.status = 'a_pagar' AND co.conta_pagar_id IS NULL$b$,
       $a$WHERE co.status = 'a_pagar'$a$),
      ('public.lembretes_da_equipe()',
       'No fechamento, gere a conta a pagar em Pagamentos e comissões.',
       'Pague no fechamento e marque como paga em Pagamentos e comissões.'),
      ('public.ponto_de_equilibrio(date)', $b$ AND categoria IS DISTINCT FROM 'comissao'$b$, '')
    ) AS t(funcao, de, para)
  LOOP
    d := pg_get_functiondef(to_regprocedure(r.funcao));
    IF (length(d) - length(replace(d, r.de, ''))) / length(r.de) <> 1 THEN
      RAISE EXCEPTION '%: o trecho "%" não aparece exatamente uma vez.', r.funcao, r.de;
    END IF;
    EXECUTE replace(d, r.de, r.para);
  END LOOP;
END $textos$;
ALTER TABLE public.comissoes DROP COLUMN conta_pagar_id;
COMMIT;

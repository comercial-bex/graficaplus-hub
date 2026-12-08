DO $acesso$
DECLARE r record; c text; v text; expr text; i int; nome text; def text; f text;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('notificacoes_fila','=fila','whatsapp.manage','whatsapp.manage','whatsapp.manage'),
    ('whatsapp_logs','whatsapp.manage','whatsapp.manage','whatsapp.manage','whatsapp.manage'),
    ('whatsapp_contatos','whatsapp.read|whatsapp.manage','whatsapp.manage','whatsapp.manage','whatsapp.manage'),
    ('respostas_rapidas','whatsapp.read|whatsapp.reply|whatsapp.manage|templates.manage','whatsapp.reply|templates.manage','whatsapp.reply|templates.manage','templates.manage'),
    ('maquinas_agenda',NULL,'agenda.schedule|maquinas.manage','agenda.schedule|agenda.reschedule|agenda.operate|maquinas.manage','agenda.schedule|agenda.reschedule|maquinas.manage'),
    ('qualidade_checklists','qualidade.read|qualidade.manage','qualidade.manage','qualidade.manage','qualidade.manage'),
    ('checklist_modelos','qualidade.read|qualidade.manage','qualidade.manage','qualidade.manage','qualidade.manage'),
    ('checklist_itens_modelo','qualidade.read|qualidade.manage','qualidade.manage','qualidade.manage','qualidade.manage'),
    ('checklists_os','qualidade.read|qualidade.manage','qualidade.manage','qualidade.manage','qualidade.manage'),
    ('checklist_respostas','qualidade.read|qualidade.manage','qualidade.manage','qualidade.manage','qualidade.manage'),
    ('pos_venda_pesquisas','=portal','clientes.update','orcamentos.read','clientes.update'),
    ('pos_venda_tickets','=portal','clientes.update','clientes.update','clientes.update'),
    ('pos_venda_retornos','=portal','clientes.update','clientes.update','clientes.update'),
    ('pos_venda_garantias','orcamentos.read','clientes.update','clientes.update','clientes.update'),
    ('pos_venda_oportunidades','orcamentos.read','clientes.update','clientes.update','clientes.update'),
    ('relatorios','resultado.read','=nunca','=nunca','=nunca'),
    ('orcamento_item_arquivos',NULL,'orcamentos.create|orcamentos.update','orcamentos.create|orcamentos.update','orcamentos.create|orcamentos.update'),
    ('manutencoes',NULL,NULL,NULL,'manutencao.manage'),
    ('maquina_compatibilidades',NULL,'maquinas.manage','maquinas.manage','maquinas.manage'),
    ('notificacoes_operacionais','=dono','=dono','=dono','=dono'),
    ('os_tarefa_comentarios','tarefas.read','tarefas.update|tarefas.create','tarefas.update|tarefas.create','tarefas.update|tarefas.create'),
    ('whatsapp_anexos','whatsapp.read','whatsapp.reply','whatsapp.reply','whatsapp.reply'),
    ('whatsapp_participantes','whatsapp.read','whatsapp.assign','whatsapp.assign','whatsapp.assign')
  ) AS x(tab, sel, ins, upd, del) LOOP
    i := 0;
    FOREACH c IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE'] LOOP
      i := i + 1;
      v := (ARRAY[r.sel, r.ins, r.upd, r.del])[i];
      CONTINUE WHEN v IS NULL;
      IF v = '=nunca' THEN expr := 'false';
      ELSIF v = '=dono' THEN expr := 'usuario_id = (SELECT auth.uid()) OR public.has_role((SELECT auth.uid()), ''admin''::public.app_role)';
      ELSIF v = '=fila' THEN expr := 'public.has_permission((SELECT auth.uid()), ''orcamentos.read'') OR public.has_permission((SELECT auth.uid()), ''whatsapp.read'') OR public.has_permission((SELECT auth.uid()), ''whatsapp.reply'') OR public.has_permission((SELECT auth.uid()), ''whatsapp.manage'') OR (entidade = ''ordem_servico'' AND (public.has_permission((SELECT auth.uid()), ''os.status.advance'') OR public.has_permission((SELECT auth.uid()), ''kanban.move'')))';
      ELSIF v = '=portal' THEN expr := format('public.has_permission((SELECT auth.uid()), ''orcamentos.read'') OR EXISTS (SELECT 1 FROM public.portal_cliente_acessos a WHERE a.usuario_id = (SELECT auth.uid()) AND a.cliente_id = %I.cliente_id AND a.ativo)', r.tab);
      ELSE SELECT string_agg(format('public.has_permission((SELECT auth.uid()), %L)', p), ' OR ') INTO expr FROM unnest(string_to_array(v,'|')) p;
      END IF;
      nome := r.tab || ': ' || lower(c) || ' por permissao';
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', nome, r.tab);
      EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR %s TO authenticated %s', nome, r.tab, c,
        CASE c WHEN 'INSERT' THEN 'WITH CHECK (' || expr || ')' WHEN 'UPDATE' THEN 'USING (' || expr || ') WITH CHECK (' || expr || ')' ELSE 'USING (' || expr || ')' END);
    END LOOP;
  END LOOP;
  FOREACH f IN ARRAY ARRAY['public.avisar_manualmente(uuid,text)','public.cancelar_aviso(uuid,text)'] LOOP
    def := pg_get_functiondef(f::regprocedure);
    IF position('if not public.is_staff(auth.uid()) then' in def) > 0 THEN
      EXECUTE replace(def, 'if not public.is_staff(auth.uid()) then', 'if not (public.is_staff(auth.uid()) and (public.has_permission(auth.uid(), ''orcamentos.read'') or public.has_permission(auth.uid(), ''whatsapp.reply''))) then');
    END IF;
  END LOOP;
END $acesso$;
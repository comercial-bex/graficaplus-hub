-- Banco de ensaio LOCAL: o mínimo do banco vivo para as migrações 20261222170000 a 20261222172000.
-- Colunas e regras lidas do banco vivo em 22/12/2026. As funções de pagar, estornar, histórico, horário livre e
-- comissões têm o texto vivo; pendências, lembrete e ponto de equilíbrio são versões mínimas com os trechos que a
-- migração troca (no vivo, cada trecho aparece exatamente uma vez: conferido por SELECT). Nada aqui vai para produção.
\set ON_ERROR_STOP on
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
CREATE TYPE public.app_role AS ENUM ('admin','gestor','financeiro','vendedor','designer','operador','estoque','instalador','cliente','parceiro');
CREATE TYPE public.status_conta_pagar AS ENUM ('aberta','paga','atrasada','cancelada');
CREATE FUNCTION public.hoje_br() RETURNS date LANGUAGE sql STABLE AS $$ SELECT (now() AT TIME ZONE 'America/Belem')::date $$;

CREATE TABLE usuarios (id uuid PRIMARY KEY, nome text, ativo boolean DEFAULT true);
CREATE TABLE user_roles (user_id uuid, role app_role);
CREATE TABLE perfil_permissoes (perfil text, permissao text);
CREATE FUNCTION has_role(_user_id uuid, _role app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id=_user_id AND role=_role) $$;
CREATE FUNCTION has_permission(_user_id uuid, _permission text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM user_roles ur JOIN perfil_permissoes pp ON pp.perfil=ur.role::text AND pp.permissao=_permission WHERE ur.user_id=_user_id) $$;
CREATE FUNCTION can_see_financials(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT public.has_permission(_user_id, 'financeiro.read') $$;
CREATE FUNCTION is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS
$$ SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id=_user_id AND role NOT IN ('cliente','parceiro')) $$;

CREATE TABLE clientes (id uuid PRIMARY KEY, nome text);
CREATE TABLE ordens_servico (id uuid PRIMARY KEY, numero int, titulo text, cliente_id uuid);
CREATE TABLE contas_bancarias (id uuid PRIMARY KEY, nome text, ativo boolean DEFAULT true);
CREATE TABLE contas_pagar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), descricao text NOT NULL, fornecedor text, categoria text NOT NULL DEFAULT 'geral',
  valor numeric NOT NULL DEFAULT 0, vencimento date NOT NULL DEFAULT hoje_br(), data_pagamento date,
  status status_conta_pagar NOT NULL DEFAULT 'aberta', forma_pagamento text, os_id uuid, observacoes text,
  created_by uuid DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
  compromisso_id uuid);
CREATE TABLE contas_pagar_anexos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_pagar_id uuid, tipo text, enviado_em timestamptz DEFAULT now());
CREATE TABLE contas_pagar_historico (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_pagar_id uuid NOT NULL, evento text NOT NULL,
  usuario_id uuid, usuario_nome text, ocorrido_em timestamptz NOT NULL DEFAULT now(), valor numeric, data_pagamento date, motivo text,
  detalhes jsonb NOT NULL DEFAULT '{}');
CREATE TABLE caixa_movimentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text NOT NULL DEFAULT 'entrada', origem text NOT NULL DEFAULT 'manual',
  descricao text NOT NULL, categoria text, valor numeric NOT NULL DEFAULT 0, data date NOT NULL DEFAULT hoje_br(),
  realizado boolean NOT NULL DEFAULT true, os_id uuid, pagamento_id uuid,
  conta_pagar_id uuid REFERENCES contas_pagar(id) ON DELETE SET NULL, observacoes text, created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(), conta_id uuid REFERENCES contas_bancarias(id));
CREATE TABLE banco_transacoes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conciliado boolean DEFAULT false, caixa_movimento_id uuid);
CREATE TABLE reembolsos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_pagar_id uuid, status text, pago_em date);
-- A parte de vw_fluxo_caixa que soma saídas, com o texto vivo.
CREATE VIEW vw_fluxo_caixa AS
  SELECT cp.vencimento AS data, 'saida'::text AS tipo, 'conta_pagar'::text AS origem, cp.valor, (cp.status = 'paga') AS realizado, cp.categoria
    FROM contas_pagar cp
  UNION ALL
  SELECT cm.data, cm.tipo, cm.origem, cm.valor, cm.realizado, COALESCE(cm.categoria, 'geral')
    FROM caixa_movimentos cm WHERE cm.pagamento_id IS NULL AND cm.conta_pagar_id IS NULL;

CREATE TABLE comissoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid NOT NULL UNIQUE REFERENCES ordens_servico(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES usuarios(id), base numeric NOT NULL, pct numeric NOT NULL, valor numeric NOT NULL,
  status text NOT NULL DEFAULT 'a_pagar' CHECK (status IN ('a_pagar','paga','cancelada')),
  pago_em timestamptz, pago_por uuid, observacao text, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE comissoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comissao: leitura" ON comissoes FOR SELECT
  USING (usuario_id = auth.uid() OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'gestor') OR has_permission(auth.uid(), 'financeiro.read'));
CREATE POLICY "comissao: pagar" ON comissoes FOR UPDATE
  USING (has_role(auth.uid(), 'admin') OR has_permission(auth.uid(), 'pagamentos.confirm'))
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_permission(auth.uid(), 'pagamentos.confirm'));

CREATE TABLE maquinas (id uuid PRIMARY KEY, nome text NOT NULL, ativa boolean DEFAULT true);
CREATE TABLE manutencoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), maquina_id uuid NOT NULL REFERENCES maquinas(id) ON DELETE CASCADE,
  tipo text NOT NULL DEFAULT 'preventiva', titulo text NOT NULL, status text NOT NULL DEFAULT 'agendada',
  data_programada timestamptz, data_inicio timestamptz, data_conclusao timestamptz, custo_previsto numeric NOT NULL DEFAULT 0,
  custo_real numeric NOT NULL DEFAULT 0, inicio_previsto timestamptz, fim_previsto timestamptz, inicio_real timestamptz,
  fim_real timestamptz, created_by uuid, created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE manutencoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "manutencoes staff read" ON manutencoes FOR SELECT USING (is_staff(auth.uid()));
CREATE POLICY "manutencoes staff write" ON manutencoes FOR ALL USING (is_staff(auth.uid())) WITH CHECK (is_staff(auth.uid()));
CREATE POLICY "manutencoes: delete por permissao" ON manutencoes FOR DELETE USING (has_permission(auth.uid(), 'manutencao.manage'));
CREATE TABLE maquinas_agenda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), maquina_id uuid NOT NULL REFERENCES maquinas(id) ON DELETE CASCADE,
  os_id uuid REFERENCES ordens_servico(id) ON DELETE SET NULL, titulo text NOT NULL, inicio timestamptz NOT NULL, fim timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado','em_producao','concluido','cancelado')),
  inicio_previsto timestamptz, fim_previsto timestamptz, minutos_previstos integer NOT NULL DEFAULT 0, inicio_real timestamptz,
  fim_real timestamptz, minutos_reais integer NOT NULL DEFAULT 0, origem text NOT NULL DEFAULT 'manual', created_by uuid,
  CONSTRAINT maquinas_agenda_sem_sobreposicao EXCLUDE USING gist (maquina_id WITH =,
    tstzrange(COALESCE(inicio_previsto, inicio), COALESCE(fim_previsto, fim), '[)') WITH &&) WHERE (status IN ('agendado', 'em_producao')));

CREATE OR REPLACE FUNCTION public.proximo_horario_livre_interno(
  p_maquina_id uuid, p_minutos int, p_a_partir_de timestamptz DEFAULT now())
RETURNS timestamptz
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_tz text := 'America/Belem';
  v_abre time := '08:00'; v_fecha time := '18:00';
  v_dia date; v_cursor timestamptz; v_fim_dia timestamptz;
  v_ocupado_ate timestamptz; v_i int := 0;
BEGIN
  IF p_minutos IS NULL OR p_minutos <= 0 THEN RETURN NULL; END IF;
  v_dia := (p_a_partir_de AT TIME ZONE v_tz)::date;
  WHILE v_i < 90 LOOP
    IF extract(isodow FROM v_dia) < 6 THEN
      v_cursor := GREATEST(p_a_partir_de, ((v_dia + v_abre) AT TIME ZONE v_tz));
      v_fim_dia := (v_dia + v_fecha) AT TIME ZONE v_tz;
      WHILE v_cursor + make_interval(mins => p_minutos) <= v_fim_dia LOOP
        SELECT max(COALESCE(a.fim_previsto, a.fim)) INTO v_ocupado_ate
        FROM public.maquinas_agenda a
        WHERE a.maquina_id = p_maquina_id AND a.status IN ('agendado', 'em_producao')
          AND tstzrange(COALESCE(a.inicio_previsto, a.inicio), COALESCE(a.fim_previsto, a.fim), '[)')
              && tstzrange(v_cursor, v_cursor + make_interval(mins => p_minutos), '[)');
        IF v_ocupado_ate IS NULL THEN RETURN v_cursor; END IF;
        v_cursor := v_ocupado_ate;
      END LOOP;
    END IF;
    v_dia := v_dia + 1; v_i := v_i + 1;
  END LOOP;
  RETURN NULL;
END $function$;

CREATE OR REPLACE FUNCTION public._contexto_conta_pagar(p_conta_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  v_txt text := nullif(current_setting('bex.conta_pagar_contexto', true), '');
  v_ctx jsonb;
BEGIN
  IF v_txt IS NULL THEN RETURN NULL; END IF;
  v_ctx := v_txt::jsonb;
  IF v_ctx->>'conta_id' IS DISTINCT FROM p_conta_id::text THEN RETURN NULL; END IF;
  RETURN v_ctx - 'conta_id';
EXCEPTION WHEN others THEN
  RETURN NULL;
END
$function$;

CREATE OR REPLACE FUNCTION public.tg_contas_pagar_historico()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid    uuid := auth.uid();
  v_nome   text;
  v_ctx    jsonb;
  v_evento text;
BEGIN
  SELECT u.nome INTO v_nome FROM public.usuarios u WHERE u.id = v_uid;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.contas_pagar_historico (conta_pagar_id, evento, usuario_id, usuario_nome, valor, detalhes)
    VALUES (NEW.id, 'criada', v_uid, v_nome, NEW.valor,
            jsonb_strip_nulls(jsonb_build_object('descricao', NEW.descricao, 'fornecedor', NEW.fornecedor,
                                                 'vencimento', NEW.vencimento, 'compromisso_id', NEW.compromisso_id)));
    RETURN NULL;
  END IF;

  IF TG_OP = 'DELETE' THEN
    INSERT INTO public.contas_pagar_historico (conta_pagar_id, evento, usuario_id, usuario_nome, valor, data_pagamento, detalhes)
    VALUES (OLD.id, 'excluida', v_uid, v_nome, OLD.valor, OLD.data_pagamento,
            jsonb_strip_nulls(jsonb_build_object('descricao', OLD.descricao, 'status', OLD.status,
                                                 'vencimento', OLD.vencimento)));
    RETURN NULL;
  END IF;

  -- UPDATE: só mudança de situação vira linha (aberta <-> atrasada não conta).
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NULL; END IF;
  v_ctx := public._contexto_conta_pagar(NEW.id);
  v_evento := CASE
    WHEN NEW.status = 'paga' THEN 'paga'
    WHEN OLD.status = 'paga' AND v_ctx ? 'motivo' THEN 'estornada'
    WHEN OLD.status = 'paga' THEN 'reaberta'
    WHEN NEW.status = 'cancelada' THEN 'cancelada'
  END;
  IF v_evento IS NULL THEN RETURN NULL; END IF;

  INSERT INTO public.contas_pagar_historico
    (conta_pagar_id, evento, usuario_id, usuario_nome, valor, data_pagamento, motivo, detalhes)
  VALUES (NEW.id, v_evento, v_uid, v_nome, NEW.valor,
          CASE WHEN v_evento = 'paga' THEN NEW.data_pagamento ELSE OLD.data_pagamento END,
          v_ctx->>'motivo',
          jsonb_strip_nulls(coalesce(v_ctx - 'motivo', '{}'::jsonb)
                            || jsonb_build_object('status_anterior', OLD.status, 'status_novo', NEW.status)));
  RETURN NULL;
END
$function$;
CREATE TRIGGER tg_contas_pagar_historico AFTER INSERT OR DELETE OR UPDATE OF status ON public.contas_pagar
  FOR EACH ROW EXECUTE FUNCTION public.tg_contas_pagar_historico();

CREATE OR REPLACE FUNCTION public._negar_conta_pagar(p_conta_id uuid, p_acao text, p_mensagem text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid  uuid := auth.uid();
  v_nome text;
BEGIN
  IF p_conta_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.contas_pagar WHERE id = p_conta_id) THEN
    SELECT u.nome INTO v_nome FROM public.usuarios u WHERE u.id = v_uid;
    INSERT INTO public.contas_pagar_historico (conta_pagar_id, evento, usuario_id, usuario_nome, motivo, detalhes)
    VALUES (p_conta_id, 'tentativa_negada', v_uid, v_nome, p_mensagem, jsonb_build_object('acao', p_acao));
  END IF;
  RETURN jsonb_build_object('negado', true, 'acao', p_acao, 'mensagem', p_mensagem, 'conta_id', p_conta_id);
END
$function$;

CREATE OR REPLACE FUNCTION public.pagar_conta_pagar(
  p_conta_id uuid,
  p_data_pagamento date,
  p_conta_bancaria_id uuid DEFAULT NULL,
  p_forma_pagamento text DEFAULT NULL
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid   uuid := auth.uid();
  v_c     public.contas_pagar%ROWTYPE;
  v_banco text;
  v_forma text := nullif(btrim(coalesce(p_forma_pagamento, '')), '');
  v_dinheiro boolean := lower(coalesce(nullif(btrim(coalesce(p_forma_pagamento, '')), ''), '')) = 'dinheiro';
  v_mov   uuid := gen_random_uuid();
  v_qtd   integer;
BEGIN
  -- A regra que já valia no botão Pagar: ver o financeiro (o RLS de contas_pagar) E dar baixa (confirm)
  -- E lançar no caixa (create). Sem o primeiro, o vendedor, que tem as duas chaves, pagaria pela API.
  IF v_uid IS NULL OR NOT (public.has_role(v_uid, 'admin'::public.app_role)
                           OR (public.can_see_financials(v_uid)
                               AND public.has_permission(v_uid, 'pagamentos.confirm')
                               AND public.has_permission(v_uid, 'pagamentos.create'))) THEN
    -- Fase 2A: a recusa fica no histórico da conta. Erro desfaria o registro junto; por isso devolve.
    RETURN public._negar_conta_pagar(p_conta_id, 'pagar', 'Sem permissão para pagar: dar baixa é com o financeiro.');
  END IF;
  IF p_data_pagamento IS NULL THEN
    RAISE EXCEPTION 'Informe a data do pagamento.';
  END IF;
  IF p_data_pagamento > public.hoje_br() THEN
    RAISE EXCEPTION 'A data do pagamento (%) é futura. Pagamento agendado ainda não é pagamento.',
      to_char(p_data_pagamento, 'DD/MM/YYYY');
  END IF;

  SELECT * INTO v_c FROM public.contas_pagar WHERE id = p_conta_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conta a pagar não encontrada.'; END IF;
  IF v_c.status = 'paga' THEN
    RAISE EXCEPTION 'Esta conta já está paga (em %).', coalesce(to_char(v_c.data_pagamento, 'DD/MM/YYYY'), 'data não informada');
  END IF;
  IF v_c.status = 'cancelada' THEN RAISE EXCEPTION 'Conta cancelada não se paga.'; END IF;
  IF coalesce(v_c.valor, 0) <= 0 THEN RAISE EXCEPTION 'A conta está sem valor. Corrija o valor antes de pagar.'; END IF;

  -- Conta em aberto com saída já no caixa é um estado que alguém precisa olhar antes: pagar de novo
  -- lançaria a saída duas vezes.
  IF EXISTS (SELECT 1 FROM public.caixa_movimentos WHERE conta_pagar_id = p_conta_id) THEN
    RAISE EXCEPTION 'Já existe movimento de caixa ligado a esta conta em aberto. Confira em Movimentos antes de pagar.';
  END IF;

  -- Fase 2A: de onde saiu o dinheiro é obrigatório. Ou a conta bancária, ou Dinheiro / caixa físico, e o
  -- dinheiro só com comprovante já anexado (enviado depois do último estorno, se houve, para o comprovante
  -- do pagamento desfeito não valer pelo novo).
  IF p_conta_bancaria_id IS NOT NULL THEN
    IF v_dinheiro THEN
      RAISE EXCEPTION 'Escolha a conta bancária ou Dinheiro / caixa físico, não os dois.';
    END IF;
    SELECT b.nome INTO v_banco FROM public.contas_bancarias b WHERE b.id = p_conta_bancaria_id AND b.ativo;
    IF NOT FOUND THEN RAISE EXCEPTION 'Conta bancária não encontrada ou inativa.'; END IF;
  ELSIF NOT v_dinheiro THEN
    RAISE EXCEPTION 'Escolha de onde saiu o dinheiro: a conta bancária ou Dinheiro / caixa físico.';
  ELSIF NOT EXISTS (
    SELECT 1 FROM public.contas_pagar_anexos a
     WHERE a.conta_pagar_id = p_conta_id AND a.tipo = 'comprovante'
       AND a.enviado_em > coalesce((SELECT max(h.ocorrido_em) FROM public.contas_pagar_historico h
                                     WHERE h.conta_pagar_id = p_conta_id AND h.evento = 'estornada'),
                                    '-infinity'::timestamptz)) THEN
    RAISE EXCEPTION 'Pagamento em dinheiro exige o comprovante anexado antes de pagar.';
  ELSE
    v_forma := 'Dinheiro';
  END IF;

  PERFORM set_config('bex.conta_pagar_contexto',
    jsonb_strip_nulls(jsonb_build_object('conta_id', p_conta_id, 'movimento_id', v_mov,
      'conta_bancaria_id', p_conta_bancaria_id, 'conta_bancaria', v_banco, 'forma_pagamento', v_forma))::text,
    true);

  UPDATE public.contas_pagar
     SET status = 'paga',
         data_pagamento = p_data_pagamento,
         forma_pagamento = coalesce(v_forma, forma_pagamento),
         updated_at = now()
   WHERE id = p_conta_id AND status NOT IN ('paga', 'cancelada');
  GET DIAGNOSTICS v_qtd = ROW_COUNT;
  IF v_qtd <> 1 THEN RAISE EXCEPTION 'A conta não foi marcada como paga.'; END IF;

  -- A saída nasce na data INFORMADA, não na do clique.
  INSERT INTO public.caixa_movimentos
    (id, tipo, origem, descricao, categoria, valor, data, realizado, conta_pagar_id, conta_id, created_by)
  VALUES (v_mov, 'saida', 'conta_pagar', v_c.descricao, v_c.categoria, v_c.valor, p_data_pagamento, true,
          p_conta_id, p_conta_bancaria_id, v_uid);

  PERFORM set_config('bex.conta_pagar_contexto', '', true);

  RETURN jsonb_build_object('conta_id', p_conta_id, 'data_pagamento', p_data_pagamento,
                            'valor', v_c.valor, 'movimento_id', v_mov, 'conta_bancaria_id', p_conta_bancaria_id);
END
$function$;

CREATE OR REPLACE FUNCTION public.estornar_conta_pagar(p_conta_id uuid, p_motivo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid           uuid := auth.uid();
  v_motivo        text := btrim(coalesce(p_motivo, ''));
  v_c             public.contas_pagar%ROWTYPE;
  v_desconciliadas jsonb;
  v_removidos     jsonb;
  v_desligados    jsonb;
  v_reembolsos    integer;
  v_qtd           integer;
BEGIN
  IF v_uid IS NULL OR NOT public.has_role(v_uid, 'admin'::public.app_role) THEN
    -- Fase 2A: só admin, como antes; agora a recusa fica no histórico da conta.
    RETURN public._negar_conta_pagar(p_conta_id, 'estornar', 'Só o administrador estorna pagamento de conta a pagar.');
  END IF;
  IF length(v_motivo) < 5 THEN
    RAISE EXCEPTION 'Escreva o motivo do estorno (pelo menos 5 caracteres).';
  END IF;

  SELECT * INTO v_c FROM public.contas_pagar WHERE id = p_conta_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conta a pagar não encontrada.'; END IF;
  IF v_c.status <> 'paga' THEN RAISE EXCEPTION 'Só conta paga pode ser estornada.'; END IF;

  -- 1. Linha do extrato que estava conciliada com a saída deste pagamento volta para a fila de conciliação.
  WITH alvo AS (
    SELECT m.id FROM public.caixa_movimentos m
     WHERE m.conta_pagar_id = p_conta_id AND m.origem = 'conta_pagar'
  ), t AS (
    UPDATE public.banco_transacoes b
       SET conciliado = false, caixa_movimento_id = NULL
     WHERE b.caixa_movimento_id IN (SELECT id FROM alvo)
    RETURNING b.id
  )
  SELECT coalesce(jsonb_agg(t.id), '[]'::jsonb) INTO v_desconciliadas FROM t;

  -- 2. A saída que o pagamento lançou sai do caixa. tg_auditar guarda a linha inteira em logs_auditoria.
  WITH d AS (
    DELETE FROM public.caixa_movimentos m
     WHERE m.conta_pagar_id = p_conta_id AND m.origem = 'conta_pagar'
    RETURNING m.id, m.data, m.valor, m.conta_id
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'data', d.data, 'valor', d.valor,
                                               'conta_bancaria_id', d.conta_id)), '[]'::jsonb)
    INTO v_removidos FROM d;

  -- 3. Linha de extrato (ou outra origem) ligada à conta: extrato não se apaga, só se desliga.
  WITH u AS (
    UPDATE public.caixa_movimentos m SET conta_pagar_id = NULL
     WHERE m.conta_pagar_id = p_conta_id
    RETURNING m.id
  )
  SELECT coalesce(jsonb_agg(u.id), '[]'::jsonb) INTO v_desligados FROM u;

  -- 4. tg_reembolso_pago_com_a_conta marcou os reembolsos como pagos junto com a conta; aqui eles voltam.
  UPDATE public.reembolsos
     SET status = 'aprovado', pago_em = NULL
   WHERE conta_pagar_id = p_conta_id AND status = 'pago';
  GET DIAGNOSTICS v_reembolsos = ROW_COUNT;

  -- 5. A conta reabre. Atraso continua vindo da data de vencimento, não do status.
  PERFORM set_config('bex.conta_pagar_contexto',
    jsonb_build_object('conta_id', p_conta_id, 'motivo', v_motivo,
                       'movimentos_removidos', v_removidos, 'extrato_desligado', v_desligados,
                       'transacoes_desconciliadas', v_desconciliadas,
                       'reembolsos_reabertos', v_reembolsos)::text,
    true);

  UPDATE public.contas_pagar
     SET status = 'aberta', data_pagamento = NULL, updated_at = now()
   WHERE id = p_conta_id AND status = 'paga';
  GET DIAGNOSTICS v_qtd = ROW_COUNT;
  IF v_qtd <> 1 THEN RAISE EXCEPTION 'A conta não foi reaberta.'; END IF;

  PERFORM set_config('bex.conta_pagar_contexto', '', true);

  RETURN jsonb_build_object('conta_id', p_conta_id, 'valor', v_c.valor,
                            'data_pagamento_estornada', v_c.data_pagamento,
                            'movimentos_removidos', jsonb_array_length(v_removidos),
                            'extrato_desligado', jsonb_array_length(v_desligados),
                            'transacoes_desconciliadas', jsonb_array_length(v_desconciliadas),
                            'reembolsos_reabertos', v_reembolsos);
END
$function$;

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

-- Mínimas, com os trechos que a migração troca.
CREATE FUNCTION public.pendencias_do_sistema() RETURNS TABLE(chave text, qtd int, texto text) LANGUAGE plpgsql AS $f$
BEGIN
  RETURN QUERY SELECT 'comissoes_a_pagar', count(*)::int,
    'Pague no fechamento e marque como paga em Financeiro › Comissões.'
    FROM public.comissoes WHERE status = 'a_pagar' HAVING count(*) > 0;
END $f$;
CREATE FUNCTION public.lembretes_da_equipe() RETURNS text LANGUAGE plpgsql AS $f$
DECLARE v int;
BEGIN
  SELECT count(*) INTO v FROM public.comissoes co
    WHERE co.status = 'a_pagar';
  RETURN v || ' Pague no fechamento e marque como paga em Pagamentos e comissões.';
END $f$;
CREATE FUNCTION public.ponto_de_equilibrio(p_mes date) RETURNS numeric LANGUAGE plpgsql AS $f$
DECLARE v_ini date := date_trunc('month', p_mes); v_fim date := date_trunc('month', p_mes) + interval '1 month'; v numeric;
BEGIN
  SELECT COALESCE(sum(valor), 0) INTO v
  FROM public.contas_pagar WHERE vencimento >= v_ini AND vencimento < v_fim;
  RETURN v;
END $f$;

-- Gente e dados inventados.
INSERT INTO perfil_permissoes VALUES
  ('admin','financeiro.read'),('admin','pagamentos.create'),('admin','pagamentos.confirm'),('admin','manutencao.manage'),
  ('financeiro','financeiro.read'),('financeiro','pagamentos.create'),('financeiro','pagamentos.confirm'),
  ('gestor','financeiro.read'),('gestor','manutencao.manage'),
  ('vendedor','pagamentos.create'),('vendedor','pagamentos.confirm');
INSERT INTO usuarios SELECT ('00000000-0000-0000-0000-0000000000a'||n)::uuid, nome
  FROM (VALUES (1,'Admin Teste'),(2,'Financeiro Teste'),(3,'Gestor Teste'),(4,'Vendedora Um'),(5,'Vendedora Dois')) v(n,nome);
INSERT INTO user_roles VALUES ('00000000-0000-0000-0000-0000000000a1','admin'),('00000000-0000-0000-0000-0000000000a2','financeiro'),
  ('00000000-0000-0000-0000-0000000000a3','gestor'),('00000000-0000-0000-0000-0000000000a4','vendedor'),('00000000-0000-0000-0000-0000000000a5','vendedor');
INSERT INTO contas_bancarias VALUES ('00000000-0000-0000-0000-0000000000b1','Banco A'),('00000000-0000-0000-0000-0000000000b2','Banco B');
INSERT INTO ordens_servico SELECT ('00000000-0000-0000-0000-0000000001'||lpad(n::text,2,'0'))::uuid, 100+n, 'OS de teste '||n, NULL FROM generate_series(1,8) n;
INSERT INTO comissoes (os_id, usuario_id, base, pct, valor, status)
  SELECT ('00000000-0000-0000-0000-0000000001'||lpad(n::text,2,'0'))::uuid,
         CASE WHEN n IN (3,6) THEN '00000000-0000-0000-0000-0000000000a5'::uuid ELSE '00000000-0000-0000-0000-0000000000a4' END,
         1000*n, 1, 10*n, CASE WHEN n = 5 THEN 'paga' ELSE 'a_pagar' END FROM generate_series(1,6) n;
INSERT INTO maquinas VALUES ('00000000-0000-0000-0000-0000000000c1','Plotter Teste');

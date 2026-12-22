-- Banco mínimo para ensaiar 20261222170000, 171000 e 172000. Dados inventados. baixar_estoque_os,
-- estornar_baixa_estoque_os, os_bloqueios_para, a reserva e os gatilhos partem do texto lido do banco vivo em 22/12/2026,
-- encurtados no que não entra nos cenários; fechar_os é um resumo. Os trechos que a migração troca são idênticos aos vivos.
DO $$ BEGIN
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('t.uid', true), '')::uuid $$;
CREATE TYPE status_os AS ENUM ('entrada','aguardando_briefing','briefing_ok','design','aguardando_aprovacao_arte','arte_aprovada','arte_rejeitada','aguardando_producao','producao','em_producao','em_impressao','em_corte','em_acabamento','em_uv','em_laser_cnc','em_3d','controle_qualidade','aguardando_retirada','aguardando_entrega','em_entrega','em_instalacao','concluido','faturado','cancelado','retrabalho','pausado');
CREATE TABLE perfis (uid uuid, permissao text);
CREATE FUNCTION has_permission(_user_id uuid, _permission text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM perfis WHERE uid = _user_id AND permissao = _permission) $$;
CREATE FUNCTION can_see_financials(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT has_permission(_user_id, 'financeiro.read') $$;
CREATE FUNCTION is_staff(_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT EXISTS (SELECT 1 FROM perfis WHERE uid = _user_id) $$;
CREATE FUNCTION hoje_br() RETURNS date LANGUAGE sql STABLE AS $$ SELECT current_date $$;
CREATE FUNCTION require_permission(_permission text) RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER AS $$
BEGIN IF NOT coalesce(has_permission(auth.uid(), _permission), false) THEN RAISE EXCEPTION 'Permissão necessária: %', _permission; END IF; RETURN auth.uid(); END $$;

CREATE TABLE ordens_servico (id uuid PRIMARY KEY, numero int, orcamento_id uuid, responsavel_id uuid DEFAULT gen_random_uuid(), status status_os DEFAULT 'entrada', status_geral text DEFAULT 'entrada',
  status_producao text, finalidade text DEFAULT 'uso_interno', valor_total numeric DEFAULT 0, custo_real numeric DEFAULT 0, custo_previsto numeric DEFAULT 0, margem_real numeric,
  estoque_baixado boolean DEFAULT false, fechamento_estimativas jsonb DEFAULT '[]', updated_at timestamptz DEFAULT now());
CREATE TABLE orcamentos (id uuid PRIMARY KEY, numero int, titulo text, status text, os_id uuid REFERENCES ordens_servico(id), margem_estimada numeric, created_at timestamptz DEFAULT now());
CREATE TABLE orcamento_itens (id uuid PRIMARY KEY, orcamento_id uuid REFERENCES orcamentos(id), descricao text);
CREATE TABLE orcamentos_3d (os_id uuid, orcamento_id uuid);
CREATE TABLE itens_os (id uuid PRIMARY KEY, os_id uuid REFERENCES ordens_servico(id), orcamento_item_id uuid, quantidade numeric);
CREATE TABLE os_autorizacoes (os_id uuid, tipo text);
CREATE TABLE pagamentos (id uuid DEFAULT gen_random_uuid(), os_id uuid, valor numeric, status text);
CREATE TABLE arquivos (os_id uuid, final_producao boolean);
CREATE TABLE aprovacoes (os_id uuid, usuario_id uuid, tipo text, aprovado boolean);
CREATE TABLE user_roles (user_id uuid, role text);
CREATE TABLE materiais (id uuid PRIMARY KEY, nome text, unidade text, estoque numeric DEFAULT 0, largura_bobina_m numeric);
CREATE TABLE material_lotes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), material_id uuid REFERENCES materiais(id), quantidade numeric CHECK (quantidade >= 0), quantidade_reservada numeric DEFAULT 0 CHECK (quantidade_reservada >= 0),
  unidade text, custo_unitario_snapshot numeric DEFAULT 0, validade date, status text DEFAULT 'disponivel', created_at timestamptz DEFAULT now());
CREATE TABLE os_materiais_obrigatorios (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, material_id uuid, quantidade numeric CHECK (quantidade > 0), created_at timestamptz DEFAULT now(), UNIQUE (os_id, material_id));
CREATE TABLE os_materiais_previstos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, os_item_id uuid, tarefa_id uuid, material_id uuid, quantidade numeric, unidade text, custo_unitario_previsto numeric DEFAULT 0);
CREATE TABLE estoque_reservas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, os_item_id uuid, tarefa_id uuid, material_id uuid, lote_id uuid, quantidade numeric, quantidade_baixada numeric DEFAULT 0,
  status text DEFAULT 'reservada', created_by uuid, created_at timestamptz DEFAULT now(), liberada_em timestamptz, liberada_motivo text);
CREATE TABLE movimentacoes_estoque (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), material_id uuid, tipo text, quantidade numeric, os_id uuid, usuario_id uuid, created_at timestamptz DEFAULT now(), lote_id uuid, unidade text,
  custo_unitario_snapshot numeric, os_item_id uuid, tarefa_id uuid, origem text, movimentacao_origem_id uuid, motivo text);
CREATE TABLE custos_operacionais_os (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid, os_item_id uuid, tarefa_id uuid, categoria text, origem text, quantidade numeric, valor_unitario numeric,
  total numeric GENERATED ALWAYS AS (round(quantidade * valor_unitario, 2)) STORED, data timestamptz DEFAULT now(), usuario_id uuid);
CREATE VIEW vw_resultado_os AS SELECT o.id AS os_id, sum(c.total) AS custo_realizado, NULL::numeric AS margem_realizada FROM ordens_servico o LEFT JOIN custos_operacionais_os c ON c.os_id = o.id GROUP BY o.id;
CREATE TABLE eventos_negocio (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), entidade text, entidade_id uuid, os_id uuid, cliente_id uuid, tipo text, titulo text, descricao text, dados_anteriores jsonb, dados_posteriores jsonb, usuario_id uuid);
CREATE TABLE logs_auditoria (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), usuario_id uuid, entidade text NOT NULL, entidade_id uuid, acao text NOT NULL, detalhes jsonb);
CREATE TABLE contas_bancarias (id uuid PRIMARY KEY);
CREATE TABLE caixa_movimentos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tipo text, origem text, descricao text, valor numeric, data date DEFAULT current_date, realizado boolean DEFAULT true, os_id uuid, pagamento_id uuid, conta_pagar_id uuid, conta_id uuid);
CREATE TABLE banco_transacoes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), conta_id uuid, descricao text, valor numeric, tipo text, conciliado boolean DEFAULT false, caixa_movimento_id uuid REFERENCES caixa_movimentos(id) ON DELETE SET NULL);
CREATE TABLE maquinas (id uuid PRIMARY KEY, nome text, tipo text, setor text, custo_hora numeric, velocidade_m2_h numeric, velocidade_calculo_m2_h numeric);
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE maquinas_agenda (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), maquina_id uuid, os_id uuid, status text, inicio timestamptz, inicio_previsto timestamptz, fim_previsto timestamptz, inicio_real timestamptz, fim_real timestamptz, minutos_reais int,
  EXCLUDE USING gist (maquina_id WITH =, tstzrange(inicio_previsto, fim_previsto, '[)') WITH &&) WHERE (status IN ('agendado','em_producao')));
CREATE TABLE apontamentos_producao (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), os_id uuid REFERENCES ordens_servico(id) ON DELETE SET NULL, maquina_id uuid, etapa text NOT NULL, setor text, quantidade numeric NOT NULL DEFAULT 0,
  iniciado_em timestamptz NOT NULL DEFAULT now(), finalizado_em timestamptz, operador_id uuid, observacoes text, created_at timestamptz DEFAULT now(), agenda_id uuid);

CREATE FUNCTION tg_auditar() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v jsonb := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
BEGIN INSERT INTO logs_auditoria (usuario_id, entidade, entidade_id, acao, detalhes) VALUES (auth.uid(), TG_TABLE_NAME, (v->>'id')::uuid, lower(TG_OP), v); RETURN NULL; END $$;
CREATE TRIGGER tg_auditar_caixa AFTER INSERT OR DELETE OR UPDATE ON caixa_movimentos FOR EACH ROW EXECUTE FUNCTION tg_auditar();
CREATE FUNCTION registrar_evento_os(p_os_id uuid, p_entidade text, p_entidade_id uuid, p_tipo text, p_titulo text, p_descricao text DEFAULT NULL, p_dados jsonb DEFAULT '{}') RETURNS void LANGUAGE sql AS
$$ INSERT INTO eventos_negocio(entidade, entidade_id, os_id, tipo, titulo, descricao, dados_posteriores, usuario_id) VALUES ($2, $3, $1, $4, $5, $6, $7, auth.uid()) $$;
CREATE FUNCTION os_esta_encerrada(p_status status_os) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$ SELECT COALESCE(p_status IN ('concluido', 'faturado', 'cancelado'), false) $$;
CREATE FUNCTION etapa_da_os(p_status status_os) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN p_status IN ('entrada', 'aguardando_briefing') THEN 'entrada'
    WHEN p_status IN ('briefing_ok') THEN 'validado'
    WHEN p_status IN ('design', 'aguardando_aprovacao_arte', 'arte_aprovada', 'arte_rejeitada') THEN 'pre_impressao'
    WHEN p_status IN ('aguardando_producao') THEN 'fila_producao'
    WHEN p_status IN ('em_impressao', 'em_corte', 'em_laser_cnc', 'em_3d', 'em_uv', 'em_producao', 'producao') THEN 'producao'
    WHEN p_status IN ('em_acabamento', 'controle_qualidade', 'retrabalho') THEN 'acabamento'
    WHEN p_status IN ('aguardando_retirada', 'aguardando_entrega', 'em_entrega', 'em_instalacao', 'concluido', 'faturado') THEN 'saida'
    WHEN p_status IN ('pausado', 'cancelado') THEN 'fora_do_fluxo'
  END $$;
CREATE FUNCTION status_os_exige_validacoes_producao(_status status_os) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$ SELECT _status IN ('aguardando_producao','producao','em_producao','em_impressao','em_corte','em_acabamento','em_uv','em_laser_cnc','em_3d','controle_qualidade','aguardando_retirada','aguardando_entrega','em_entrega','em_instalacao','concluido','faturado') $$;
CREATE FUNCTION os_e_impressao_3d(uuid, uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
CREATE FUNCTION arte_aprovada_da_os(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT true $$;
CREATE FUNCTION os_espera_validacao_do_gestor(p_os_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT EXISTS (SELECT 1 FROM ordens_servico o WHERE o.id = p_os_id AND o.finalidade = 'venda' AND etapa_da_os(o.status) = 'entrada' AND NOT EXISTS (SELECT 1 FROM os_autorizacoes au WHERE au.os_id = o.id AND au.tipo = 'atendimento_validado')) $$;
CREATE FUNCTION tg_bloquear_update_status_os() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NEW.status IS DISTINCT FROM OLD.status AND COALESCE(current_setting('app.avancar_os_status', true), '') <> 'on' THEN RAISE EXCEPTION 'Alteração direta de status bloqueada.'; END IF; RETURN NEW; END $$;
CREATE TRIGGER tg_bloquear_update_status_os BEFORE UPDATE OF status ON ordens_servico FOR EACH ROW EXECUTE FUNCTION tg_bloquear_update_status_os();
CREATE FUNCTION tg_lote_recalcular_estoque() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN UPDATE materiais SET estoque = (SELECT coalesce(sum(quantidade),0) FROM material_lotes WHERE material_id = NEW.material_id) WHERE id = NEW.material_id; RETURN NULL; END $$;
CREATE TRIGGER tg_material_lotes_saldo AFTER INSERT OR UPDATE ON material_lotes FOR EACH ROW EXECUTE FUNCTION tg_lote_recalcular_estoque();
\i docs/ensaio-ligacoes-da-os-e-do-flexi/funcoes-vivas.sql

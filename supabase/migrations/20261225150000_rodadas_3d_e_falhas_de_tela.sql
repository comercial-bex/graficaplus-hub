-- Revisão dos módulos em uso (25/12/2026).
--
-- 1. Impressão 3D em lote. Cada rodada é uma linha de `producao_3d_jobs` e só se apontava uma por vez: ninguém
--    apontou nenhuma, o filamento nunca saiu do estoque e o custo real ficou vazio. `registrar_rodadas_3d` aponta
--    N rodadas da mesma placa de uma vez; quem baixa o filamento continua sendo o gatilho de cada apontamento.
-- 2. OS encerrada larga a fila: rodada 3D aberta e reserva de máquina de OS concluída ou cancelada ficavam vivas
--    para sempre e pesavam na divisão entre as impressoras. Reabrir a OS devolve o que esta regra fechou.
-- 3. `falhas_de_tela`: a mensagem de erro que a pessoa viu, para o administrador saber antes de alguém reclamar.

ALTER TABLE public.producao_3d_jobs ADD COLUMN IF NOT EXISTS encerrado_com_a_os boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.producao_3d_jobs.encerrado_com_a_os IS
  'A OS fechou com a rodada ainda aberta, sem apontamento: o filamento dela não saiu do estoque.';
ALTER TABLE public.maquinas_agenda ADD COLUMN IF NOT EXISTS encerrada_com_a_os boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS idx_producao_3d_jobs_os_placa ON public.producao_3d_jobs (os_id, placa_id);

CREATE OR REPLACE FUNCTION public.registrar_rodadas_3d(
  p_os_id uuid, p_placa_id uuid, p_quantas integer, p_resultado text DEFAULT 'sucesso',
  p_minutos numeric DEFAULT NULL, p_percentual numeric DEFAULT NULL, p_observacao text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_uid uuid; v_job record; v_n int := 0; v_abertas int; v_rep int; v_seg int;
BEGIN
  v_uid := public.require_permission('impressao3d.production.update');
  IF p_resultado IS NULL OR p_resultado NOT IN ('sucesso', 'falha') THEN
    RAISE EXCEPTION 'O resultado da rodada é "deu certo" ou "falhou".';
  END IF;
  IF coalesce(p_quantas, 0) < 1 OR p_quantas > 300 THEN
    RAISE EXCEPTION 'Informe de 1 a 300 rodadas.';
  END IF;
  IF p_minutos IS NOT NULL AND (p_minutos <= 0 OR p_minutos > 10080) THEN
    RAISE EXCEPTION 'O tempo por rodada precisa ser maior que zero e de no máximo 7 dias.';
  END IF;
  IF p_resultado = 'falha' AND (p_percentual IS NULL OR p_percentual < 0 OR p_percentual > 100) THEN
    RAISE EXCEPTION 'Na falha, informe quanto do filamento foi gasto, de 0 a 100%%.';
  END IF;

  -- A OS é a trava: duas pessoas apontando a mesma placa entram em fila, em vez de gastar o filamento em dobro.
  PERFORM 1 FROM public.ordens_servico o WHERE o.id = p_os_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'OS não encontrada'; END IF;

  SELECT count(*) INTO v_abertas FROM public.producao_3d_jobs j
   WHERE j.os_id = p_os_id AND j.placa_id IS NOT DISTINCT FROM p_placa_id
     AND (j.status IN ('planejado', 'aguardando_material', 'em_impressao', 'pausado') OR j.encerrado_com_a_os);
  IF v_abertas < p_quantas THEN
    RAISE EXCEPTION 'Faltam % rodadas desta placa e você informou %. Atualize a tela e confira.', v_abertas, p_quantas;
  END IF;

  v_seg := round(p_minutos * 60)::int;
  FOR v_job IN
    SELECT j.* FROM public.producao_3d_jobs j
     WHERE j.os_id = p_os_id AND j.placa_id IS NOT DISTINCT FROM p_placa_id
       AND (j.status IN ('planejado', 'aguardando_material', 'em_impressao', 'pausado') OR j.encerrado_com_a_os)
     ORDER BY array_position(ARRAY['em_impressao', 'pausado'], j.status) NULLS LAST, j.repeticao, j.id
     LIMIT p_quantas
  LOOP
    INSERT INTO public.producao_3d_apontamentos
      (job_id, operador_id, inicio, fim, resultado, tempo_real_segundos, percentual_consumido_antes_falha, observacao)
    VALUES (v_job.id, v_uid, now() - make_interval(secs => coalesce(v_seg, 0)), now(), p_resultado, v_seg,
            CASE WHEN p_resultado = 'falha' THEN p_percentual END, nullif(btrim(p_observacao), ''));
    UPDATE public.producao_3d_jobs
       SET status = CASE WHEN p_resultado = 'falha' THEN 'falha' ELSE 'concluido' END, encerrado_com_a_os = false
     WHERE id = v_job.id;
    -- A rodada que falhou tem de ser refeita: entra outra no lugar, senão a peça some da conta.
    IF p_resultado = 'falha' AND NOT v_job.encerrado_com_a_os THEN
      SELECT coalesce(max(repeticao), 0) + 1 INTO v_rep FROM public.producao_3d_jobs
       WHERE os_id = p_os_id AND placa_id IS NOT DISTINCT FROM p_placa_id;
      INSERT INTO public.producao_3d_jobs
        (os_id, os_item_id, orcamento_3d_id, placa_id, maquina_id, status, repeticao, custo_previsto_snapshot)
      VALUES (v_job.os_id, v_job.os_item_id, v_job.orcamento_3d_id, v_job.placa_id, v_job.maquina_id, 'planejado',
              v_rep, v_job.custo_previsto_snapshot);
    END IF;
    v_n := v_n + 1;
  END LOOP;

  RETURN jsonb_build_object('registradas', v_n,
    'faltam', v_abertas - CASE WHEN p_resultado = 'falha' THEN 0 ELSE v_n END);
END $function$;
REVOKE ALL ON FUNCTION public.registrar_rodadas_3d(uuid, uuid, integer, text, numeric, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_rodadas_3d(uuid, uuid, integer, text, numeric, numeric, text) TO authenticated;

CREATE OR REPLACE FUNCTION public._os_acerta_fila_de_maquina(p_os_id uuid, p_encerrada boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF p_encerrada THEN
    UPDATE public.producao_3d_jobs SET status = 'cancelado', encerrado_com_a_os = true
     WHERE os_id = p_os_id AND status IN ('planejado', 'aguardando_material', 'em_impressao', 'pausado');
    UPDATE public.maquinas_agenda SET status = 'cancelado', encerrada_com_a_os = true
     WHERE os_id = p_os_id AND status = 'agendado';
  ELSE
    UPDATE public.producao_3d_jobs SET status = 'planejado', encerrado_com_a_os = false
     WHERE os_id = p_os_id AND encerrado_com_a_os;
    -- O horário antigo pode ter sido dado a outra OS: a que não couber continua cancelada e se agenda de novo.
    UPDATE public.maquinas_agenda a SET status = 'agendado', encerrada_com_a_os = false
     WHERE a.os_id = p_os_id AND a.encerrada_com_a_os AND coalesce(a.fim_previsto, a.fim) > now()
       AND NOT EXISTS (SELECT 1 FROM public.maquinas_agenda b
                        WHERE b.maquina_id = a.maquina_id AND b.id <> a.id AND b.status IN ('agendado', 'em_producao')
                          AND tstzrange(coalesce(b.inicio_previsto, b.inicio), coalesce(b.fim_previsto, b.fim))
                           && tstzrange(coalesce(a.inicio_previsto, a.inicio), coalesce(a.fim_previsto, a.fim)));
  END IF;
EXCEPTION WHEN OTHERS THEN
  -- Acessório: nunca impede fechar, cancelar ou reabrir a OS.
  RAISE WARNING 'A fila de máquina da OS % não foi acertada: %', p_os_id, SQLERRM;
END $function$;
REVOKE ALL ON FUNCTION public._os_acerta_fila_de_maquina(uuid, boolean) FROM PUBLIC, anon, authenticated;

-- Mora na função do gatilho que já existe: criar outro gatilho em `ordens_servico` travaria a tabela da equipe.
CREATE OR REPLACE FUNCTION public.tg_os_libera_reservas()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text IN ('concluido','faturado','cancelado') THEN
    PERFORM public.liberar_reservas_da_os(NEW.id,
      CASE WHEN NEW.status::text='cancelado' THEN 'OS cancelada' ELSE 'OS encerrada' END);
    PERFORM public._os_acerta_fila_de_maquina(NEW.id, true);
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND OLD.status::text IN ('concluido','faturado','cancelado') THEN
    PERFORM public._os_acerta_fila_de_maquina(NEW.id, false);
  END IF;
  RETURN NULL;
END $function$;

REVOKE ALL ON FUNCTION public.tg_os_libera_reservas() FROM PUBLIC, anon, authenticated;

-- O que já ficou para trás. Nenhum apontamento é inventado: o filamento dessas OS segue sem baixa e a tela diz isso.
SELECT public._os_acerta_fila_de_maquina(o.id, true) FROM public.ordens_servico o
 WHERE o.status::text IN ('concluido','faturado','cancelado');

CREATE TABLE IF NOT EXISTS public.falhas_de_tela (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL DEFAULT auth.uid(),
  tela text NOT NULL CHECK (length(tela) BETWEEN 1 AND 120),
  mensagem text NOT NULL CHECK (length(mensagem) BETWEEN 1 AND 300),
  detalhe text CHECK (length(detalhe) <= 300),
  codigo text CHECK (length(codigo) <= 20),
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_falhas_de_tela_criado_em ON public.falhas_de_tela (criado_em DESC);
ALTER TABLE public.falhas_de_tela ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.falhas_de_tela FROM PUBLIC, anon, authenticated;
GRANT INSERT, SELECT ON public.falhas_de_tela TO authenticated;
GRANT ALL ON public.falhas_de_tela TO service_role;
DROP POLICY IF EXISTS "falha grava a propria" ON public.falhas_de_tela;
CREATE POLICY "falha grava a propria" ON public.falhas_de_tela
  FOR INSERT TO authenticated WITH CHECK (usuario_id = (SELECT auth.uid()));
DROP POLICY IF EXISTS "falha admin le" ON public.falhas_de_tela;
CREATE POLICY "falha admin le" ON public.falhas_de_tela
  FOR SELECT TO authenticated USING (public.has_role((SELECT auth.uid()), 'admin'));
COMMENT ON TABLE public.falhas_de_tela IS
  'Mensagem de erro que a pessoa viu, com a tela e o código. Sem conteúdo digitado: números longos e e-mails saem mascarados.';

NOTIFY pgrst, 'reload schema';

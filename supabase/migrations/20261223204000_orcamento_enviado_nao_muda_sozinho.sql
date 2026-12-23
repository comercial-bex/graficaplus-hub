-- APLICADA no banco vivo em 23/12/2026.
-- Regra do dono (23/12/2026): orçamento que já foi enviado só muda se alguém corrigir à mão.
-- Mudar o preço da tabela já não mexia em orçamento gravado. Três caminhos ainda podiam mexer:
--   1) trocar o cliente de um orçamento enviado reaplicava a tabela de hoje em todos os itens;
--   2) mexer num item de um orçamento enviado relia a taxa de prazo de hoje;
--   3) uma correção em massa feita direto no banco podia alcançar preço de orçamento antigo.
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $m$
DECLARE d text; n text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace
     AND proname='tg_orcamento_modo_parceiro_automatico' AND md5(prosrc)='c6feed06befb8525b7b988120f590d1b';
  IF d IS NULL THEN RAISE EXCEPTION 'tg_orcamento_modo_parceiro_automatico mudou no banco.'; END IF;
  n := replace(d, $a$NEW.status::text IN ('rascunho', 'enviado')$a$, $b$NEW.status::text = 'rascunho'$b$);
  IF n = d THEN RAISE EXCEPTION 'trecho do cliente não encontrado.'; END IF;
  EXECUTE n;

  SELECT pg_get_functiondef(oid) INTO d FROM pg_proc WHERE pronamespace='public'::regnamespace
     AND proname='recalcular_taxa_prazo' AND md5(prosrc)='add13a9b9b1e29e91b8f169b88066971';
  IF d IS NULL THEN RAISE EXCEPTION 'recalcular_taxa_prazo mudou no banco.'; END IF;
  n := replace(d, $a$  IF NOT FOUND THEN RETURN; END IF;

  SELECT COALESCE(sum(valor_total), 0)$a$, $b$  IF NOT FOUND THEN RETURN; END IF;
  -- Já enviado: vale a taxa que o cliente recebeu, não a de hoje.
  IF v_o.status <> 'rascunho' THEN
    v_pz.taxa_percentual := COALESCE((SELECT (i.produto_snapshot ->> 'taxa_percentual')::numeric
      FROM public.orcamento_itens i
     WHERE i.orcamento_id = p_orc AND i.origem_calculo = 'taxa_prazo'
       AND i.produto_snapshot ->> 'prazo' = v_o.prazo_tipo
     ORDER BY i.ordem LIMIT 1), v_pz.taxa_percentual);
  END IF;

  SELECT COALESCE(sum(valor_total), 0)$b$);
  IF n = d THEN RAISE EXCEPTION 'trecho da taxa não encontrado.'; END IF;
  EXECUTE n;
END $m$;

-- Gravação sem pessoa nem servidor por trás (migração, rotina do banco) não muda preço de orçamento que saiu do rascunho.
-- Uma correção pedida pelo dono abre a porta com set_config('bex.correcao_de_orcamento', 'on', true).
CREATE OR REPLACE FUNCTION public.tg_item_enviado_nao_muda_sozinho()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL AND COALESCE(auth.role(), '') = ''
     AND COALESCE(current_setting('bex.correcao_de_orcamento', true), '') <> 'on'
     AND EXISTS (SELECT 1 FROM public.orcamentos o WHERE o.id = OLD.orcamento_id AND o.status::text <> 'rascunho') THEN
    RAISE EXCEPTION 'Orçamento já enviado só muda à mão: esta gravação automática mudaria o preço de um item.'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.tg_item_enviado_nao_muda_sozinho() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS zzz_item_enviado_nao_muda_sozinho ON public.orcamento_itens;
CREATE TRIGGER zzz_item_enviado_nao_muda_sozinho BEFORE UPDATE ON public.orcamento_itens FOR EACH ROW
  WHEN (OLD.valor_unitario IS DISTINCT FROM NEW.valor_unitario OR OLD.valor_total IS DISTINCT FROM NEW.valor_total
        OR OLD.preco_m2 IS DISTINCT FROM NEW.preco_m2 OR OLD.desconto IS DISTINCT FROM NEW.desconto)
  EXECUTE FUNCTION public.tg_item_enviado_nao_muda_sozinho();

-- Chaveiro acrílico: o dono disse em 23/12/2026 que sai em média a R$ 10 ou R$ 11. Estava em R$ 6,80 desde 09/12.
UPDATE public.produtos SET preco_base = 11 WHERE id = '9dcd6d18-9b2c-4fc6-8067-f2fc6651d7ca' AND preco_base = 6.8;

COMMIT;

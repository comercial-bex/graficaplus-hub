-- ============================================================================
-- O adesivo impresso passa a se chamar "Adesivo impresso" (10/12/2026, decisão do dono).
--
-- O produto "Adesivo vinil branco impresso" (SKU ADE-VIN) é UM produto só, com dois preços: o de balcão (cliente final) e o da tabela
-- do parceiro, que o WhatsApp chama de "Adesivo TOP" (mais barato, com faixa progressiva acima de 6 m² na linha). O nome trazia o
-- material ("vinil branco"), que já é um campo à parte (material principal), e a tela mostrava o mesmo nome com 69,90 numa tabela
-- e com 29,90 na outra: parecia que eram dois produtos. O dono confirmou: é o MESMO adesivo, só mais barato para o parceiro.
--
-- O que muda (nada de preço, de custo, de margem ou de regra):
--   * `produtos.nome`: "Adesivo vinil branco impresso" -> "Adesivo impresso";
--   * `produtos.observacoes_internas`: uma nota (interna) dizendo que na tabela do parceiro este produto é o "Adesivo TOP" e qual era o nome antigo;
--   * `produto_ficha.apelidos`: acrescenta "adesivo top", "adesivo vinil branco", "vinil branco impresso" e o nome antigo, para a busca do
--     produto, o "Orçamento com IA" e o atendente do WhatsApp continuarem achando o adesivo por qualquer um dos nomes que a equipe usa.
--
-- O que NÃO muda de propósito: os 66 itens de orçamento, as 25 linhas de OS, as versões, as mensagens e os registros que já trazem o
-- nome antigo. São o que foi mostrado ao cliente e o que foi dito na produção; reescrever apagaria a história. Os textos de IA das fichas
-- ("outro tamanho é o Adesivo vinil branco impresso") também ficam: o nome antigo é apelido do produto, então a IA continua entendendo, e
-- o texto foi revisado pelo dono (`ia_revisado_por`), que não se reescreve por baixo.
--
-- Ordem de entrega: a tela do "Material do adesivo" casa o produto pelo NOME e agora aceita os dois (`tambemChamado`), então esta migração
-- pode ser aplicada antes ou depois de o front ser publicado sem o cartão "Branco TOP" sumir. Publicar o front primeiro é o mais limpo.
-- ============================================================================

DO $guarda$
DECLARE
  v_nome text;
BEGIN
  SELECT nome INTO v_nome FROM public.produtos WHERE id = 'aef1d1c9-5dbb-4860-bb80-818d64729464';
  IF v_nome IS NULL THEN
    RAISE EXCEPTION 'O produto do adesivo impresso (aef1d1c9-5dbb-4860-bb80-818d64729464) não existe.';
  END IF;
  IF v_nome NOT IN ('Adesivo vinil branco impresso', 'Adesivo impresso') THEN
    RAISE EXCEPTION 'O produto do adesivo impresso agora se chama "%": releia antes de sobrescrever.', v_nome;
  END IF;
  IF v_nome = 'Adesivo vinil branco impresso'
     AND EXISTS (SELECT 1 FROM public.produtos WHERE lower(btrim(nome)) = 'adesivo impresso' AND id <> 'aef1d1c9-5dbb-4860-bb80-818d64729464') THEN
    RAISE EXCEPTION 'Já existe outro produto chamado "Adesivo impresso": renomear criaria dois com o mesmo nome.';
  END IF;
END
$guarda$;

DO $renomear$
DECLARE
  v_id constant uuid := 'aef1d1c9-5dbb-4860-bb80-818d64729464';
  v_antes record;
  v_depois record;
  v_nota constant text :=
    'Na tabela do parceiro (WhatsApp) este mesmo produto se chama "Adesivo TOP": é o mesmo adesivo, só com preço de parceiro menor que o de balcão. ' ||
    'Nome anterior: "Adesivo vinil branco impresso" (renomeado em 10/12/2026, decisão do dono).';
BEGIN
  SELECT preco_base, preco_parceiro, preco_parceiro_acima, acima_de_m2, custo_medio, margem_minima, ativo
    INTO v_antes FROM public.produtos WHERE id = v_id;

  UPDATE public.produtos
     SET nome = 'Adesivo impresso',
         observacoes_internas = CASE
           WHEN coalesce(btrim(observacoes_internas), '') = '' THEN v_nota
           WHEN position('Adesivo TOP' IN observacoes_internas) > 0 THEN observacoes_internas
           ELSE observacoes_internas || E'\n' || v_nota END
   WHERE id = v_id;

  UPDATE public.produto_ficha f
     SET apelidos = coalesce(f.apelidos, '{}') || ARRAY(
           SELECT a FROM unnest(ARRAY['adesivo top', 'adesivo vinil branco', 'vinil branco impresso', 'adesivo vinil branco impresso']) AS a
            WHERE NOT (a = ANY (coalesce(f.apelidos, '{}'))))
   WHERE f.produto_id = v_id;

  -- Conferência: o nome mudou, os apelidos entraram e NENHUM preço, custo, margem ou situação mexeu.
  SELECT nome, preco_base, preco_parceiro, preco_parceiro_acima, acima_de_m2, custo_medio, margem_minima, ativo
    INTO v_depois FROM public.produtos WHERE id = v_id;
  IF v_depois.nome <> 'Adesivo impresso' THEN RAISE EXCEPTION 'O produto não ficou com o nome Adesivo impresso.'; END IF;
  IF v_depois.preco_base IS DISTINCT FROM v_antes.preco_base
     OR v_depois.preco_parceiro IS DISTINCT FROM v_antes.preco_parceiro
     OR v_depois.preco_parceiro_acima IS DISTINCT FROM v_antes.preco_parceiro_acima
     OR v_depois.acima_de_m2 IS DISTINCT FROM v_antes.acima_de_m2
     OR v_depois.custo_medio IS DISTINCT FROM v_antes.custo_medio
     OR v_depois.margem_minima IS DISTINCT FROM v_antes.margem_minima
     OR v_depois.ativo IS DISTINCT FROM v_antes.ativo THEN
    RAISE EXCEPTION 'A renomeação mexeu em preço, custo, margem ou situação do produto. Nada foi gravado.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.produto_ficha f WHERE f.produto_id = v_id
                  AND f.apelidos @> ARRAY['adesivo impresso', 'adesivo top', 'adesivo vinil branco', 'vinil branco impresso', 'adesivo vinil branco impresso']) THEN
    RAISE EXCEPTION 'Os apelidos do adesivo impresso não ficaram como esperado.';
  END IF;
  IF (SELECT count(*) FROM public.produtos WHERE lower(btrim(nome)) = 'adesivo impresso') <> 1 THEN
    RAISE EXCEPTION 'Deveria haver exatamente um produto chamado Adesivo impresso.';
  END IF;
END
$renomear$;

-- ============================================================================
-- DESFAZER (o nome volta; os apelidos novos podem ficar, não fazem mal)
-- ============================================================================
-- UPDATE public.produtos SET nome = 'Adesivo vinil branco impresso' WHERE id = 'aef1d1c9-5dbb-4860-bb80-818d64729464';
-- (e, se quiser tirar a nota, apagar a última linha de observacoes_internas deste produto)

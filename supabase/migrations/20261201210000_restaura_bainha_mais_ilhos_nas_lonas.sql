-- Restaura "Bainha + ilhós" como acabamento aceito pelas lonas (01/12/2026, pedido do Raymison).
--
-- A tela de orçamento mostrou "Bainha + ilhós" sumido da caixa "Cobrar o acabamento à parte" num
-- item de lona — só "Só bainha", "Só ilhós", "Bastão e corda", "Colagem da borda" e "Refile"
-- apareciam. Não há nenhuma migração que tenha desativado o acabamento ou removido o vínculo: a
-- tela de gestão (Produtos > Acabamentos > "Produtos que aceitam este acabamento") grava direto em
-- `produto_acabamentos`, então o desmarque aconteceu ali, em produção, sem deixar rastro em
-- migração. O Raymison tentou marcar de novo pela própria tela e não conseguiu salvar.
--
-- Sem saber dizer QUAL produto perdeu o vínculo (e sem acesso de leitura ao banco de produção
-- daqui — `produto_acabamentos` é só para `authenticated`), o reparo seguro é reafirmar o
-- vínculo-padrão que a migração 20261101320000 já tinha decidido: toda lona ativa aceita
-- "Bainha + ilhós". `ON CONFLICT DO NOTHING` não mexe em produto que já tinha o vínculo — só
-- devolve o que sumiu. Quem quiser excluir um produto específico depois, exclui pela mesma tela.
--
-- Defensivo: garante que o acabamento em si não ficou com `ativo = false` (se esse for o problema
-- real, em vez de um desmarque por produto, isso já resolve sozinho).

UPDATE public.acabamentos SET ativo = true WHERE nome = 'Bainha + ilhós' AND NOT ativo;

INSERT INTO public.produto_acabamentos (produto_id, acabamento_id, obrigatorio, padrao)
SELECT p.id, a.id, false, (p.sku = 'LON-FAI')
  FROM public.produtos p
  CROSS JOIN public.acabamentos a
 WHERE p.ativo
   AND (p.familia ILIKE 'Lonas%' OR p.sku = 'LON-FAI')
   AND a.nome = 'Bainha + ilhós'
ON CONFLICT DO NOTHING;

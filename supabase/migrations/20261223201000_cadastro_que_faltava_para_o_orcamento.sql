-- APLICADA no banco vivo em 23/12/2026, a pedido do dono, pela consulta da Lovable (não está em drizzle/migrations).
-- O cadastro que faltava e que dá para comprovar com o que já está no sistema (23/12/2026). Nenhum preço muda.
--
-- 1) Certificado A4 e Impressão A4: etapa de produção, pergunta da arte, roteiro e apelidos.
-- 2) Religa na leitura de pedidos cinco produtos desligados em 16/11/2026 por preço abaixo do mínimo ou proposta
--    pendente. Só religa quem hoje tem preço igual ou maior que o mínimo e nenhuma proposta pendente.
-- 3) Roteiro do Quadro Acrílico (texto embaralhado) e do Adesivo vinil recortado (o recorte já está no preço).
--
-- "ia_habilitado" libera só a leitura de pedido feita pela equipe: o robô do WhatsApp tem chave própria, desligada.

BEGIN;
SET LOCAL lock_timeout = '5s';

INSERT INTO public.processos (nome, etapa, base_produtividade, produtividade_fonte, produtividade_origem, tipo_maquina)
SELECT 'Impressão em papel', 'producao', 'tempo_do_produto', 'O tempo fica no produto.', 'nao_se_aplica', 'impressora_a4'
 WHERE NOT EXISTS (SELECT 1 FROM public.processos WHERE nome = 'Impressão em papel');

INSERT INTO public.produto_processos (produto_id, processo_id, ordem)
SELECT v.id, pr.id, 0
  FROM (VALUES ('046eb529-4a08-42dc-82df-404f851fbcfb'::uuid), ('8935cd25-3073-419e-98cb-a2e2c46d0078'::uuid)) v(id)
  JOIN public.produtos p ON p.id = v.id
  JOIN public.processos pr ON pr.nome = 'Impressão em papel'
 WHERE NOT EXISTS (SELECT 1 FROM public.produto_processos x WHERE x.produto_id = v.id);

INSERT INTO public.produto_perguntas (produto_id, pergunta, tipo_resposta, respostas, acoes, finalidade, ordem, obrigatoria, ia_modo, ia_instrucao)
SELECT p.id, 'A arte está pronta?', q.tipo_resposta, q.respostas, q.acoes, q.finalidade, 1, false, q.ia_modo, q.ia_instrucao
  FROM public.produtos p
  JOIN public.produto_perguntas q ON q.produto_id = 'cb58f5d8-1eaf-4019-a84c-6b311d0cf9c3' AND q.pergunta = 'A arte está pronta?'
 WHERE p.id IN ('046eb529-4a08-42dc-82df-404f851fbcfb', '8935cd25-3073-419e-98cb-a2e2c46d0078')
   AND NOT EXISTS (SELECT 1 FROM public.produto_perguntas x WHERE x.produto_id = p.id);

INSERT INTO public.produto_ficha (produto_id, apelidos, ia_habilitado, ia_personalidade, ia_como_medir, ia_perguntas)
SELECT p.id, ARRAY['certificado','diploma','certificado de curso'], true,
$t$## O que é
Certificado impresso em cores, em folha A4 de papel texturizado vergê branco 180 g.

## Onde se usa
Cursos, palestras, escolas, igrejas e homenagens.

## Observações
O tamanho é sempre A4, 21 por 29,7 cm. A impressão é só na frente.$t$,
$t$## Perguntar sempre
- Quantos certificados?
- Cada certificado leva um nome diferente ou são todos iguais?

## Se o cliente pedir outro tamanho ou papel
Avise que este produto é só A4 em papel vergê e passe o pedido para quem atende.$t$,
$t$## Antes de orçar
- Se os nomes mudam, o cliente manda a lista de nomes por escrito?
- Retira na loja ou prefere entrega?

## Regra
Nunca cite valor, desconto, comparação de preço nem prazo. Quem atende confirma.$t$
  FROM public.produtos p
 WHERE p.id = '046eb529-4a08-42dc-82df-404f851fbcfb'
ON CONFLICT (produto_id) DO NOTHING;

UPDATE public.produto_ficha
   SET apelidos = ARRAY['impressão a4','folha a4','impressão colorida','xerox colorida']
 WHERE produto_id = '8935cd25-3073-419e-98cb-a2e2c46d0078' AND COALESCE(cardinality(apelidos), 0) = 0;

UPDATE public.produto_ficha f
   SET ia_habilitado = true
  FROM public.produto_custo_real r
 WHERE r.produto_id = f.produto_id
   AND f.produto_id IN ('aef1d1c9-5dbb-4860-bb80-818d64729464', '504a9190-317b-4e44-8e7c-e9214ea0d1dd',
                        '89f0f92c-91f1-46ef-a960-7c1615497e2e', '2fcb2825-56b8-4e8b-a4f7-386cf3612e2c',
                        '71d065ab-a984-4e7f-a132-69f218fa1daf')
   AND r.preco_balcao >= r.preco_minimo_recomendado
   AND NOT EXISTS (SELECT 1 FROM public.precos_propostas pp WHERE pp.produto_id = f.produto_id AND pp.status = 'pendente');

UPDATE public.produto_ficha
   SET ia_personalidade = replace(ia_personalidade,
$a$# de acrílico transparente com adesivo vinil por trás.

## Onde se usa
Salas, recepções, decoração e quadros de avisos.
# O que é
Quadro
## Observações$a$,
$b$## O que é
Quadro de acrílico transparente com adesivo vinil por trás.

## Onde se usa
Salas, recepções, decoração e quadros de avisos.

## Observações$b$)
 WHERE produto_id = 'd64c2518-d40a-42a6-8800-794db7176eda';

UPDATE public.produto_ficha
   SET ia_perguntas = replace(ia_perguntas,
         '- Qual acabamento? Opções: Laminação de adesivo, Recorte eletrônico (plotter de recorte)', '- O adesivo vai em área externa?')
       || E'\n\n## Já incluso\nO recorte já está no preço deste produto: nunca marque Recorte eletrônico como acabamento.'
 WHERE produto_id = '622d3846-6b63-432f-8ee2-c073e7373c16' AND ia_perguntas NOT LIKE '%## Já incluso%';

DO $confere$
BEGIN
  IF EXISTS (SELECT 1 FROM public.produtos p JOIN public.produto_ficha f ON f.produto_id = p.id
              JOIN public.produto_custo_real r ON r.produto_id = p.id
              WHERE f.produto_id IN ('046eb529-4a08-42dc-82df-404f851fbcfb') AND NOT EXISTS (SELECT 1 FROM public.produto_processos x WHERE x.produto_id = p.id)) THEN
    RAISE EXCEPTION 'certificado ficou sem etapa';
  END IF;
  IF EXISTS (SELECT 1 FROM public.produto_ficha WHERE produto_id = 'd64c2518-d40a-42a6-8800-794db7176eda' AND ia_personalidade LIKE '# de acrílico%') THEN
    RAISE EXCEPTION 'roteiro do quadro não foi corrigido';
  END IF;
END $confere$;

COMMIT;

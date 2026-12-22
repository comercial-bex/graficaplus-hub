# A OS só nasce do conteúdo aprovado (22/12/2026)

Migração: `supabase/migrations/20261222150000_os_so_do_conteudo_aprovado.sql`. **Aplicada no banco vivo em 22/12/2026, a pedido do dono, e conferida.**

## O defeito

`converter_orcamento_em_os` comparava só o total de hoje com o da versão aprovada. Trocar um item, a quantidade ou a
medida sem mudar o total virava OS sem nova aprovação. A porta do 3D e um UPDATE direto de `orcamentos.os_id` não conferiam nada.

## A regra

| situação | converte? |
|---|---|
| total e itens iguais aos da versão aprovada | sim |
| item novo, tirado ou alterado (produto, descrição, quantidade, medida, preço, acabamento...), mesmo com o total igual | não: pede nova aprovação |
| total diferente | não (já era assim; a mensagem agora cita o botão que existe) |
| nova aprovação registrada pela equipe ou pelo link | sim |
| só a ordem das linhas, a arte, o custo, a forma de pagamento ou o prazo mudaram | sim |
| orçamento que já tem OS | devolve a mesma OS, como antes |

A comparação é a da faixa "Mudou depois de aprovado" e do botão "Pedir nova aprovação ao cliente": o que a conversão recusa
sempre tem saída na tela. Um item apagado e digitado de novo conta como item novo, também como na faixa.

## Medido no banco vivo (22/12/2026, só SELECT)

12 orçamentos têm versão aprovada e não têm OS. Dois mudaram depois da aprovação e os dois já eram recusados pelo total.
Nenhum passa a ser recusado só por esta migração.

## Ensaio

`bash docs/ensaio-conversao-conteudo-aprovado/rodar.sh` (Postgres 16 local, uns 5 segundos; o `vitest` também o roda onde o
Postgres 16 existe). As funções de conversão, comparação e aprovação têm o md5 das vivas; estoque, agenda, desconto e
criação de cliente são versões mínimas, então o ensaio não prova esses pedaços (a migração não os toca).

## Como foi aplicada

1. Rodar o arquivo inteiro da migração, de uma vez, no banco. Ele é uma transação: se alguma função viva tiver mudado desde
   a revisão, para com uma mensagem e nada fica pela metade.
2. Conferir (o esperado é `true` e `true`):

   ```sql
   SELECT (SELECT tgenabled = 'O' FROM pg_trigger WHERE tgname = 'zzz_orcamento_os_so_do_conteudo_aprovado') AS gatilho_ligado,
          (SELECT prosrc LIKE '%_orcamento_exigir_conteudo_aprovado(v_orc)%' FROM pg_proc
            WHERE oid = 'public.converter_orcamento_em_os(uuid, jsonb)'::regprocedure) AS conversao_confere;
   ```

3. Publicar o front. O texto novo da faixa diz que item trocado não vira OS, e isso só é verdade com a migração aplicada:
   por isso o banco vem antes.

## Como desfazer

`docs/ensaio-conversao-conteudo-aprovado/desfazer.sql`: tira o gatilho e as duas funções e devolve o corpo de hoje da
conversão. Não mexe em dado.

## O que fica de fora

- Versão antiga que guardou só o total, sem itens, continua conferida só pelo total: não há itens para comparar.
- `parametros` do item (os detalhes internos da calculadora de troféu e de 3D) não fazem parte do retrato da versão. Mudança
  ali que não mexa em descrição, medida, quantidade ou preço não é vista, nem pela faixa nem pela conversão.
- Orçamento recusado depois de aprovado mantém a versão aprovada, e a conversão ainda não barra pelo status (já anotado em
  `ensaio-aprovacoes-por-versao-e-nova-aprovacao.md`).

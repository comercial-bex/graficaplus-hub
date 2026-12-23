# Simulação das ligações entre os módulos (23/12/2026)

Rodada no banco vivo dentro de uma função cujo bloco termina em `raise exception 'DESFAZER'`: nada fica gravado e a
numeração de OS e de orçamento é devolvida com `setval`. Antes de cada passo, `request.jwt.claims` recebe a pessoa
do perfil certo (vendedor, operador, financeiro, admin), fora do bloco com `EXCEPTION`.

| Caso | Antes da migração `20261223250000` | Depois |
| --- | --- | --- |
| OS paga, operador registra a retirada | ficava em "aguardando retirada" | conclui |
| OS sai devendo e o saldo é pago depois | ficava em "aguardando retirada" | conclui, com uma pesquisa só |
| Pagamento estornado | comissão seguia "a pagar" | "cancelada", e volta ao pagar de novo |
| OS cancelada com parcela aberta | parcela seguia em Contas a receber | sai da lista; reabrir devolve os valores |
| Entrada devolvida em OS cancelada | reabria a cobrança inteira | nada volta a ser cobrado |

Cuidados: `set local lock_timeout` antes de qualquer DDL em `ordens_servico` (uma cópia de segurança segura a tabela, e
o DDL que espera bloqueia a equipe) e nenhuma mudança de etapa de OS real, porque o cliente recebe aviso.

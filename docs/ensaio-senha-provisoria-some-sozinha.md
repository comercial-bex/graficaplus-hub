# Ensaios de 08/12/2026: senha provisória e acesso por permissão

Migrações `drizzle/migrations/0017_restringir_acesso_por_permissao.sql` e
`0018_senha_provisoria_some_sozinha.sql`, aplicadas pelo agente do Lovable.

## Senha provisória

A senha provisória do parceiro continuava legível depois de entregue. Foram achadas cópias de 3 parceiros
na fila, nas mensagens e nos logs, e mais 10 nos eventos brutos do WhatsApp. Depois de aplicada, uma
consulta separada contou zero em todos os quatro lugares. Nenhuma senha foi trocada e nada foi enviado.

## Acesso por permissão

86 regras restritivas em 23 tabelas, e `avisar_manualmente` e `cancelar_aviso` passaram a exigir permissão.
Ensaio com `RAISE EXCEPTION`, simulando as 7 pessoas ativas da equipe (linhas lidas / linha alterada):

| Perfil | Fila de avisos | Logs do WhatsApp | Respostas rápidas | Agenda de máquinas |
| --- | --- | --- | --- | --- |
| admin | 522 / 1 | 2527 / 1 | 8 / 1 | 59 / 1 |
| gestor e vendedor | 522 / 0 | 0 / 0 | 8 / 1 | 59 / 1 |
| vendedor | 522 / 0 | 0 / 0 | 8 / 1 | 59 / 0 |
| financeiro | 522 / 0 | 0 / 0 | 0 / 0 | 59 / 0 |
| designer | 99 / 0 | 0 / 0 | 0 / 0 | 59 / 0 |
| operador | 99 / 0 | 0 / 0 | 0 / 0 | 59 / 1 |

Ficaram de fora, de propósito: criar e alterar manutenção (a tela mostra os botões a quem não tem
`manutencao.manage`) e a alteração de pesquisa de pós-venda segue com quem abre o pós-venda.

Para desfazer uma regra: `DROP POLICY "<tabela>: <comando> por permissao" ON public.<tabela>;`

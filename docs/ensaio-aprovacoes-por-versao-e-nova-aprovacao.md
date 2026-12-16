# Aprovações por versão e "Pedir nova aprovação ao cliente" (16/12/2026)

Migrações: `supabase/migrations/20261216100000_aprovacoes_por_versao.sql` (A) e
`supabase/migrations/20261216110000_pedir_nova_aprovacao_do_orcamento.sql` (B).
Estado: **A e B APLICADAS no banco vivo em 16/12/2026, a pedido do dono. Front NÃO publicado.**
As duas foram aplicadas direto pela consulta da Lovable, cada uma numa transação só, com o texto deste repositório; não passou pelo Drizzle
(`drizzle/migrations` não a tem; a ferramenta avisa que, se uma migração futura da Lovable falhar por "objeto já existe",
é caso para o suporte da Lovable). Antes da aplicação, no banco vivo, só leituras.

### Conferido no banco vivo depois de aplicar A (16/12/2026, só leitura)

| | |
|---|---|
| md5 dos 5 corpos (imutável, registrar, gatilho, aprovar, histórico) | iguais aos do ensaio |
| aprovações no registro | 69: 48 equipe, 2 link, 19 sem registro de quem; 1 sem data; 20 com observação |
| versão aprovada vigente sem aprovação | 0 |
| marca emprestada que virou aprovação | 0 |
| #217 no registro | V2, R$ 404,38, equipe, Maiara Brito, 04/12/2026 17:10:17.63472 UTC |
| #217 em `orcamento_versoes` | V1 e V2 continuam gravadas como estavam (nada alterado) |
| #217 no histórico, lido como Maiara | V1 `enviada`, sem aprovação, marca desconsiderada; V2 `aprovada`, R$ 404,38, Maiara Brito |
| anon lê a tabela / authenticated grava / anon executa a interna | não / não / não |
| RLS e gatilhos de imutabilidade | ligada / 2 |

### Conferido no banco vivo depois de aplicar B (16/12/2026, só leitura)

| | |
|---|---|
| md5 de `_orcamento_criar_versao`, `orcamento_congelar_versao`, `tg_orcamento_transicao_de_status`, `pedir_nova_aprovacao_do_orcamento` | iguais aos do ensaio |
| `renovar_orcamento_vencido`, `orcamento_transicao_permitida`, `orcamento_diferenca_da_versao` | intactas (md5 de antes) |
| anon executa a função nova / authenticated executa a interna | não / não |
| tabela de transições aceita aprovado para enviado | não (a volta é só pela função) |
| #217 | continua aprovado, R$ 374,28, 2 versões, nenhum pedido de nova aprovação: nada foi reaberto |
| aprovados hoje com mudança desde a aprovação | 153 e 217 |

A função nova não foi chamada no banco vivo: ela grava (até a resposta "sem mudança" toca `updated_at`). O primeiro uso
de verdade é pelo botão, depois do Publish do front. Testes: `tests/aprovacoes-por-versao-migracao.test.ts`, `tests/pedir-nova-aprovacao.test.ts`,
`tests/historico-linha-do-tempo.test.ts`, `tests/aprovacao-na-lista.test.ts`.

## O que vem primeiro: a suspeita de "campo único" estava errada, e o defeito real continua acontecendo

A aprovação **já era gravada por versão** (`orcamento_versoes.aprovada_em` e `aprovado_por`). Não existe um campo único
exibido em cima de cada versão. O que faz a versão 1 do #217 mostrar a aprovação de 04/12 é outro defeito, em
`aprovar_orcamento`:

1. a função pegava a **última** versão (`ORDER BY numero_versao DESC LIMIT 1`) e a carimbava como aprovada, sem conferir
   se o conteúdo era o dela;
2. em seguida, o `UPDATE status = 'aprovado'` disparava o gatilho `zz_orcamento_congela_versao`, que comparava o conteúdo,
   via que tinha mudado desde o envio e criava a versão seguinte, também aprovada.

As duas versões ficam com o mesmo `aprovada_em` até o microssegundo (é o `now()` da mesma transação) e a mesma pessoa.
Lido no banco vivo em 16/12/2026: **9 orçamentos** com essa marca emprestada (134, 146, 167, 191, 217, 259, 261, 288 e
**303, carimbado hoje às 13:40 UTC, enquanto esta revisão acontecia**). Todo orçamento mexido depois do envio e aprovado
pela equipe repete o defeito até a migração A ser aplicada. Em todos os 9 há um evento `orcamento_aprovado` no mesmo instante.

O #217 no banco vivo (só leitura):

| versão | gravado | valor | enviada em | aprovada em (UTC) | quem |
|---|---|---|---|---|---|
| 1 | aprovada | 404,38 | 12/11/2026 12:50 | 04/12/2026 17:10:17.63472 | Maiara Brito |
| 2 | aprovada | 404,38 | — | 04/12/2026 17:10:17.63472 | Maiara Brito |

Orçamento: `aprovado`, R$ 374,28, 5 envios em `documentos_enviados`, `versao_aprovada_id` = versão 2, sem OS.
V1 para V2 só mudou a validade; V2 para hoje: 1 item novo, 1 tirado, forma de pagamento (modelo e parcelas).

Outras coisas lidas que mudaram o desenho:

- A trava `tg_orcamento_transicao_de_status` não deixa `aprovado` voltar a `enviado`. Acrescentar o par à tabela
  `orcamento_transicao_permitida` abriria a volta para qualquer UPDATE com RLS, para a cópia de status do 3D e para a API.
  Por isso a volta é **só pela função nova**, com marca da transação (o mesmo padrão de `app.avancar_os_status` e
  `bex.conta_pagar_contexto`, já usado em 15 funções do banco vivo).
- `converter_orcamento_em_os` aceita converter quando `versao_aprovada_id` está preenchido, **qualquer que seja o status**.
  Se a nova aprovação deixasse o ponteiro, um orçamento esperando resposta, com o mesmo valor, viraria OS. A função nova
  esvazia `versao_aprovada_id`; a aprovação antiga continua no registro e na versão.
- A versão congelada compara só itens e total (hash). Mudança só de forma de pagamento não cria versão no envio: se a
  função nova chamasse o congelamento depois de trocar o status, reaproveitaria a versão aprovada e carimbaria nela uma
  data de envio. Por isso a versão nova nasce **antes** da troca de status.
- O aviso "recebemos a aprovação" ao cliente (`tg_orcamento_notificar_cliente`) só dispara em `aprovado` e só quando o
  nome do link é gravado novo. Voltar para `enviado` não avisa ninguém.

## O que a migração A faz

- Tabela `orcamento_aprovacoes`: uma linha por aprovação (UNIQUE por versão), com versão, valor aprovado, data, canal
  (`equipe`, `link_do_cliente`, `nao_registrado`), quem registrou (id e nome do dia), nome digitado pelo cliente e
  observação. RLS: lê quem vê preço, como `orcamento_versoes`. Ninguém grava pela API. Gatilho barra UPDATE, DELETE e
  TRUNCATE (só aceita o `ON DELETE SET NULL` de quem registrou). Chave para versão e orçamento com `ON DELETE RESTRICT`.
- `tg_orcamento_congela_versao` registra a aprovação de **qualquer porta** que leve a `aprovado` (equipe, link, 3D, UPDATE).
- `aprovar_orcamento`: mesmas guardas e assinatura; escolhe a versão pela mesma conta do envio (`orcamento_congelar_versao`),
  insere a aprovação com a observação e nunca toca aprovação anterior. Recusa `p_versao_id` que não seja a do conteúdo de hoje.
- `orcamento_historico_de_versoes`: a aprovação de cada versão vem do registro; versão com marca emprestada sai como
  `enviada`, com `marca_de_aprovacao_sem_aprovacao = true`. Novas chaves: `aprovacao`, `criada_por`,
  `pedido_de_nova_aprovacao`, `status_gravado`. As chaves antigas continuam (o front de hoje já mostra certo).
- Carga retroativa. Regra: toda versão com `aprovada_em` ou status `aprovada` vira uma aprovação, **menos** a que tem o
  mesmo instante de uma versão seguinte. Data, autor e valor são os da versão; a observação vem do evento
  `orcamento_aprovado` do mesmo instante; o nome do cliente só quando a data do orçamento bate com a da versão (menos de 5 s).
  Nenhuma linha de `orcamento_versoes`, `orcamentos` ou `eventos_negocio` muda: a migração tira md5 das três tabelas antes
  e depois e aborta se mudar.

### A carga, rodada como SELECT no banco vivo (16/12/2026, 14h UTC)

| | |
|---|---|
| aprovações criadas | 69 |
| da equipe / pelo link / sem registro de quem | 48 / 2 / 19 |
| com observação | 20 |
| sem data (retroativa de 22/10, convertido nº 1) | 1 |
| orçamentos com duas aprovações legítimas, em dias diferentes | 142, 159, 208, 254 |
| versão aprovada vigente sem aprovação no registro | 0 |
| marcas emprestadas que ficam de fora | 134/V1, 146/V1, 167/V1, 191/V1, 217/V1, 259/V1, 261/V2, 288/V1, 303/V1 |
| #217 | só V2, R$ 404,38, equipe, 04/12/2026 17:10:17.63472 UTC |
| aprovados hoje com mudança desde a aprovação (onde o botão aparece) | 217 |

O 106 tem nome de cliente no orçamento (14:08) que não bate com o instante da versão (13:27): a carga não junta os dois.
O nome continua em `orcamentos.aprovado_por_nome`.

## O que a migração B faz

`pedir_nova_aprovacao_do_orcamento(p_orcamento_id uuid, p_observacao text default null)`, numa transação:

1. sessão; `orcamentos.send` ou `orcamentos.create` (senão 42501 `sem_permissao`); só `aprovado`; com OS ou convertido, `tem_os`;
2. compara o conteúdo de hoje com a versão **aprovada** pela mesma conta de `orcamento_diferenca_da_versao`
   (`orcamento_retrato_diferencas` + valor; termos também contam, como na faixa). Sem diferença: `{ok, sem_mudanca: true}`, nada muda;
3. cria a versão nova com o retrato de hoje por `_orcamento_criar_versao` (o INSERT que estava dentro de
   `orcamento_congelar_versao`, tirado de lá sem mudar o que grava; o congelamento passa a chamá-la);
4. troca `aprovado` por `enviado`, `enviado_em = agora` (validade de hoje, link aberto: mesmo efeito da renovação) e
   `versao_aprovada_id = NULL`; a versão nova fica sem data de envio até a equipe enviar;
5. evento `nova_aprovacao_solicitada`: quem, quando, versão de origem e nova, valor aprovado antes e novo, o que mudou, observação;
6. devolve a versão nova e os dois valores (valores só para quem vê preço). Não manda mensagem.

`renovar_orcamento_vencido` e `orcamento_transicao_permitida` não mudam.

## Ensaio local

`bash docs/ensaio-aprovacoes-por-versao/rodar.sh` sobe um Postgres 16 descartável, carrega `base.sql` (o mínimo do banco
vivo; 12 das 13 funções conferem md5 igual ao vivo, `responder_orcamento_publico` difere só por duas linhas em branco) e
roda `ensaio.sql`, que reproduz o #217 com o texto **vivo** de `aprovar_orcamento`, aplica A e B e para no primeiro
cenário que não bater. Resultado (16/12/2026):

```
antes: as duas versões do 217 "aprovadas" no mesmo instante por Maiara Brito; o histórico mostra aprovação nas duas
antes: UPDATE aprovado -> enviado barrado (OR001); aprovar_orcamento de novo devolve ja_aprovado
OK carga: 217 só V2, 159 com duas, 1 sem data, 283 com nome do link, 106 sem nome, 36 preservada, versões e eventos intactos
OK: V1 do 217 aparece como enviada, sem aprovação; V2 aprovada com valor e autor
OK: UPDATE barrado (Aprovação registrada não se altera nem se apaga: é o histórico do que o cliente aprovou.)
OK: DELETE barrado
OK: apagar orçamento com aprovação barrado pela chave
OK operador: Permissão necessária: orcamentos.send ou orcamentos.create
OK financeiro: Permissão necessária: orcamentos.send ou orcamentos.create
OK sem sessão: Usuário não autenticado
OK anon: permission denied for function pedir_nova_aprovacao_do_orcamento
OK UPDATE direto: Este orçamento não pode mudar de aprovado para enviado.
OK marca de outro orçamento: barrado
OK T2: sem mudança devolve sem_mudanca, continua aprovado, 1 versão, nenhum evento
OK convertido: Este orçamento já virou ordem de serviço e não volta para aprovação.
OK aprovado com OS: Este orçamento já virou ordem de serviço e não volta para aprovação.
OK T1: enviado, V3 criada sem data de envio, V1 e V2 e a aprovação anterior intactas, evento gravado, nenhuma mensagem na fila
OK segundo clique: Só um orçamento aprovado pode pedir nova aprovação. Este está como enviado ao cliente.
OK T5: 3 versões, V3 com data de envio, faixa apagada
OK T6: V2 R$ 404,38 (equipe, Maiara) e V3 R$ 374,28 (link, Cliente Fulano); a primeira intacta; V3 vigente
OK T7: só termo mudou, V2 nasceu com os termos novos, V1 aprovada intacta, faixa apagada
OK versão informada divergente: A versão informada não é a do conteúdo de hoje. Atualize a tela e confira.
OK T8: a aprovação foi para a V3 (conteúdo de hoje); a V2 enviada ficou como estava
OK renovar: Só um orçamento expirado ou enviado e vencido pode ser renovado. Este está como aprovado.
OK T9: UPDATE direto registrou aprovação da equipe (Gestora Ana)
OK T10: três aprovações (V2 equipe, V3 link, V4 link); a segunda aprovação pelo link com o mesmo nome não enfileira aviso novo
== ENSAIO COMPLETO
```

Os cenários do pedido: aprovado e alterado (T1), sem alteração (T2), convertido e com OS (T3), sem permissão (T4: operador,
financeiro, sem sessão, anon), envio normal não duplica versão (T5), duas aprovações no histórico (T6 e T10), migração
dos antigos e V1 do 217 (carga). Extra: só termos mudaram (T7), o defeito do 217 não se repete (T8), outra porta de
aprovação (T9), renovação intacta.

md5 dos corpos que o Postgres gravou no ensaio (o teste confere que o arquivo é este texto):

| função | md5 |
|---|---|
| tg_orcamento_aprovacoes_imutavel | faccb13133affd4eb3a027d35d446d48 |
| _orcamento_registrar_aprovacao | 7cdd9a9a8d2c714d21809b1af0dc19bc |
| tg_orcamento_congela_versao | 46e16a748c78c3e091193db6594394c0 |
| aprovar_orcamento | bb150200e9657a27a242ad664542cf2c |
| orcamento_historico_de_versoes | ffcdec179dca1e71232cd8b20564788e |
| _orcamento_criar_versao | 39add3f25e55aed0af43edeab6ce70c7 |
| orcamento_congelar_versao | 558f6f79138a45ee3f5492f88c6f1029 |
| tg_orcamento_transicao_de_status | 41c90e1fface813ee34b68cdd8a0ad8c |
| pedir_nova_aprovacao_do_orcamento | 27ccb71d8ebbbfecd7d88dac32ad7805 |

O ensaio local não tem o resto do banco vivo: gatilhos de lead, crédito de parceiro, custos e 3D não estão nele. A
função nova toca `updated_at` antes de comparar (o mesmo toque de `converter_orcamento_em_os`) para o gatilho de totais
refazer o total, e confere no fim que a versão nova é a última; se algum gatilho criar outra, nada é gravado.

## Como reproduzir o #217, antes e depois

Antes (hoje, só leitura no banco vivo):

```sql
SELECT v.numero_versao, v.status, v.valor_total, v.aprovada_em, (SELECT nome FROM usuarios WHERE id = v.aprovado_por)
  FROM orcamento_versoes v JOIN orcamentos o ON o.id = v.orcamento_id WHERE o.numero = 217 ORDER BY 1;
-- duas linhas "aprovada" com o mesmo aprovada_em
```

Na tela: orçamento 217, faixa "Mudou depois de aprovado" sem botão; histórico com Versão 1 e Versão 2 aprovadas em 04/12
por Maiara Brito; /aprovacoes com APROVADO, R$ 374,28, 04/12.

Depois da migração A (sem clicar nada): o mesmo SELECT dá as mesmas duas linhas (nada foi alterado), e

```sql
SELECT numero_versao, valor_aprovado, aprovada_em, canal, registrada_por_nome, origem
  FROM orcamento_aprovacoes WHERE orcamento_id = (SELECT id FROM orcamentos WHERE numero = 217);
-- uma linha: versão 2, 404,38, 04/12 17:10:17.63472, equipe, Maiara Brito, carga_retroativa
```

Na tela: histórico com Versão 1 "Enviada ao cliente" e a nota da marca desconsiderada; Versão 2 "Versão aprovada", com
"Aprovação registrada por Maiara Brito em 04/12" e "Valor aprovado: R$ 404,38"; /aprovacoes com R$ 404,38 "aprovado na
versão 2", "hoje R$ 374,28" e o selo "Mudou depois de aprovado".

Depois da migração B e do clique em "Pedir nova aprovação ao cliente": situação Enviado ao cliente, Versão 3 "Aguardando
resposta do cliente" com "Nova aprovação pedida por <quem> em <quando>, a partir da versão 2"; a Versão 2 continua com a
sua aprovação; o link do cliente aceita resposta; nenhuma mensagem saiu. Enviar pelos botões de sempre grava a data de
envio da Versão 3 sem criar outra. Quando o cliente aprovar, o registro passa a ter duas linhas (V2 R$ 404,38 e V3 R$ 374,28).

## Limites que ficam, e o que é decisão do dono

- **Segunda aprovação pelo link, mesmo nome:** o cliente não recebe de novo o "recebemos a aprovação". A guarda de
  18/11 só avisa quando o nome muda, e a chave de idempotência `orcamento:<id>:aprovado` é por orçamento. Mensagem a menos,
  nunca a mais. Mandar o aviso também na reaprovação é decisão do dono.
- **`orcamentos.aprovado_em` continua sendo a primeira aprovação** quando a equipe reaprova (COALESCE, como sempre). A data
  de cada aprovação está no registro; painéis que leem `aprovado_em` não mudam.
- **Mudança só de termos depois de reenviar:** a versão compara só itens e total. Se, depois de pedir nova aprovação,
  alguém mudar só a forma de pagamento e reenviar, o envio não cria versão (como hoje). A faixa avisa. Corrigir isso é
  mudar o congelamento do envio para comparar os termos: muda o fluxo de envio e fica para outra decisão.
- **A mensagem de erro de `converter_orcamento_em_os`** ainda diz "marque como enviado e aprovado de novo". Não foi trocada
  aqui (corpo grande, fora do escopo); a faixa na mesma tela já oferece o botão.
- **Conversão com `versao_aprovada_id` preenchido e status diferente de aprovado:** 4 orçamentos recusados (36, 38, 65,
  101) estão assim no banco vivo e a função de conversão não barra pelo status. Fica anotado; a função nova não cria esse caso.
- **`vw_aprovacoes_orcamento` roda sem `security_invoker`** (filtra por `is_staff`). Não foi tocada.

## Ordem de aplicação

1. Migração A: APLICADA em 16/12/2026 (corrige o histórico e para o defeito; o front de hoje já mostra certo).
2. Migração B: APLICADA em 16/12/2026.
3. Falta: Publish do front (o botão só existe na tela nova).
4. (Histórico da ordem) Com o front novo e o banco sem B, o botão aparece e responde "Este recurso ainda não está
   disponível. Avise o gestor." (nunca cai em UPDATE direto).

## Como desfazer

Está no cabeçalho de cada migração. Não desfaça a A depois de haver aprovação nova sem copiar `orcamento_aprovacoes`:
é histórico.

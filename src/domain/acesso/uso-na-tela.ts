import { routePermissions } from "@/lib/permissions";

/**
 * Chaves que a TELA confere com `hasPermission("…")` (botões, abas, avisos),
 * fora das guardas de rota. Junto com o que o banco cita (policies, funções e
 * views, medido ao vivo por `permissoes_uso_no_banco`), é o que separa uma
 * chave que faz algo de uma que "ainda não faz nada".
 *
 * Não dá para ler o código-fonte de dentro do navegador, então a lista é
 * escrita aqui — e tests/permissoes-por-pessoa.test.ts varre `src` e reprova
 * se ela ficar para trás (chave nova conferida na tela e esquecida aqui) ou
 * sobrar (chave que nenhuma tela confere mais). Medida em 06/10/2026.
 */
export const CHAVES_CONFERIDAS_NA_TELA: readonly string[] = [
  "agenda.operate",
  "agenda.schedule",
  "arquivos.finalize",
  "arquivos.request_approval",
  "arquivos.upload",
  "automacoes.manage",
  "catalogo.read",
  "catalogo.manage",
  "clientes.update",
  "compras.cancel",
  "compras.create",
  "compras.read",
  "compras.receive",
  "configuracoes.manage",
  "custos.create",
  "custos.fixos.update",
  "custos.read",
  "custos.update",
  "desconto.approve",
  "entregas.manage",
  "estoque.adjust",
  "estoque.cost.read",
  "estoque.entry",
  "estoque.exit",
  "estoque.inventory",
  "estoque.reserve",
  "estoque.reverse",
  "financeiro.read",
  "impressao3d.cost.read",
  "impressao3d.production.update",
  "impressao3d.quote.approve",
  "impressao3d.quote.update",
  "kanban.move",
  "leads.convert",
  "leads.create",
  "leads.read",
  "leads.update",
  "manutencao.manage",
  "maquinas.manage",
  "orcamentos.approve",
  "orcamentos.convert",
  "orcamentos.create",
  "orcamentos.read",
  "orcamentos.send",
  "orcamentos.update",
  "os.assign",
  "os.close",
  "os.create",
  "os.status.override",
  "os.update",
  "pagamentos.confirm",
  "pagamentos.create",
  "pagamentos.reverse",
  "pagamentos.update",
  "parceiros.manage",
  "parceiros.read",
  "portal.read",
  "precos.read",
  "producao.finish",
  "producao.start",
  "qualidade.manage",
  "reembolsos.approve",
  "reembolsos.pay",
  "reembolsos.request",
  "tarefas.complete",
  "tarefas.create",
  "tarefas.reopen",
  "templates.manage",
  "whatsapp.manage",
  "whatsapp.read",
  "whatsapp.reply",
];

/** Guardas de rota (lidas do mapa de rotas, sempre atual) + conferências da tela. */
export function chavesUsadasNaTela(): Set<string> {
  const usadas = new Set<string>(CHAVES_CONFERIDAS_NA_TELA);
  for (const rota of routePermissions) for (const chave of rota.permissions) usadas.add(chave);
  return usadas;
}

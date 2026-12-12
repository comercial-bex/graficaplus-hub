import type { AppRole } from "@/lib/auth-context";

export const permissions = [
  "agenda.operate", "agenda.read", "agenda.reschedule", "agenda.schedule",
  "arquivos.approve", "arquivos.delete", "arquivos.finalize", "arquivos.read", "arquivos.register_approval", "arquivos.request_approval", "arquivos.upload", "arquivos.version",
  "automacoes.manage", "automacoes.read",
  "catalogo.manage", "catalogo.read",
  "clientes.create", "clientes.delete", "clientes.read", "clientes.sensitive.read", "clientes.update",
  "compras.cancel", "compras.create", "compras.read", "compras.receive",
  "configuracoes.manage",
  "custos.create", "custos.fixos.update", "custos.read", "custos.update",
  "desconto.approve", "desconto.request",
  "entregas.manage", "entregas.read",
  "estoque.adjust", "estoque.cost.read", "estoque.entry", "estoque.exit", "estoque.inventory", "estoque.read", "estoque.reserve", "estoque.reverse",
  "financeiro.read", "financeiro.sensitive.read",
  "impressao3d.close", "impressao3d.cost.manage", "impressao3d.cost.read", "impressao3d.production.update", "impressao3d.quote.approve", "impressao3d.quote.create", "impressao3d.quote.update", "impressao3d.read", "impressao3d.reports.read", "impressao3d.settings.manage",
  "instalacao.update",
  "instalacoes.manage", "instalacoes.read",
  "kanban.move", "kanban.read",
  "leads.assign", "leads.convert", "leads.create", "leads.delete", "leads.read", "leads.update",
  "logs.read",
  "manutencao.manage", "manutencao.read",
  "maquinas.manage", "maquinas.read",
  "margem.read",
  "orcamentos.approve", "orcamentos.cancel", "orcamentos.convert", "orcamentos.create", "orcamentos.read", "orcamentos.send", "orcamentos.update",
  "os.assign", "os.close", "os.create", "os.read", "os.status.advance", "os.status.override", "os.update",
  "pagamentos.confirm", "pagamentos.create", "pagamentos.reverse", "pagamentos.update",
  "parceiro.painel", "parceiros.manage", "parceiros.read",
  "permissoes.manage",
  "portal.read",
  "precos.read",
  "producao.finish", "producao.pause", "producao.read", "producao.start",
  "qualidade.manage", "qualidade.read",
  "reembolsos.approve", "reembolsos.pay", "reembolsos.request",
  "resultado.read",
  "retrabalho.manage", "retrabalho.read",
  "tarefas.assign", "tarefas.complete", "tarefas.create", "tarefas.read", "tarefas.reopen", "tarefas.update",
  "templates.manage",
  "usuarios.manage", "usuarios.read",
  "whatsapp.assign", "whatsapp.manage", "whatsapp.read", "whatsapp.reply", "whatsapp.transfer",
] as const;

export type Permission = (typeof permissions)[number];

const allPermissions = [...permissions];

/**
 * Fallback de permissões por perfil.
 *
 * NÃO é a fonte de verdade: `auth-context` lê `role_permission_matrix` do banco,
 * e a tela de Matriz de Permissões deixa o admin ligar e desligar permissão em
 * tempo de execução. Esta lista só entra quando a matriz não carrega — rede
 * ruim, sessão nova, primeiro render.
 *
 * Por isso ela é um RETRATO, não um espelho: vai divergir do banco assim que
 * alguém mudar uma permissão pela tela, e isso é esperado. O que não pode
 * acontecer é o retrato ficar anos atrasado, como estava: o fallback concedia
 * 29 permissões ao gestor enquanto o banco concedia 39, e as telas que exibiam
 * essa contagem mentiam no momento de dar acesso a alguém.
 *
 * Sincronizado com o banco em 05/10/2026 (perfil_permissoes): o gestor tem 69
 * chaves, entre elas financeiro.read e financeiro.sensitive.read, e NENHUMA
 * pagamentos.* — decisão de 03/10: ele vê o financeiro, não lança nem dá baixa.
 * Catálogo de fornecedores (catalogo.read / catalogo.manage) acrescentado em
 * 05/10/2026, igual à migração 20261005200000: gestor 71 chaves.
 * Reembolso (15/10/2026, migração 20261015140000): toda a equipe pede
 * (reembolsos.request); o financeiro aprova o verde e a despesa da empresa
 * (reembolsos.pay); a gerência decide qualquer cor (reembolsos.approve).
 * Custos fixos (16/11/2026, migração 20261116120000): admin, gestor e financeiro têm custos.fixos.update,
 * que é o que a função confirmar_custo_fixo exige. Nenhum deles ganha custos.update por isso.
 */
export const rolePermissions = {
  admin: allPermissions,
  gestor: ["arquivos.approve", "arquivos.finalize", "arquivos.read", "arquivos.register_approval", "arquivos.request_approval", "arquivos.upload", "arquivos.version", "catalogo.manage", "catalogo.read", "clientes.create", "clientes.read", "clientes.sensitive.read", "clientes.update", "compras.cancel", "compras.create", "compras.read", "compras.receive", "custos.fixos.update", "custos.read", "entregas.manage", "entregas.read", "estoque.adjust", "estoque.cost.read", "estoque.entry", "estoque.exit", "estoque.inventory", "estoque.read", "estoque.reserve", "estoque.reverse", "financeiro.read", "financeiro.sensitive.read", "impressao3d.cost.read", "impressao3d.read", "impressao3d.reports.read", "instalacao.update", "kanban.move", "leads.assign", "leads.convert", "leads.create", "leads.read", "leads.update", "logs.read", "maquinas.read", "orcamentos.approve", "orcamentos.convert", "orcamentos.create", "orcamentos.read", "orcamentos.send", "orcamentos.update", "os.assign", "os.close", "os.create", "os.read", "os.status.advance", "os.update", "parceiros.manage", "parceiros.read", "precos.read", "producao.read", "qualidade.manage", "qualidade.read", "resultado.read", "tarefas.assign", "tarefas.complete", "tarefas.create", "tarefas.read", "tarefas.reopen", "tarefas.update", "whatsapp.assign", "whatsapp.read", "whatsapp.reply", "whatsapp.transfer", "reembolsos.approve", "reembolsos.request"],
  financeiro: ["catalogo.read", "clientes.read", "compras.read", "custos.fixos.update", "custos.read", "financeiro.read", "financeiro.sensitive.read", "impressao3d.cost.read", "impressao3d.read", "impressao3d.reports.read", "orcamentos.read", "os.read", "pagamentos.confirm", "pagamentos.create", "pagamentos.reverse", "pagamentos.update", "resultado.read", "precos.read", "reembolsos.pay", "reembolsos.request"],
  vendedor: ["catalogo.read", "clientes.create", "clientes.read", "clientes.update", "impressao3d.quote.create", "impressao3d.quote.update", "impressao3d.read", "leads.assign", "leads.convert", "leads.create", "leads.read", "leads.update", "orcamentos.approve", "orcamentos.convert", "orcamentos.create", "orcamentos.read", "orcamentos.send", "orcamentos.update", "os.read", "parceiros.read", "whatsapp.read", "whatsapp.reply", "precos.read", "reembolsos.request"],
  designer: ["arquivos.finalize", "arquivos.read", "arquivos.request_approval", "arquivos.upload", "arquivos.version", "clientes.read", "os.read", "os.status.advance", "os.update", "tarefas.complete", "tarefas.read", "tarefas.update", "reembolsos.request"],
  operador: ["agenda.operate", "agenda.read", "arquivos.read", "impressao3d.production.update", "impressao3d.read", "maquinas.read", "os.read", "os.status.advance", "os.update", "producao.finish", "producao.pause", "producao.read", "producao.start", "qualidade.manage", "qualidade.read", "tarefas.complete", "tarefas.read", "tarefas.update", "reembolsos.request"],
  estoque: ["compras.create", "compras.read", "compras.receive", "custos.read", "estoque.adjust", "estoque.cost.read", "estoque.entry", "estoque.exit", "estoque.inventory", "estoque.read", "estoque.reserve", "estoque.reverse", "os.read", "tarefas.complete", "tarefas.read", "tarefas.update", "reembolsos.request"],
  instalador: ["arquivos.read", "clientes.read", "entregas.manage", "entregas.read", "instalacoes.manage", "instalacoes.read", "os.read", "os.status.advance", "tarefas.complete", "tarefas.read", "tarefas.update", "reembolsos.request"],
  cliente: ["portal.read"],
  // O painel do parceiro fica FORA do layout da equipe (/parceiro). Esta chave não
  // abre nenhuma rota de /_authenticated — o teste de papéis garante isso.
  parceiro: ["parceiro.painel"],
} satisfies Record<AppRole, readonly Permission[]>;

export const permissionLabels = Object.fromEntries(
  permissions.map((permission) => [permission, permission.replaceAll(".", " › ")]),
) as Record<Permission, string>;

// Uma rota abre com QUALQUER uma das permissões listadas. A lista de cada rota
// espelha o que o RLS exige das tabelas que a tela lê — antes daqui até o banco
// havia três listas divergentes (esta, o campo `permission` de cada item do menu
// e as policies), e o efeito prático era tela que abre e vem vazia, ou botão que
// aparece e o backend recusa. O menu agora deriva desta mesma tabela.
export const routePermissions: { path: string; permissions: readonly Permission[] }[] = [
  { path: "/dashboard", permissions: ["os.read"] },
  { path: "/clientes", permissions: ["clientes.read"] },
  { path: "/funil", permissions: ["leads.read"] },
  { path: "/leads", permissions: ["leads.read"] },
  { path: "/whatsapp-monitor", permissions: ["whatsapp.read", "whatsapp.manage"] },
  { path: "/whatsapp", permissions: ["whatsapp.read"] },
  // Caixa v3: conversas esperando resposta. Lê whatsapp_conversas (whatsapp.read).
  { path: "/whatsapp-fila-humana", permissions: ["whatsapp.read"] },
  // O atendente em ensaio: repete conversas (whatsapp.read) e monta orçamento de teste (orcamentos.create).
  { path: "/atendente-ensaio", permissions: ["whatsapp.read"] },
  // Números do atendimento (08/10/2026). Lê as tabelas whatsapp_* (whatsapp.read);
  // leads e orçamentos só aparecem para quem tem leads.read / orcamentos.read.
  { path: "/whatsapp-visao-geral", permissions: ["whatsapp.read"] },
  { path: "/respostas-rapidas", permissions: ["templates.manage", "whatsapp.read", "whatsapp.manage"] },
  { path: "/automacoes", permissions: ["automacoes.read"] },
  { path: "/orcamentos", permissions: ["orcamentos.read", "orcamentos.create"] },
  // Catálogos de fornecedores: as tabelas e `catalogo_resumo` pedem catalogo.read.
  // O preço, o custo e as abas de gestão seguem os níveis de dinheiro dentro da tela
  // — e o banco confere de novo em cada função. A vitrine do cliente é
  // /catalogo/$token, fora deste layout e sem login.
  { path: "/catalogos", permissions: ["catalogo.read"] },
  { path: "/parceiros", permissions: ["parceiros.read"] },
  { path: "/impressao-3d", permissions: ["impressao3d.read"] },
  { path: "/produtividade-3d", permissions: ["impressao3d.reports.read", "impressao3d.read"] },
  { path: "/breakdown-3d", permissions: ["impressao3d.cost.read", "impressao3d.reports.read"] },
  { path: "/producao-3d", permissions: ["impressao3d.production.update", "impressao3d.read"] },
  { path: "/orcamento-3d-novo", permissions: ["impressao3d.quote.create"] },
  { path: "/orcamento-trofeu-novo", permissions: ["orcamentos.create"] },
  { path: "/orcamento-3d", permissions: ["impressao3d.read"] },
  { path: "/filamentos-3d", permissions: ["impressao3d.settings.manage"] },
  { path: "/impressoras-3d", permissions: ["impressao3d.settings.manage"] },
  { path: "/configuracoes-3d", permissions: ["impressao3d.settings.manage"] },
  { path: "/os", permissions: ["os.read"] },
  { path: "/kanban", permissions: ["os.status.advance", "kanban.move"] },
  { path: "/financeiro", permissions: ["financeiro.read"] },
  { path: "/materiais", permissions: ["custos.read", "estoque.read"] },
  { path: "/movimentacoes", permissions: ["estoque.read", "estoque.cost.read"] },
  { path: "/compras", permissions: ["compras.read"] },
  { path: "/entregas", permissions: ["entregas.read", "instalacoes.read", "instalacao.update", "os.read"] },
  { path: "/arquivos", permissions: ["arquivos.read", "arquivos.approve"] },
  { path: "/maquinas-agenda", permissions: ["agenda.read", "os.read"] },
  { path: "/maquinas", permissions: ["maquinas.read", "os.read"] },
  // Capacidade lê `maquinas` (horas produtivas, custo/hora) e as reservas da OS.
  // O custo por hora já vem nulo da RPC para quem não é financeiro, então a
  // permissão de leitura de máquina basta para abrir a tela.
  { path: "/capacidade", permissions: ["maquinas.read", "os.read"] },
  // Onde o trabalho para é o histórico de status da OS: quem lê OS lê isso.
  { path: "/onde-para", permissions: ["os.read"] },
  // Conflitos de agenda lê `maquinas_agenda` e `maquinas` — as mesmas duas
  // tabelas de /maquinas-agenda, por isso carrega agenda.read junto.
  { path: "/conflitos-agenda", permissions: ["agenda.read", "maquinas.read", "os.read"] },
  // TVs de parede: aprovar o pareamento, ver o último acesso e revogar. As
  // funções `tv_*` exigem o PAPEL admin ou gestor (has_role), não uma
  // permissão — e na matriz `logs.read` é exatamente desses dois. Se alguém
  // der `logs.read` a outro papel, a tela abre e diz que só admin ou gestor
  // aprova TV: o banco recusaria de qualquer jeito.
  { path: "/telas", permissions: ["logs.read"] },
  // Importar a fila do Flexi grava jobs impressos: quem encerra produção ou dá saída de estoque
  // (a função SQL importar_flexi_jobs confere as mesmas duas).
  { path: "/importar-flexi", permissions: ["producao.finish", "estoque.exit"] },
  { path: "/perdas", permissions: ["os.read"] },
  { path: "/planilha-custos", permissions: ["custos.read"] },
  { path: "/precificacao", permissions: ["financeiro.read"] },
  // Custo ao lado do preço de venda, de parceiro e do concorrente: só quem vê financeiro.
  { path: "/tabela-de-precos", permissions: ["financeiro.read"] },
  // Margem e custo são privados: a mesma regra de pode_ver_custo no banco (custos.read, financeiro.read ou impressao3d.cost.read).
  // Mesma regra de /precos-pendentes: custo e margem só para quem vê custo; pedir mudança de preço só admin e gerente (conferido no servidor e no banco).
  { path: "/precos", permissions: ["custos.read", "financeiro.read", "impressao3d.cost.read"] },
  { path: "/precos-pendentes", permissions: ["custos.read", "financeiro.read", "impressao3d.cost.read"] },
  { path: "/custos-producao", permissions: ["custos.read"] },
  // Contas a receber chama `contas_a_receber()`, que exige can_see_financials —
  // e no front canSeeFinancials É hasPermission("financeiro.read"). Pedir a
  // mesma permissão aqui faz o guarda e a RPC concordarem: quem entra, carrega.
  // Dar baixa pede `pagamentos.confirm`, que é do financeiro e do admin; o
  // gestor entra, acompanha a cobrança e não vê o botão de baixa.
  { path: "/a-receber", permissions: ["financeiro.read"] },
  { path: "/contas-bancarias", permissions: ["financeiro.read"] },
  { path: "/fluxo-caixa", permissions: ["financeiro.read"] },
  { path: "/compromissos", permissions: ["financeiro.read"] },
  // Conferência do caixa (Fase 2A): só leitura, a mesma porta do Caixa.
  { path: "/conferencia-do-caixa", permissions: ["financeiro.read"] },
  // Contas de consumo: ver é quem vê o Caixa; cadastrar unidade (admin e gestor) e lançar fatura
  // (financeiro) o banco confere de novo.
  { path: "/contas-de-consumo", permissions: ["financeiro.read"] },
  // Reembolsos (15/10/2026): a mesa de quem DECIDE fica em Financeiro › Pagar e
  // caixa; o pedido de cada pessoa é /meus-reembolsos, no rodapé do menu, para
  // o operador não ganhar uma área Financeiro inteira por causa de um item. A
  // leitura da tabela segue a mesma regra no banco: quem pediu, ou quem decide.
  { path: "/reembolsos", permissions: ["reembolsos.pay", "reembolsos.approve"] },
  // Preço de compra é custo: a mesma porta das tabelas compras_fornecedor (26/10/2026).
  { path: "/fornecedores", permissions: ["financeiro.read", "compras.read"] },
  { path: "/meus-reembolsos", permissions: ["reembolsos.request"] },
  // Avisos ao cliente é fila de quem fala com o cliente: quem lê orçamento ou
  // responde no WhatsApp. Abria com os.read e chegava ao operador, que não
  // avisa ninguém — decisão do dono em 06/10/2026, com o menu por áreas.
  { path: "/avisos", permissions: ["orcamentos.read", "whatsapp.reply"] },
  { path: "/manutencao", permissions: ["manutencao.read", "os.read"] },
  { path: "/design", permissions: ["arquivos.read", "arquivos.approve"] },
  { path: "/produtos", permissions: ["custos.read"] },
  { path: "/processos", permissions: ["custos.read"] },
  // A cobrança da pasta do produto chega a cada área: produção, atendimento, financeiro e gerência.
  { path: "/preencher-pastas", permissions: ["os.read", "orcamentos.read", "financeiro.read", "custos.read"] },
  // Compras diretas dos parceiros: aba de Parceiros, então a mesma permissão dela (parceiros.read).
  // Com orcamentos.read o financeiro passava a ver "Parceiros" no menu sem poder abrir a tela.
  { path: "/vendas-diretas", permissions: ["parceiros.read"] },
  // Créditos dos parceiros: aba de Parceiros, então a mesma permissão dela (parceiros.read).
  { path: "/parceiros-creditos", permissions: ["parceiros.read"] },
  { path: "/aprovacoes", permissions: ["orcamentos.read", "arquivos.approve"] },
  // Metragem por cliente é número de venda (Vendas › Números de venda): pede
  // leitura de orçamento. Com os.read ela chegava ao operador (06/10/2026).
  { path: "/metragem", permissions: ["orcamentos.read"] },
  // "/metragem" ANTES de "/meta": o casamento é exato ou por "/meta/", então
  // hoje não há conflito — mas a ordem deixa a regra escrita caso o find()
  // volte a ser um startsWith solto, como já foi.
  // O vendedor entra com precos.read e vê só o ranking de produto; o bloco do
  // ponto de equilíbrio se esconde sozinho sem canSeeFinancials.
  { path: "/meta", permissions: ["precos.read", "financeiro.read"] },
  { path: "/ocorrencias", permissions: ["os.read"] },
  { path: "/relatorios", permissions: ["resultado.read"] },
  { path: "/portal-cliente", permissions: ["portal.read", "clientes.read"] },
  // Pós-venda é do relacionamento com o cliente (Vendas › Clientes), não da
  // oficina: sem os.read na lista, o operador deixa de ver (06/10/2026).
  { path: "/pos-venda", permissions: ["orcamentos.read"] },
  { path: "/logs", permissions: ["logs.read"] },
  // Transferir carteira: as funções exigem o PAPEL admin ou gestor; na matriz, `logs.read` é desses dois (como /telas).
  { path: "/transferir-carteira", permissions: ["logs.read"] },
  { path: "/usuarios", permissions: ["usuarios.read"] },
  { path: "/matriz-permissoes", permissions: ["usuarios.read"] },
  // Casos de uso e Mapa do sistema são documentação técnica: só o admin
  // (decisão do dono, 06/10/2026). A porta é usuarios.manage — administrar a
  // equipe —, que no banco e aqui só o admin tem. configuracoes.manage era a
  // escolha original e deixou de servir: em 06/10 o gestor a recebeu pela
  // Matriz de permissões, junto com outras 25. usuarios.read também não: é a
  // chave que se daria a alguém só para ver a lista da equipe.
  { path: "/casos-de-uso", permissions: ["usuarios.manage"] },
  { path: "/mapa-sistema", permissions: ["usuarios.manage"] },
  // Mais específico antes do genérico: getRoutePermissions usa find() e casa por
  // prefixo, então "/configuracoes-empresa" precisa ser avaliado antes de
  // "/configuracoes" para não depender do detalhe da barra no startsWith.
  { path: "/configuracoes-empresa", permissions: ["configuracoes.manage"] },
  { path: "/configuracoes-api", permissions: ["configuracoes.manage"] },
  { path: "/configuracoes-origem", permissions: ["configuracoes.manage"] },
  // Qualquer uma das duas abre a tela: o servidor lê o painel e aceita o botão Desligar tudo com qualquer uma delas.
  // Quem só tem whatsapp.manage liga, sobe e desce; quem só tem configuracoes.manage edita textos e horário.
  { path: "/configuracoes-triagem", permissions: ["configuracoes.manage", "whatsapp.manage"] },
  // Agente de respostas (C4): qualquer uma das duas abre a tela; ligar, subir e descer é só whatsapp.manage, conferido no servidor e no banco.
  // Desligar tudo aceita as duas. "/configuracoes-agente" não casa "/configuracoes-agente-base": o prefixo exige a barra.
  { path: "/configuracoes-agente", permissions: ["configuracoes.manage", "whatsapp.manage"] },
  // Respostas do agente: qualquer uma das duas abre a tela e edita rascunho; APROVAR é só whatsapp.manage, conferido no servidor e no banco.
  { path: "/configuracoes-agente-base", permissions: ["configuracoes.manage", "whatsapp.manage"] },
  // Lista vazia = qualquer conta com papel: é o "Meu perfil" de cada um. A
  // seção da empresa, dentro da tela, continua pedindo configuracoes.manage.
  { path: "/configuracoes", permissions: [] },
];

export function hasPermission(roles: AppRole[], permission: Permission) {
  return roles.some((role) => (rolePermissions[role] as readonly Permission[] | undefined)?.includes(permission));
}

export function getRoutePermissions(pathname: string): readonly Permission[] | null {
  const normalized = pathname.replace(/^\/_authenticated/, "") || "/dashboard";
  return (
    routePermissions.find(({ path }) => normalized === path || normalized.startsWith(`${path}/`))?.permissions ?? null
  );
}

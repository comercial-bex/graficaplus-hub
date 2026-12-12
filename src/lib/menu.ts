import type { LucideIcon } from "lucide-react";
import {
  BadgeDollarSign,
  BellRing,
  Boxes,
  Building2,
  CalendarClock,
  ChartColumn,
  ClipboardList,
  Cuboid,
  Factory,
  FileCheck2,
  FileText,
  Funnel,
  HandCoins,
  Handshake,
  History,
  House,
  MessageCircle,
  Network,
  Package,
  Palette,
  Printer,
  ReceiptText,
  Settings,
  ShoppingCart,
  SquareKanban,
  Store,
  Trophy,
  Tv,
  UserCog,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { getRoutePermissions, type Permission } from "@/lib/permissions";

/**
 * A árvore do menu lateral, em um lugar só.
 *
 * Até 06/10/2026 o menu eram 54 itens soltos em 9 grupos, e a pessoa tinha de
 * saber em qual grupo cada tela morava ("Movimentações" em Catálogo & Estoque,
 * "Produção 3D" em Produção e "Produtividade 3D" em Comercial). A proposta que
 * o dono aprovou junta tudo em quatro áreas — Vendas, Produção, Financeiro e
 * Administração —, cada uma com subgrupos e itens.
 *
 * Um item pode ser um HUB: telas parentes atrás de uma entrada só (WhatsApp,
 * Visão geral, Fila humana, Monitor, Respostas rápidas, Automações). O hub aparece se a pessoa abre
 * QUALQUER uma das telas dele e leva à primeira que ela abre; dentro delas, a
 * barra de abas (`abasDaTela`) mostra as irmãs.
 *
 * Quem vê o quê: SÓ a permissão da rota (`routePermissions`). Nenhuma trava a
 * mais por grupo — quando havia, o grupo "Administração" só aparecia para o
 * admin e escondia do gestor o Histórico de alterações, que a rota dele abria.
 */

/** As contagens que um item pode mostrar ao lado do nome. */
export type ContagemDoMenu =
  | "avisosPendentes"
  | "pediuAjuste"
  | "osAtrasadas"
  | "artesAguardando"
  | "parcelasVencidas";

export type AbaDoMenu = {
  title: string;
  url: string;
  /** Nome no menu antigo: a busca acha quem procura do jeito de antes. */
  antes?: string;
};

export type ItemDoMenu = AbaDoMenu & {
  icon: LucideIcon;
  /** Telas parentes que moram atrás desta entrada; viram abas dentro dela. */
  abas: AbaDoMenu[];
  /**
   * Nome da tela principal quando ela aparece como aba. "Máquinas e
   * manutenção" é o hub; a aba dele é "Máquinas", ao lado de "Manutenção".
   */
  aba?: string;
  /** Ordem como atalho do celular dentro da área (1 = o primeiro). */
  atalho?: number;
  /** Nome no botão de atalho do celular, que tem uns 60 px de largura. */
  curto?: string;
  /** Contagem de pendências ao lado do nome. */
  badge?: ContagemDoMenu;
};

export type SubgrupoDoMenu = { label: string | null; itens: ItemDoMenu[] };

export type IdDaArea = "vendas" | "producao" | "financeiro" | "administracao";

export type AreaDoMenu = {
  id: IdDaArea;
  label: string;
  /** Nome que cabe embaixo do ícone no trilho do celular (uns 56 px). */
  curto?: string;
  icon: LucideIcon;
  /**
   * Permissões de TRABALHO da área. Quem tem alguma delas tem esta área como
   * rotina, e ela abre sozinha no menu (ver `areasAbertasDeInicio`).
   */
  rotina: Permission[];
  subgrupos: SubgrupoDoMenu[];
};

const item = (
  title: string,
  url: string,
  icon: LucideIcon,
  abas: AbaDoMenu[] = [],
  extra: Partial<Pick<ItemDoMenu, "aba" | "atalho" | "curto" | "badge" | "antes">> = {},
): ItemDoMenu => ({ title, url, icon, abas, ...extra });

const aba = (title: string, url: string, antes?: string): AbaDoMenu =>
  antes ? { title, url, antes } : { title, url };

export const AREAS: AreaDoMenu[] = [
  {
    id: "vendas",
    label: "Vendas",
    icon: Store,
    rotina: ["orcamentos.create", "whatsapp.reply", "clientes.create", "leads.create"],
    subgrupos: [
      {
        label: "Atendimento",
        itens: [
          item(
            "WhatsApp",
            "/whatsapp",
            MessageCircle,
            [
              aba("Visão geral", "/whatsapp-visao-geral"),
              aba("Fila humana", "/whatsapp-fila-humana"),
              aba("Monitor", "/whatsapp-monitor", "Enviados"),
              aba("Respostas rápidas", "/respostas-rapidas"),
              aba("Automações", "/automacoes"),
            ],
            { atalho: 2 },
          ),
          item("Avisos ao cliente", "/avisos", BellRing, [], { badge: "avisosPendentes" }),
        ],
      },
      {
        // 02/11/2026 (OK do dono ao plano do custeio): 39 itens viraram 26. Tela
        // que é desdobramento de outra virou aba dela: Catálogo de brindes e Meta
        // do mês moram no Orçamentos; Pós-venda e Metragem, no Clientes.
        label: "Clientes e orçamentos",
        itens: [
          item(
            "Orçamentos",
            "/orcamentos",
            FileText,
            [
              // Acrescentado pelo dono depois da proposta (06/10/2026): o catálogo
              // da LUGA é de onde sai o item de brinde que entra no orçamento.
              aba("Catálogo de brindes", "/catalogos", "Catálogos de fornecedores"),
              aba("Meta do mês", "/meta"),
            ],
            { atalho: 1 },
          ),
          // Continua item próprio (revisão de 02/11): o número de "pediu ajuste" tem
          // de levar à fila de aprovações, não à lista de orçamentos.
          item("Aprovações do cliente", "/aprovacoes", FileCheck2, [], {
            badge: "pediuAjuste",
            antes: "Aprovações",
          }),
          item("Clientes", "/clientes", Users, [
            aba("Pós-venda", "/pos-venda", "Pós-venda / NPS"),
            aba("Metragem por cliente", "/metragem"),
          ]),
          item("Funil de vendas", "/funil", Funnel, [aba("Contatos novos", "/leads", "Leads")], {
            antes: "Funil",
          }),
          item("Parceiros", "/parceiros", Handshake, [aba("Vendas diretas", "/vendas-diretas"), aba("Créditos", "/parceiros-creditos")], { antes: "Parceiros" }),
        ],
      },
    ],
  },
  {
    id: "producao",
    label: "Produção",
    icon: Factory,
    rotina: [
      "os.status.advance",
      "producao.start",
      "kanban.move",
      "agenda.operate",
      "estoque.entry",
    ],
    subgrupos: [
      {
        label: "Fila da oficina",
        itens: [
          item("Quadro de produção", "/kanban", SquareKanban, [], {
            atalho: 1,
            curto: "Quadro",
            badge: "osAtrasadas",
          }),
          // 02/11/2026: o que acontece com a OS depois da máquina (parada,
          // entrega, perda) são abas dela, não itens soltos.
          item(
            "Ordens de serviço",
            "/os",
            ClipboardList,
            [
              aba("Trabalho parado", "/onde-para", "Onde o trabalho para"),
              aba("Entregas e instalações", "/entregas", "Entregas & Instalações"),
              // "Perdas" curto: ao lado de "Ocorrências e retrabalho", o nome longo repetia a palavra.
              aba("Perdas", "/perdas", "Perdas e ocorrências"),
              aba("Ocorrências e retrabalho", "/ocorrencias", "Ocorrências"),
            ],
            { atalho: 2, curto: "OS" },
          ),
        ],
      },
      {
        label: "Máquinas",
        itens: [
          item(
            "Agenda das máquinas",
            "/maquinas-agenda",
            CalendarClock,
            [
              aba("O que ainda cabe", "/capacidade", "Capacidade da oficina"),
              aba("Conflitos", "/conflitos-agenda", "Conflitos de agenda"),
            ],
            { atalho: 3, curto: "Agenda", aba: "Agenda", antes: "Agenda de máquinas" },
          ),
          item("Máquinas e manutenção", "/maquinas", Printer, [aba("Manutenção", "/manutencao")], {
            aba: "Máquinas",
            antes: "Máquinas",
          }),
        ],
      },
      {
        // 20/10/2026: "Arte" (um item só) e "Entrega e qualidade" viraram um
        // subgrupo. 02/11/2026: entrega e perdas foram para as abas da OS, e o
        // que sobrou (a arte antes da máquina, o material e a compra) ficou junto.
        label: "Arte e material",
        itens: [
          item(
            "Artes para produzir",
            "/design",
            Palette,
            [aba("Todos os arquivos", "/arquivos", "Arquivos")],
            { badge: "artesAguardando", antes: "Design & Arte" },
          ),
          item(
            "Materiais e estoque",
            "/materiais",
            Boxes,
            [aba("Entradas e saídas", "/movimentacoes", "Movimentações")],
            { aba: "Materiais", antes: "Materiais" },
          ),
          item("Compras", "/compras", ShoppingCart),
        ],
      },
      {
        label: "Impressão 3D",
        itens: [
          item(
            "Impressão 3D",
            "/impressao-3d",
            Cuboid,
            [
              aba("Fila de impressão 3D", "/producao-3d", "Produção 3D"),
              aba("Produtividade", "/produtividade-3d", "Produtividade 3D"),
              aba("Custo por peça", "/breakdown-3d", "Custo por peça 3D"),
              aba("Filamentos", "/filamentos-3d"),
              aba("Impressoras", "/impressoras-3d"),
              aba("Tarifas 3D", "/configuracoes-3d"),
            ],
            { aba: "Orçamentos 3D" },
          ),
        ],
      },
    ],
  },
  {
    id: "financeiro",
    label: "Financeiro",
    icon: Wallet,
    rotina: ["pagamentos.confirm", "pagamentos.create"],
    subgrupos: [
      {
        label: "Receber",
        itens: [
          item("Contas a receber", "/a-receber", ReceiptText, [], {
            atalho: 1,
            curto: "A receber",
            badge: "parcelasVencidas",
          }),
          item("Pagamentos e comissões", "/financeiro", BadgeDollarSign, [], {
            antes: "Financeiro",
          }),
        ],
      },
      {
        label: "Pagar e caixa",
        itens: [
          // 02/11/2026: o banco, as despesas fixas e os reembolsos são abas do
          // Caixa; a mesa de quem decide reembolso ("Reembolsos", 15/10) continua
          // separada do pedido de cada pessoa ("Meus reembolsos", no rodapé).
          item(
            "Caixa e contas a pagar",
            "/fluxo-caixa",
            Wallet,
            [
              aba("Contas bancárias e extrato", "/contas-bancarias", "Contas bancárias"),
              aba("Despesas fixas e contratos", "/compromissos", "Compromissos"),
              aba("Reembolsos", "/reembolsos"),
              // Fase 2A (16/11/2026): só leitura, o que está pago sem prova ou sem origem.
              aba("Conferência", "/conferencia-do-caixa"),
              // Contas de consumo (16/11/2026): energia, água, internet, telefone e gás por unidade.
              aba("Contas de consumo", "/contas-de-consumo"),
            ],
            { atalho: 2, curto: "Caixa", aba: "Caixa", antes: "Fluxo de caixa" },
          ),
          // 26/10/2026, pedido do dono: de quem a gráfica compra e o que foi
          // comprado em cada um (Camaleão Tintas primeiro).
          item("Fornecedores", "/fornecedores", Building2),
        ],
      },
      {
        // O "Custeio" do Holdprint num lugar só (02/11/2026, OK do dono): o que
        // antes eram cinco itens de "Preço e custo" mais o catálogo de processos
        // escondido fora do menu.
        label: "Custeio e resultado",
        itens: [
          item(
            "Custeio",
            "/produtos",
            Package,
            [
              aba("Processos", "/processos"),
              aba("Planilha de custos", "/planilha-custos"),
              aba("Custos fixos e mão de obra", "/custos-producao", "Custos fixos e mão de obra"),
              aba("Tabela de preços", "/tabela-de-precos"),
              aba("Preços por produto", "/precos"),
              aba("Preços pendentes", "/precos-pendentes"),
              aba("Simulador de preço", "/precificacao"),
            ],
            { aba: "Produtos e serviços", antes: "Produtos e serviços" },
          ),
          item("Relatórios", "/relatorios", ChartColumn, [], { atalho: 3 }),
        ],
      },
    ],
  },
  {
    id: "administracao",
    label: "Administração",
    curto: "Admin",
    icon: Settings,
    rotina: ["usuarios.manage", "configuracoes.manage"],
    subgrupos: [
      {
        label: null,
        itens: [
          item(
            "Equipe e acessos",
            "/usuarios",
            UserCog,
            [aba("O que cada papel pode", "/matriz-permissoes", "Matriz de permissões")],
            { aba: "Equipe", antes: "Usuários" },
          ),
          item("Dados da empresa", "/configuracoes-empresa", Building2),
          item("TVs da oficina", "/telas", Tv),
          item("Histórico de alterações", "/logs", History, [], { antes: "Logs & Auditoria" }),
          item(
            "Como o sistema funciona",
            "/casos-de-uso",
            Network,
            [aba("Mapa", "/mapa-sistema", "Mapa do sistema")],
            { aba: "Casos de uso", antes: "Casos de uso" },
          ),
        ],
      },
    ],
  },
];

/**
 * Rotas do mapa que NÃO são item nem aba, cada uma com o motivo — e o nome
 * que o cabeçalho mostra quando a pessoa está nela.
 */
export const FORA_DO_MENU: Record<string, { titulo: string; motivo: string }> = {
  "/atendente-ensaio": {
    titulo: "Ensaio do atendente",
    motivo: "abre pela Fila humana: é o teste do atendente automático, antes de ele falar com cliente",
  },
  "/configuracoes-api": {
    titulo: "API e MCP",
    motivo: "abre por Dados da empresa: token pessoal de leitura; o menu é o que o dono aprovou no cenário B",
  },
  "/configuracoes-origem": {
    titulo: "Origem dos contatos",
    motivo:
      "abre por Dados da empresa: o menu aprovado pelo dono não ganha item sem ele decidir; a proposta é uma aba de WhatsApp ou item em Administração",
  },
  "/configuracoes-triagem": {
    titulo: "Robô de boas-vindas",
    motivo:
      "abre por Dados da empresa: o menu aprovado pelo dono não ganha item sem ele decidir; a proposta é uma aba de WhatsApp ou item em Administração",
  },
  "/configuracoes-agente": {
    titulo: "Agente de respostas",
    motivo:
      "abre por Dados da empresa: o menu aprovado pelo dono não ganha item sem ele decidir; a proposta é uma aba de WhatsApp ou item em Administração",
  },
  "/configuracoes-agente-base": {
    titulo: "Respostas do agente",
    motivo:
      "abre por Dados da empresa: o menu aprovado pelo dono não ganha item sem ele decidir; a proposta é uma aba de WhatsApp ou item em Administração",
  },
  "/preencher-pastas": {
    titulo: "Preencher as pastas",
    motivo: "é a cobrança da pasta do produto: abre pela pendência no painel de cada papel",
  },
  "/dashboard": {
    titulo: "Início",
    motivo: "é o Início: link fixo no topo do menu, fora das áreas",
  },
  "/configuracoes": {
    titulo: "Meu perfil",
    motivo: "Meu perfil: fica no rodapé do menu, no cartão da pessoa",
  },
  "/portal-cliente": {
    titulo: "Portal do cliente",
    motivo:
      "para a equipe é só uma explicação; o caminho real é Clientes › ficha › aba Portal. A rota segue aberta para o papel cliente, que entra por ela",
  },
  "/orcamento-3d-novo": {
    titulo: "Novo orçamento 3D",
    motivo: "é uma ação: o botão Novo orçamento 3D dentro de Impressão 3D",
  },
  "/orcamento-3d": {
    titulo: "Orçamento 3D",
    motivo: "detalhe de orçamento 3D, aberto pela lista de Impressão 3D",
  },
  "/orcamento-trofeu-novo": {
    titulo: "Novo orçamento de troféu",
    motivo: "é uma ação: o botão Troféu dentro do orçamento, e a busca; cria o orçamento e grava o troféu nele",
  },
  "/importar-flexi": {
    titulo: "Jobs do Flexi",
    motivo:
      "fase 1 do plano do Flexi (24/10/2026): a árvore aprovada não muda sem o dono. Abre pelo endereço até ele decidir o lugar; a proposta é uma aba de Máquinas e manutenção",
  },
  "/transferir-carteira": {
    titulo: "Transferir carteira",
    motivo: "é uma ação de admin ou gestor: o botão Transferir carteira em Clientes",
  },
  "/meus-reembolsos": {
    titulo: "Meus reembolsos",
    motivo:
      "é de cada pessoa da equipe: fica no rodapé do menu, ao lado de Meu perfil, e no botão Pedir reembolso da OS — na árvore, daria ao operador uma área Financeiro inteira por um item",
  },
};

/** Abre a rota? Mesma regra do guarda do layout: fora do mapa, ninguém abre. */
export function podeAbrirRota(url: string, temPermissao: (p: Permission) => boolean): boolean {
  const exigidas = getRoutePermissions(url);
  // Lista vazia = qualquer conta com papel (o "Meu perfil" de cada um).
  return exigidas !== null && (exigidas.length === 0 || exigidas.some(temPermissao));
}

/** As telas de um item, na ordem da árvore: a principal primeiro, com o nome de aba. */
export function telasDoItem(i: ItemDoMenu): AbaDoMenu[] {
  return [{ title: i.aba ?? i.title, url: i.url }, ...i.abas];
}

export type ItemVisivel = ItemDoMenu & {
  /** Para onde o clique leva: a primeira tela do hub que a pessoa abre. */
  link: string;
  /** As telas do hub que a pessoa abre, na ordem da árvore. */
  telas: AbaDoMenu[];
};

export type SubgrupoVisivel = { label: string | null; itens: ItemVisivel[] };

export type AreaVisivel = Omit<AreaDoMenu, "subgrupos"> & {
  /** A pessoa tem alguma permissão de trabalho desta área. */
  daRotina: boolean;
  subgrupos: SubgrupoVisivel[];
  nItens: number;
};

/**
 * O menu de uma pessoa: só o que ela abre. Item sai se nenhuma das telas dele
 * abre; subgrupo e área saem quando ficam vazios.
 */
export function menuDaPessoa(
  podeAbrir: (url: string) => boolean,
  temPermissao: (p: Permission) => boolean,
): AreaVisivel[] {
  const areas: AreaVisivel[] = [];
  for (const area of AREAS) {
    const subgrupos: SubgrupoVisivel[] = [];
    for (const sub of area.subgrupos) {
      const itens: ItemVisivel[] = [];
      for (const i of sub.itens) {
        const telas = telasDoItem(i).filter((t) => podeAbrir(t.url));
        if (telas.length > 0) itens.push({ ...i, link: telas[0].url, telas });
      }
      if (itens.length > 0) subgrupos.push({ label: sub.label, itens });
    }
    const nItens = subgrupos.reduce((n, s) => n + s.itens.length, 0);
    if (nItens > 0) {
      areas.push({
        id: area.id,
        label: area.label,
        curto: area.curto,
        icon: area.icon,
        rotina: area.rotina,
        daRotina: area.rotina.some(temPermissao),
        subgrupos,
        nItens,
      });
    }
  }
  return areas;
}

/** Os módulos do trilho: o Início e as áreas. */
export type IdDoModulo = "inicio" | IdDaArea;

/** O módulo dono da rota: Início para o Início, a área do item ou da aba; nulo fora disso. */
export function moduloDaRota(pathname: string): IdDoModulo | null {
  const p = normalizar(pathname);
  if (p === "/" || estaNaRota(p, "/dashboard")) return "inicio";
  return itemDaRota(p)?.area.id ?? null;
}

/**
 * O módulo que o painel mostra quando a rota não é de módulo nenhum (Meu
 * perfil, portal): o que a pessoa escolheu por último neste aparelho; senão a
 * primeira área da rotina dela — a área do trabalho dela é a que abre
 * sozinha —; senão o Início.
 */
export function moduloPadrao(areas: AreaVisivel[], lembrado: string | null): IdDoModulo {
  if (lembrado === "inicio") return "inicio";
  const existe = areas.find((a) => a.id === lembrado);
  if (existe) return existe.id;
  return areas.find((a) => a.daRotina)?.id ?? "inicio";
}

/**
 * O subgrupo ganha título quando o módulo tem mais de um subgrupo: no painel
 * de um módulo só, os títulos são o que separa "Receber" de "Pagar e caixa".
 * Módulo de um subgrupo só (Administração) é lista corrida.
 */
export function mostraTituloDoSubgrupo(area: AreaVisivel, sub: SubgrupoVisivel): boolean {
  return sub.label !== null && area.subgrupos.length > 1;
}

/**
 * Atalhos do celular (além do Início): até três, vindos das áreas da rotina.
 * Primeiro o atalho nº 1 de cada área da rotina, na ordem das áreas; se sobrar
 * vaga, os seguintes de cada área.
 */
export function atalhosDoCelular(areas: AreaVisivel[]): ItemVisivel[] {
  const daRotina = areas.filter((a) => a.daRotina);
  const candidatos = (a: AreaVisivel) =>
    a.subgrupos
      .flatMap((s) => s.itens)
      .filter((i) => i.atalho !== undefined)
      .sort((x, y) => (x.atalho ?? 0) - (y.atalho ?? 0));
  const escolhidos: ItemVisivel[] = [];
  for (const a of daRotina) {
    const primeiro = candidatos(a).find((c) => !escolhidos.includes(c));
    if (primeiro && escolhidos.length < 3) escolhidos.push(primeiro);
  }
  for (const a of daRotina) {
    for (const c of candidatos(a)) {
      if (escolhidos.length < 3 && !escolhidos.includes(c)) escolhidos.push(c);
    }
  }
  return escolhidos;
}

/** "/os/123/" e "/os/123" são a mesma tela; "/" fica "/". */
function normalizar(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

/** A rota da tela é esta URL ou fica dentro dela (/os/123 está em /os). */
export function estaNaRota(pathname: string, url: string): boolean {
  const p = normalizar(pathname);
  return p === url || p.startsWith(`${url}/`);
}

/** O item da árvore dono da rota (pela tela principal ou por uma aba). */
export function itemDaRota(pathname: string): { area: AreaDoMenu; item: ItemDoMenu } | null {
  const p = normalizar(pathname);
  for (const area of AREAS) {
    for (const sub of area.subgrupos) {
      for (const i of sub.itens) {
        if (telasDoItem(i).some((t) => estaNaRota(p, t.url))) return { area, item: i };
      }
    }
  }
  return null;
}

/** A barra de abas da tela atual: só quando o hub tem 2 ou mais telas que a pessoa abre. */
export function abasDaTela(
  pathname: string,
  podeAbrir: (url: string) => boolean,
): { item: ItemDoMenu; telas: AbaDoMenu[]; ativa: string } | null {
  const dono = itemDaRota(pathname);
  if (!dono) return null;
  const telas = telasDoItem(dono.item).filter((t) => podeAbrir(t.url));
  if (telas.length < 2) return null;
  const p = normalizar(pathname);
  // Só na tela da aba em si: a ficha por baixo dela (/os/123, /produtos/abc) tem
  // as próprias abas, e a barra do hub em cima delas empilhava dois "Processos"
  // na pasta do produto (revisão de 02/11/2026).
  const ativa = telas.find((t) => p === t.url)?.url;
  // Aba que a pessoa não abre não é marcada nem mostrada: o guarda já está
  // dizendo "Acesso restrito" no corpo da tela.
  if (!ativa) return null;
  return { item: dono.item, telas, ativa };
}

/**
 * O nome da tela no cabeçalho — sempre o da árvore, nunca o pedaço da URL
 * ("Breakdown-3d", "A-receber" era o que o celular mostrava). Detalhe herda o
 * nome da lista: /os/123 é "Ordens de serviço".
 */
export function nomeDaTela(pathname: string): string {
  const p = normalizar(pathname);
  if (p === "/") return "Início";
  const fora = Object.entries(FORA_DO_MENU).find(([url]) => estaNaRota(p, url));
  if (fora) return fora[1].titulo;
  const dono = itemDaRota(p);
  if (dono) {
    if (estaNaRota(p, dono.item.url)) return dono.item.title;
    return dono.item.abas.find((t) => estaNaRota(p, t.url))?.title ?? dono.item.title;
  }
  return "Bex Print";
}

/** Toda URL que a árvore usa (itens e abas), na ordem em que aparece. */
export function urlsDaArvore(): string[] {
  return AREAS.flatMap((a) =>
    a.subgrupos.flatMap((s) => s.itens.flatMap((i) => telasDoItem(i).map((t) => t.url))),
  );
}

/** O link fixo do topo: o Início, ou o portal para quem só tem o portal (papel cliente). */
export function linkDoTopo(
  podeAbrir: (url: string) => boolean,
): { title: string; url: string } | null {
  if (podeAbrir("/dashboard")) return { title: "Início", url: "/dashboard" };
  if (podeAbrir("/portal-cliente"))
    return { title: FORA_DO_MENU["/portal-cliente"].titulo, url: "/portal-cliente" };
  return null;
}

export type PaginaDaBusca = {
  titulo: string;
  url: string;
  icon: LucideIcon;
  /** Cabeçalho do grupo na busca: a área, ou "Geral". */
  grupo: string;
  /** O que aparece à direita: o subgrupo, ou o hub de quem a tela é aba. */
  onde: string;
  /** Tudo que casa com o que a pessoa digita, o título primeiro. */
  palavras: string[];
};

/**
 * Todas as telas que a pessoa abre, para a busca do Ctrl+K: o topo, cada item
 * e cada aba que ela abre, o perfil e o "Novo orçamento 3D". Cada uma leva o
 * nome antigo do menu como palavra de busca — quem decorou "Leads" ou "Fluxo
 * de caixa" acha a tela nova pelo nome velho.
 */
export function paginasDaBusca(
  areas: AreaVisivel[],
  podeAbrir: (url: string) => boolean,
): PaginaDaBusca[] {
  const slug = (url: string) => url.replace(/^\//, "").replaceAll("-", " ");
  const paginas: PaginaDaBusca[] = [];
  const topo = linkDoTopo(podeAbrir);
  if (topo) {
    paginas.push({
      titulo: topo.title,
      url: topo.url,
      icon: House,
      grupo: "Geral",
      onde: "",
      palavras: [topo.title, "painel", "dashboard", slug(topo.url)],
    });
  }
  for (const area of areas) {
    for (const sub of area.subgrupos) {
      for (const i of sub.itens) {
        for (const tela of i.telas) {
          const principal = tela.url === i.url;
          const titulo = principal ? i.title : tela.title;
          const antes = principal ? i.antes : i.abas.find((a) => a.url === tela.url)?.antes;
          const onde = principal ? (sub.label ?? area.label) : i.title;
          paginas.push({
            titulo,
            url: tela.url,
            icon: i.icon,
            grupo: area.label,
            onde,
            palavras: [titulo, onde, area.label, ...(antes ? [antes] : []), slug(tela.url)],
          });
        }
      }
    }
  }
  if (podeAbrir("/orcamento-3d-novo")) {
    paginas.push({
      titulo: FORA_DO_MENU["/orcamento-3d-novo"].titulo,
      url: "/orcamento-3d-novo",
      icon: Cuboid,
      grupo: "Geral",
      onde: "Impressão 3D",
      palavras: ["Novo orçamento 3D", "Impressão 3D", "calculadora 3D", slug("/orcamento-3d-novo")],
    });
  }
  if (podeAbrir("/orcamento-trofeu-novo")) {
    paginas.push({
      titulo: FORA_DO_MENU["/orcamento-trofeu-novo"].titulo,
      url: "/orcamento-trofeu-novo",
      icon: Trophy,
      grupo: "Geral",
      onde: "Vendas",
      palavras: ["Novo orçamento de troféu", "troféu", "troféus", "acrílico", "calculadora de troféu", slug("/orcamento-trofeu-novo")],
    });
  }
  if (podeAbrir("/meus-reembolsos")) {
    paginas.push({
      titulo: FORA_DO_MENU["/meus-reembolsos"].titulo,
      url: "/meus-reembolsos",
      icon: HandCoins,
      grupo: "Geral",
      onde: "",
      palavras: ["Meus reembolsos", "reembolso", "comprei", "cupom", "nota", slug("/meus-reembolsos")],
    });
  }
  if (podeAbrir("/configuracoes")) {
    paginas.push({
      titulo: FORA_DO_MENU["/configuracoes"].titulo,
      url: "/configuracoes",
      icon: UserRound,
      grupo: "Geral",
      onde: "",
      palavras: ["Meu perfil", "senha", "foto", "telefone", slug("/configuracoes")],
    });
  }
  return paginas;
}

/** Sem acento e em minúscula: "orcamento" acha "Orçamentos". */
function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Nota de uma tela para o que foi digitado. Todas as palavras digitadas
 * precisam aparecer em algum lugar; o título que começa pelo digitado vem
 * primeiro, depois o que tem tudo no título, depois o resto.
 */
export function pontuarBusca(digitado: string, palavras: string[] = []): number {
  const termos = semAcento(digitado).split(/\s+/).filter(Boolean);
  if (termos.length === 0) return 1;
  const [titulo = "", ...resto] = palavras.map(semAcento);
  const tudo = [titulo, ...resto].join(" ");
  if (!termos.every((t) => tudo.includes(t))) return 0;
  if (titulo.startsWith(termos.join(" "))) return 1;
  if (termos.every((t) => titulo.includes(t))) return 0.8;
  return 0.5;
}

/** As telas que casam com o digitado, da melhor nota para a pior; empate fica na ordem do menu. */
export function telasAchadas(paginas: PaginaDaBusca[], digitado: string): PaginaDaBusca[] {
  return paginas
    .map((p) => ({ p, nota: pontuarBusca(digitado, p.palavras) }))
    .filter((x) => x.nota > 0)
    .sort((a, b) => b.nota - a.nota)
    .map((x) => x.p);
}

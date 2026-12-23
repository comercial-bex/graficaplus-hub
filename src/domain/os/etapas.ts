/**
 * As etapas da OS — fonte única.
 *
 * Antes desta lista havia QUATRO versões do mesmo conjunto de status, e as
 * quatro divergiam:
 *
 *   enum `status_os` no banco          26 valores — a única que manda de verdade
 *   COLUNAS do Kanban                  25 — faltava `em_producao`, então uma OS
 *                                      nesse status sumia do quadro
 *   lista da tela de detalhe da OS     25 — oferecia `em_design` e `novo`, que
 *                                      NÃO EXISTEM no enum: escolher e salvar
 *                                      devolvia erro de banco
 *   domain/os/workflow.ts              7 — quase todos inválidos; estava órfão,
 *                                      e é por isso que ninguém tinha percebido
 *
 * É o mesmo padrão do RBAC: três listas para a mesma verdade, e o efeito prático
 * é tela que oferece o que o banco recusa. Agora existe uma só, e um teste
 * confere que ela bate com o enum nos dois sentidos.
 *
 * AS CINCO ETAPAS
 * O fluxo clássico de gráfica é entrada → pré-impressão → impressão →
 * acabamento → expedição. Ele vale aqui, mas o miolo é diferente: a Bex não é
 * offset. Não há CTP, não há chapa, não há matriz. O que a pré-impressão faz
 * aqui é fechar arquivo e aprovar arte; o que a "impressão" faz é uma DENTRE
 * várias máquinas.
 *
 * E é essa a diferença que o quadro precisa mostrar: as etapas de produção são
 * PARALELAS, não sequenciais. Um banner passa só pela impressora. Uma placa de
 * acrílico passa só pelo laser. Enfileirar impressão → corte → laser → 3D
 * sugere um caminho que nenhuma peça percorre.
 *
 * ETAPA É COLUNA; STATUS É DETALHE DO CARTÃO
 * Na primeira versão do quadro cada status virou uma coluna: vinte e cinco
 * colunas, depois empilhadas em cinco faixas com rolagem horizontal em cada
 * uma. Não era quadro, era lista deitada — e a literatura de Kanban é direta a
 * respeito: três a cinco colunas, e se não dá para entender num olhar, é
 * complexidade demais.
 *
 * Então a coluna passou a ser a ETAPA (cinco), e o status virou informação
 * DENTRO do cartão, onde ele responde "em qual máquina" sem custar uma coluna
 * vazia na tela. Arrastar entre colunas move para o status de entrada da etapa;
 * refinar o status é escolha no próprio cartão.
 */

export const ETAPAS = [
  "entrada",
  "validado",
  "pre_impressao",
  "fila_producao",
  "producao",
  "acabamento",
  "saida",
  "fora_do_fluxo",
] as const;

export type Etapa = (typeof ETAPAS)[number];

/**
 * Os nomes das colunas no vocabulário do dono (24/10/2026): Atendimento →
 * Criação → Produção → Entrega e finalizado. Só o NOME mudou; as etapas, o
 * banco (`etapa_da_os`) e a TV seguem iguais. O cliente vê estes mesmos nomes
 * no portal. A estrutura final (quantas colunas, o fluxo próprio da gráfica)
 * espera o dono descrever o workflow dele.
 */
export const ROTULO_ETAPA: Record<Etapa, string> = {
  entrada: "Atendimento",
  validado: "Atendimento validado",
  pre_impressao: "Criação",
  fila_producao: "Fila de produção",
  producao: "Produção",
  acabamento: "Acabamento e qualidade",
  saida: "Entrega e finalizado",
  fora_do_fluxo: "Fora do fluxo",
};

export const DESCRICAO_ETAPA: Record<Etapa, string> = {
  entrada: "Pedido recebido, briefing e arquivos do cliente conferidos.",
  validado: "O gestor conferiu o pacote e escolheu quem faz a criação. Daqui a OS vai para a criação.",
  pre_impressao: "Criação e revisão da arte, até o cliente aprovar. Aqui a peça vira arquivo de produção.",
  fila_producao: "Arte aprovada e arquivo fechado: esperando a vez na máquina.",
  producao: "A máquina que a peça usa. São caminhos PARALELOS — cada peça passa por um.",
  acabamento: "Corte, dobra, laminação, e a conferência antes de liberar.",
  saida: "Conferido, embalado e entregue ou instalado.",
  fora_do_fluxo: "Parado ou cancelado — não conta como fila.",
};

/**
 * Quem faz cada etapa (pedido do dono, 15/11/2026: "cenários de processos e quem
 * executa cada processo"). Vai no cabeçalho de cada coluna do quadro; a pessoa de
 * cada OS sai de `quemFazAgora` (domain/os/quem-faz-agora).
 */
export const QUEM_FAZ_A_ETAPA: Record<Etapa, string> = {
  entrada: "Atendimento fecha o pacote; o gestor valida",
  validado: "Criação (escolhida pelo gestor)",
  pre_impressao: "Criação faz a arte; o atendimento consegue o aceite",
  fila_producao: "Operador escolhe a máquina e começa",
  producao: "Operador",
  acabamento: "Operador acaba e confere",
  saida: "Atendimento combina e entrega",
  fora_do_fluxo: "Gestor decide a volta",
};

export type StatusOs = {
  /** valor exato do enum `status_os` — não pode divergir do banco */
  status: string;
  rotulo: string;
  etapa: Etapa;
  setor: string;
  /**
   * Etapa de máquina: caminho paralelo, não passo do fluxo. A peça entra em UMA
   * delas, não em todas.
   */
  paralela?: boolean;
  /** Quando o status existe no banco mas merece ressalva na tela. */
  observacao?: string;
  /** A ressalva em duas ou três palavras, para ler ao lado do nome no seletor (no lugar de um "!" sem explicação). */
  dica?: string;
};

export const STATUS: StatusOs[] = [
  { status: "entrada", rotulo: "Entrada", etapa: "entrada", setor: "Atendimento" },
  { status: "aguardando_briefing", rotulo: "Aguardando briefing", etapa: "entrada", setor: "Atendimento" },
  // Atendimento validado (14/11/2026): só o gestor põe a OS aqui, escolhendo quem
  // faz a criação (`validar_atendimento`). Era um status do enum que ninguém usava.
  // O setor diz quem destrava ("Onde o trabalho para"): depois do aval, é a criação.
  { status: "briefing_ok", rotulo: "Atendimento validado", etapa: "validado", setor: "Design" },

  { status: "design", rotulo: "Design", etapa: "pre_impressao", setor: "Design" },
  { status: "aguardando_aprovacao_arte", rotulo: "Aprovação de arte", etapa: "pre_impressao", setor: "Design" },
  { status: "arte_aprovada", rotulo: "Arte aprovada", etapa: "pre_impressao", setor: "Design" },
  { status: "arte_rejeitada", rotulo: "Arte rejeitada", etapa: "pre_impressao", setor: "Design" },
  { status: "aguardando_producao", rotulo: "Fila de produção", etapa: "fila_producao", setor: "PCP" },

  // Os cinco caminhos de máquina. Paralelos: a peça entra em um.
  { status: "em_impressao", rotulo: "Impressão", etapa: "producao", setor: "Produção", paralela: true },
  { status: "em_corte", rotulo: "Recorte", etapa: "producao", setor: "Produção", paralela: true },
  { status: "em_laser_cnc", rotulo: "Laser / CNC", etapa: "producao", setor: "Produção", paralela: true },
  { status: "em_3d", rotulo: "Impressão 3D", etapa: "producao", setor: "Produção", paralela: true },
  {
    status: "em_uv",
    rotulo: "UV",
    etapa: "producao",
    setor: "Produção",
    paralela: true,
    observacao: "a casa não tem máquina UV — este caminho é para serviço de terceiro",
    dica: "só terceiro",
  },

  // Dois status para a mesma coisa, herdados do banco. `em_producao` era o que
  // não tinha coluna: OS nele sumia do quadro.
  {
    status: "em_producao",
    rotulo: "Em produção",
    etapa: "producao",
    setor: "Produção",
    observacao: "genérico, quando a máquina não foi especificada",
    dica: "sem máquina definida",
  },
  {
    status: "producao",
    rotulo: "Produção",
    etapa: "producao",
    setor: "Produção",
    observacao: "duplica 'Em produção' — prefira o específico da máquina",
  },

  { status: "em_acabamento", rotulo: "Acabamento", etapa: "acabamento", setor: "Produção" },
  { status: "controle_qualidade", rotulo: "Controle de qualidade", etapa: "acabamento", setor: "Qualidade" },
  { status: "retrabalho", rotulo: "Retrabalho", etapa: "acabamento", setor: "Qualidade" },

  { status: "aguardando_retirada", rotulo: "Aguardando retirada", etapa: "saida", setor: "Expedição" },
  { status: "aguardando_entrega", rotulo: "Aguardando entrega", etapa: "saida", setor: "Expedição" },
  { status: "em_entrega", rotulo: "Em entrega", etapa: "saida", setor: "Logística" },
  { status: "em_instalacao", rotulo: "Instalação", etapa: "saida", setor: "Instalação" },
  { status: "concluido", rotulo: "Concluído", etapa: "saida", setor: "Finalização" },
  { status: "faturado", rotulo: "Faturado", etapa: "saida", setor: "Financeiro" },

  { status: "pausado", rotulo: "Pausado", etapa: "fora_do_fluxo", setor: "Pendência" },
  { status: "cancelado", rotulo: "Cancelado", etapa: "fora_do_fluxo", setor: "Cancelado" },
];

const PORSTATUS = new Map(STATUS.map((s) => [s.status, s]));

export function statusInfo(status: string | null | undefined): StatusOs | null {
  return status ? PORSTATUS.get(status) ?? null : null;
}

export function rotuloDe(status: string | null | undefined): string {
  return statusInfo(status)?.rotulo ?? status ?? "—";
}

/**
 * Para onde a OS pode ser forçada (`forcar_transicao_os`, só admin). Ficam de fora a etapa atual, o "Produção"
 * legado, concluir e faturar (é o Finalizar pedido que grava o resultado) e cancelar, que não tem trava a vencer.
 */
export function etapasQueSeForcam(statusAtual: string): StatusOs[] {
  const fora = new Set([statusAtual, "producao", "concluido", "faturado", "cancelado"]);
  return STATUS.filter((s) => !fora.has(s.status));
}

export function setorDe(status: string | null | undefined): string {
  return statusInfo(status)?.setor ?? "—";
}

export function porEtapa(etapa: Etapa): StatusOs[] {
  return STATUS.filter((s) => s.etapa === etapa);
}

/** As etapas na ordem do fluxo, cada uma com os seus status. */
export function fluxo(): { etapa: Etapa; rotulo: string; descricao: string; status: StatusOs[] }[] {
  return ETAPAS.map((etapa) => ({
    etapa,
    rotulo: ROTULO_ETAPA[etapa],
    descricao: DESCRICAO_ETAPA[etapa],
    status: porEtapa(etapa),
  }));
}

/**
 * O que a pessoa pode ESCOLHER no seletor de etapa da ficha.
 *
 * O status legado `producao` ("duplica Em produção") fica de fora: ele era a porta
 * lateral que passava sem pagamento, arte, arquivo nem material (31/10/2026, as OS
 * 170 a 173 entraram por ele) e, mesmo agora com as mesmas travas, dois nomes para a
 * mesma coisa só confundem. Se a OS JÁ está nele, ele aparece, para o seletor mostrar
 * onde ela está. `fluxo()` segue inteiro: a lista de automações e a TV precisam dele.
 */
export function fluxoParaEscolher(statusAtual?: string | null) {
  return fluxo().map((grupo) => ({
    ...grupo,
    status: grupo.status.filter((s) => s.status !== "producao" || s.status === statusAtual),
  }));
}

/**
 * As colunas do quadro: as etapas do fluxo (sete desde 14/11/2026, com
 * "Atendimento validado" entre o Atendimento e a Criação, a pedido do dono).
 *
 * `fora_do_fluxo` NÃO é coluna. Uma OS pausada não é um estágio da produção, é
 * uma exceção — vira selo no cartão e filtro, e some do caminho de todo dia.
 */
export const ETAPAS_QUADRO = ETAPAS.filter((e) => e !== "fora_do_fluxo") as Exclude<
  Etapa,
  "fora_do_fluxo"
>[];

export function etapaDe(status: string | null | undefined): Etapa | null {
  return statusInfo(status)?.etapa ?? null;
}

/**
 * O status que a OS assume ao ser solta numa coluna.
 *
 * Arrastar diz a ETAPA; o status exato dentro dela é detalhe que o operador
 * refina no cartão. O padrão é o começo da etapa, porque é onde a peça entra.
 *
 * A saída é a única que olha a própria OS: quem entrega e quem retira esperam
 * coisas diferentes, e a OS já sabe qual é o caso (`precisa_entrega` /
 * `precisa_instalacao`). Chutar "aguardando retirada" para uma OS que vai ser
 * instalada seria inventar um combinado que não existe.
 */
export function statusPadraoDaEtapa(
  etapa: Etapa,
  os?: { precisa_entrega?: boolean | null; precisa_instalacao?: boolean | null } | null,
): string {
  switch (etapa) {
    case "entrada":
      return "entrada";
    case "validado":
      return "briefing_ok";
    case "pre_impressao":
      return "design";
    case "fila_producao":
      return "aguardando_producao";
    case "producao":
      return "em_producao";
    case "acabamento":
      return "em_acabamento";
    case "saida":
      if (os?.precisa_instalacao) return "em_instalacao";
      if (os?.precisa_entrega) return "aguardando_entrega";
      return "aguardando_retirada";
    case "fora_do_fluxo":
      return "pausado";
  }
}

/**
 * Quanto do caminho já foi andado, de 0 a 1 — para barra de progresso.
 *
 * `fora_do_fluxo` devolve null e não zero: uma OS pausada não está no começo,
 * está fora da conta. Zero desenharia barra vazia e diria a coisa errada.
 */
export function progressoDaEtapa(status: string | null | undefined): number | null {
  const info = statusInfo(status);
  if (!info || info.etapa === "fora_do_fluxo") return null;
  const ordem = ETAPAS.filter((e) => e !== "fora_do_fluxo");
  const i = ordem.indexOf(info.etapa);
  return i < 0 ? null : (i + 1) / ordem.length;
}

/* ------------------------------------------------------------------ *
 * Encerrada, entregue, aberta
 * ------------------------------------------------------------------ */

/**
 * Os três predicados que a lista de OS usava com palavras inventadas.
 *
 * `os.index.tsx` filtrava por `["entregue", "concluida", "finalizada",
 * "cancelada"]` e nenhuma das quatro existe no enum `status_os` — o banco
 * escreve `concluido`, `faturado` e `cancelado`. Efeito: o KPI "entregues"
 * mostrava ZERO sempre, "abertas" contava toda OS já feita, inclusive as
 * canceladas, e "valor em aberto" somava o dinheiro delas. Três números na
 * tela do gestor, os três errados, e nenhum erro em lugar nenhum.
 *
 * O mesmo vale para as cores: `toneOS` pintava de âmbar quem estivesse
 * "entregue" e de magenta quem estivesse "cancelada" — logo, todo cartão
 * saía ciano.
 *
 * Ficam aqui, ao lado da lista que bate com o enum, e não soltas na tela.
 */

/** Não anda mais: concluída, faturada ou cancelada. */
export function osEstaEncerrada(status: string | null | undefined): boolean {
  return status === "concluido" || status === "faturado" || status === "cancelado";
}

/** Chegou ao cliente e o trabalho foi aceito. Cancelada NÃO conta. */
export function osFoiEntregue(status: string | null | undefined): boolean {
  return status === "concluido" || status === "faturado";
}

/** Ainda consome hora de máquina, de gente, ou espera alguma coisa. */
export function osEstaAberta(status: string | null | undefined): boolean {
  return !osEstaEncerrada(status);
}

/** Está numa das cinco máquinas, ou na fila genérica de produção. */
export function osEstaEmProducao(status: string | null | undefined): boolean {
  return etapaDe(status) === "producao";
}

/* ------------------------------------------------------------------ *
 * As travas de fechamento
 * ------------------------------------------------------------------ */

/**
 * O que cada código de bloqueio de `fechar_os` quer dizer.
 *
 * A RPC devolve códigos — é o contrato, e mexer neles quebraria quem os lê.
 * Traduzir é da tela. Este mapa existia SOLTO dentro de `os.$id.tsx`, e as
 * outras duas portas para o mesmo fato (o Kanban e o painel de produção)
 * mostravam o código cru numa mensagem de erro do Postgres. O impressor lia
 * "custos_operacionais; pagamentos_pendentes" e não tinha o que fazer com isso.
 */
export const ROTULO_BLOQUEIO: Record<string, string> = {
  tarefas_obrigatorias: "Tarefas obrigatórias pendentes",
  qualidade_aprovada: "Qualidade não aprovada",
  qualidade_reprovada_ou_retrabalho: "Qualidade reprovada ou em retrabalho",
  materiais_baixados: "Materiais ainda não baixados",
  ocorrencias_tratadas: "Ocorrências abertas",
  logistica_concluida: "Entrega/instalação pendente",
  // A trava olha a SOMA (20261015170000): baixa + estorno total somam zero.
  custos_operacionais: "Sem custo lançado (ou o custo todo foi estornado)",
  pagamentos_pendentes: "Pagamentos pendentes",
  sem_responsavel: "Sem responsável definido",
  // Sair do Atendimento pede o aval do gestor (14/11/2026).
  atendimento_nao_validado: "Atendimento não validado pelo gestor",
  sem_pagamento: "Nenhum pagamento registrado",
  arte_nao_aprovada: "Arte ainda não aprovada",
  sem_arquivo_final: "Sem arquivo final de produção",
  material_insuficiente: "Material obrigatório em falta",
  margem_baixa: "Margem abaixo do mínimo",
  desconto_alto: "Desconto acima do limite",
  // `fechar_os` recusa enquanto alguma máquina ainda conta tempo para a OS —
  // fechar com o apontamento aberto congelaria o custo pela metade.
  apontamento_aberto: "Máquina ainda rodando esta OS",
  // A prova mínima do dono (22/10/2026): o que foi feito, e de que tamanho.
  sem_layout: "Sem o layout final (anexe o arquivo do que foi produzido e marque como final)",
  sem_medidas: "Item sem medidas (informe largura × altura do que foi impresso ou confeccionado)",
  // Fechamento assistido (30/10/2026): o que o sistema cobre com o previsto não trava mais; estes dois ficam.
  peca_nao_saiu: "A peça ainda não saiu: registre a retirada ou a entrega (ou mova a OS para a etapa de entrega)",
  sem_custo_previsto: "Sem custo lançado e sem custo previsto para estimar: informe o custo da OS",
};

export function rotuloBloqueio(codigo: string): string {
  return ROTULO_BLOQUEIO[codigo] ?? codigo;
}

/**
 * Traduz a mensagem que `avancar_os_status` levanta quando o fechamento é
 * recusado: "A OS nao pode fechar ainda: custos_operacionais; pagamentos_pendentes."
 * Devolve `null` quando a mensagem não é dessa forma, para quem chama cair no
 * texto original em vez de inventar.
 */
export function traduzirBloqueios(mensagem: string): string | null {
  const m = /n[aã]o pode fechar ainda:\s*(.+?)\.?$/i.exec(mensagem.trim());
  if (!m) return null;
  return m[1]
    .split(";")
    .map((c) => rotuloBloqueio(c.trim()))
    .filter(Boolean)
    .join(" · ");
}

/**
 * As travas de ENTRAR em produção, em uma ou duas palavras (31/10/2026).
 *
 * O cartão mostrava "Nenhum pagamento registrado +2": o nome da primeira e um número
 * que obrigava a abrir a ficha para saber o resto. Agora diz tudo na mesma linha, no
 * tamanho que cabe: "Falta: pagamento · aceite da arte · arquivo final". O texto
 * completo de cada uma (e o como resolver) continua na ficha e para o leitor de tela.
 */
const NOME_CURTO_DA_TRAVA: Record<string, string> = {
  atendimento_nao_validado: "validação do gestor",
  sem_pagamento: "pagamento",
  arte_nao_aprovada: "aceite da arte",
  sem_arquivo_final: "arquivo final",
  material_insuficiente: "material",
  sem_responsavel: "responsável",
  margem_baixa: "aval do gestor",
  desconto_alto: "aval do gestor",
};

/** "pagamento · aceite da arte · arquivo final": sem repetir (margem e desconto são o mesmo aval). */
export function faltaEmPalavras(bloqueios: readonly { codigo: string; titulo: string }[]): string {
  const nomes = bloqueios.map((b) => NOME_CURTO_DA_TRAVA[b.codigo] ?? b.titulo);
  return [...new Set(nomes)].join(" · ");
}

/**
 * Os motivos de uma recusa de `avancar_os_status`: "A OS não pode avançar ainda: Arte ainda
 * não aprovada; Sem arquivo final de produção." vira ["Arte ainda não aprovada", "Sem arquivo
 * final de produção"]. `null` quando a mensagem não é dessa forma, para quem chama cair no
 * texto original em vez de inventar. (A recusa de FECHAR tem a sua: `traduzirBloqueios`.)
 */
export function itensDaRecusa(mensagem: string): string[] | null {
  const m = /n[aã]o pode avan[cç]ar ainda:\s*(.+?)\.?$/i.exec(mensagem.trim());
  if (!m) return null;
  const itens = m[1]
    .split(";")
    .map((c) => c.trim())
    .filter(Boolean);
  return itens.length > 0 ? itens : null;
}

/**
 * A OS ainda passa por máquina? Não, quando a etapa é a saída (pronta, entregue, concluída) ou fora do fluxo
 * (parada, cancelada): o mesmo corte da `fila_das_maquinas` no banco. Status desconhecido ou reserva sem OS
 * conta como sim: melhor mostrar a mais do que esconder.
 */
export function osPrecisaDeMaquina(status: string | null | undefined): boolean {
  const etapa = etapaDe(status);
  return etapa !== "saida" && etapa !== "fora_do_fluxo";
}

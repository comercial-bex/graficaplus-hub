/**
 * Histórico de versões do orçamento (17/11/2026): lê `orcamento_historico_de_versoes`, que devolve um array
 * da versão mais nova para a mais velha. Este arquivo normaliza o que vem do banco e escreve as frases da
 * tela em português simples. O contrato está em `docs/contrato-orcamentos-onda-1.md`.
 *
 * `[]` quer dizer "sem versões" e também "sem permissão para ver preço": a tela não distingue e usa texto
 * neutro. Função ausente ou erro de rede nunca vira estado vazio.
 *
 * Desde 16/12/2026 (migração 20261216100000) a aprovação de cada versão vem do registro `orcamento_aprovacoes`:
 * o banco devolve `aprovacao` (quando, por qual canal, quem, valor e observação), `criada_por` e, na versão que
 * nasceu de um pedido de nova aprovação, `pedido_de_nova_aprovacao`. Banco antigo, sem essas chaves, continua
 * lido pelas chaves de antes (`aprovada_em`, `autor`).
 */

export interface MudancaDaVersao {
  mudou: boolean;
  itens_novos: number;
  itens_tirados: number;
  itens_mudados: number;
  campos: string[];
  termos: string[];
  retrato_sem_itens: boolean;
}

export interface AprovacaoDaVersao {
  em: string | null;
  /** equipe, link_do_cliente ou nao_registrado. */
  canal: string;
  /** Quem da equipe registrou, com o nome do dia. */
  por: string | null;
  /** O nome que o cliente digitou no link. */
  cliente_nome: string | null;
  valor: number | null;
  observacao: string | null;
  carga_retroativa: boolean;
}

export interface PedidoDeNovaAprovacao {
  em: string | null;
  por: string | null;
  observacao: string | null;
  versao_de_origem: number | null;
  valor_aprovado_antes: number | null;
}

export interface VersaoDoHistorico {
  id: string;
  numero: number;
  status: string;
  criada_em: string | null;
  enviada_em: string | null;
  aprovada_em: string | null;
  autor: string | null;
  valor_total: number;
  qtd_itens: number;
  retroativa: boolean;
  e_a_aprovada: boolean;
  o_que_mudou: MudancaDaVersao | null;
  valor_anterior: number | null;
  /** Do banco novo; nulo no banco antigo. */
  criada_por: string | null;
  aprovacao: AprovacaoDaVersao | null;
  pedido_de_nova_aprovacao: PedidoDeNovaAprovacao | null;
  /** A linha da versão guarda a marca "aprovada", mas a aprovação daquele instante é de outra versão. */
  marca_de_aprovacao_sem_aprovacao: boolean;
}

export const TEXTO_SEM_VERSOES = "Ainda não há versões registradas para este orçamento.";
export const TEXTO_HISTORICO_INDISPONIVEL = "O histórico de versões ainda não está disponível.";
export const TEXTO_HISTORICO_FALHOU = "Não foi possível carregar o histórico de versões. Tente de novo.";
export const AUTOR_NAO_REGISTRADO = "Autor não registrado";

const num = (v: unknown, padrao = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : padrao;
};
const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v : null);
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const numeroOuNulo = (v: unknown): number | null => (v == null || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null);

function lerAprovacao(v: unknown): AprovacaoDaVersao | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const a = v as Record<string, unknown>;
  return {
    em: texto(a.em),
    canal: typeof a.canal === "string" ? a.canal : "nao_registrado",
    por: texto(a.por),
    cliente_nome: texto(a.cliente_nome),
    valor: numeroOuNulo(a.valor),
    observacao: texto(a.observacao),
    carga_retroativa: a.carga_retroativa === true,
  };
}

function lerPedido(v: unknown): PedidoDeNovaAprovacao | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const p = v as Record<string, unknown>;
  return {
    em: texto(p.em),
    por: texto(p.por),
    observacao: texto(p.observacao),
    versao_de_origem: numeroOuNulo(p.versao_de_origem),
    valor_aprovado_antes: numeroOuNulo(p.valor_aprovado_antes),
  };
}

function lerMudanca(v: unknown): MudancaDaVersao | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>;
  return {
    mudou: m.mudou === true,
    itens_novos: num(m.itens_novos),
    itens_tirados: num(m.itens_tirados),
    itens_mudados: num(m.itens_mudados),
    campos: lista(m.campos),
    termos: lista(m.termos),
    retrato_sem_itens: m.retrato_sem_itens === true,
  };
}

/** Lê a resposta do banco. Algo que não é lista é erro (devolve null), não "sem versões". */
export function lerHistorico(bruto: unknown): VersaoDoHistorico[] | null {
  if (!Array.isArray(bruto)) return null;
  const versoes: VersaoDoHistorico[] = [];
  for (const item of bruto) {
    if (!item || typeof item !== "object") continue;
    const v = item as Record<string, unknown>;
    if (typeof v.id !== "string") continue;
    versoes.push({
      id: v.id,
      numero: num(v.numero),
      status: typeof v.status === "string" ? v.status : "",
      criada_em: texto(v.criada_em),
      enviada_em: texto(v.enviada_em),
      aprovada_em: texto(v.aprovada_em),
      autor: texto(v.autor),
      valor_total: num(v.valor_total),
      qtd_itens: num(v.qtd_itens),
      retroativa: v.retroativa === true,
      e_a_aprovada: v.e_a_aprovada === true,
      o_que_mudou: lerMudanca(v.o_que_mudou),
      valor_anterior: v.valor_anterior == null ? null : num(v.valor_anterior),
      criada_por: texto(v.criada_por),
      aprovacao: lerAprovacao(v.aprovacao),
      pedido_de_nova_aprovacao: lerPedido(v.pedido_de_nova_aprovacao),
      marca_de_aprovacao_sem_aprovacao: v.marca_de_aprovacao_sem_aprovacao === true,
    });
  }
  return versoes;
}

type VersaoDoRotulo = Pick<VersaoDoHistorico, "status" | "e_a_aprovada"> &
  Partial<Pick<VersaoDoHistorico, "aprovacao" | "pedido_de_nova_aprovacao">>;

/**
 * O rótulo da versão. `maisRecente` diz se é a última versão do orçamento: só ela pode estar "aguardando
 * resposta"; uma versão de pedido que ficou para trás sem resposta diz isso.
 */
export function rotuloDaVersao(v: VersaoDoRotulo, opcoes: { maisRecente?: boolean } = {}): string {
  if (v.e_a_aprovada) return "Versão aprovada";
  if (v.aprovacao || v.status === "aprovada") return "Aprovada";
  if (v.pedido_de_nova_aprovacao) {
    return opcoes.maisRecente ? "Aguardando resposta do cliente" : "Nova aprovação pedida, sem resposta nesta versão";
  }
  if (v.status === "enviada") return "Enviada ao cliente";
  return v.status || "Versão";
}

export const TEXTO_MARCA_SEM_APROVACAO =
  "A marca de aprovação gravada nesta versão era de uma versão seguinte e foi desconsiderada em 16/12/2026.";

const brlDaLinha = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const quandoPadrao = (iso: string) => new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

/**
 * A linha do tempo da versão, em frases: quando foi pedida a nova aprovação e por quem, quando foi enviada,
 * quando foi aprovada, por qual caminho, por quem e por quanto. Banco antigo cai em "Aprovada em" e no autor.
 */
export function linhaDoTempoDaVersao(
  v: Pick<
    VersaoDoHistorico,
    "enviada_em" | "aprovada_em" | "autor" | "criada_por" | "aprovacao" | "pedido_de_nova_aprovacao" | "marca_de_aprovacao_sem_aprovacao"
  >,
  quando: (iso: string) => string = quandoPadrao,
  brl: (n: number) => string = brlDaLinha,
): string[] {
  const linhas: string[] = [];
  const bancoNovo = v.criada_por !== null || v.aprovacao !== null || v.pedido_de_nova_aprovacao !== null || v.marca_de_aprovacao_sem_aprovacao;

  const p = v.pedido_de_nova_aprovacao;
  if (p) {
    const origem = p.versao_de_origem != null ? `, a partir da versão ${p.versao_de_origem}` : "";
    const em = p.em ? ` em ${quando(p.em)}` : "";
    linhas.push(`Nova aprovação pedida por ${p.por ?? "alguém da equipe"}${em}${origem}.`);
    if (p.observacao) linhas.push(`Motivo: ${p.observacao}`);
  }

  if (v.enviada_em) {
    const por = !p && v.criada_por ? ` por ${v.criada_por}` : "";
    linhas.push(`Enviada ao cliente em ${quando(v.enviada_em)}${por}.`);
  }

  const a = v.aprovacao;
  if (a) {
    const em = a.em ? ` em ${quando(a.em)}` : "";
    if (a.canal === "link_do_cliente") {
      linhas.push(`Aprovada pelo cliente no link${em}${a.cliente_nome ? `, por ${a.cliente_nome}` : ""}.`);
    } else if (a.canal === "equipe") {
      linhas.push(`Aprovação registrada por ${a.por ?? "alguém da equipe"}${em}.`);
    } else {
      linhas.push(a.em ? `Aprovada${em}, sem registro de quem aprovou.` : "Aprovada, sem a data nem quem aprovou registrados.");
    }
    if (a.valor != null) linhas.push(`Valor aprovado: ${brl(a.valor)}.`);
    if (a.observacao) linhas.push(`Observação: ${a.observacao}`);
  } else if (!bancoNovo && v.aprovada_em) {
    linhas.push(`Aprovada em ${quando(v.aprovada_em)}.`);
  }

  if (v.marca_de_aprovacao_sem_aprovacao) linhas.push(TEXTO_MARCA_SEM_APROVACAO);
  if (!bancoNovo) linhas.push(autorDaVersao(v));
  return linhas;
}

export function autorDaVersao(v: Pick<VersaoDoHistorico, "autor">): string {
  return v.autor ?? AUTOR_NAO_REGISTRADO;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Frases do que mudou em relação à versão anterior. Versão 1 não tem anterior. */
export function frasesDoQueMudou(v: Pick<VersaoDoHistorico, "o_que_mudou" | "numero">): string[] {
  const m = v.o_que_mudou;
  if (!m) return v.numero <= 1 ? ["Primeira versão."] : [];
  if (!m.mudou) return ["Nada mudou em relação à versão anterior."];
  const f: string[] = [];
  if (m.itens_novos > 0) f.push(`${plural(m.itens_novos, "item novo", "itens novos")}.`);
  if (m.itens_tirados > 0) f.push(`${plural(m.itens_tirados, "item tirado", "itens tirados")}.`);
  if (m.itens_mudados > 0) f.push(`${plural(m.itens_mudados, "item mudado", "itens mudados")}.`);
  if (m.campos.length > 0) f.push(`Mudou: ${m.campos.join(", ")}.`);
  if (m.termos.length > 0) f.push(`Condições mudadas: ${m.termos.join(", ")}.`);
  if (m.retrato_sem_itens) f.push("Esta versão antiga não guardou a lista de itens, então a comparação dos itens não é possível.");
  return f.length > 0 ? f : ["Houve mudança em relação à versão anterior."];
}

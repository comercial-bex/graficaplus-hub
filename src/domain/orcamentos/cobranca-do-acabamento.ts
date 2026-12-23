/**
 * Cobrar o acabamento como uma linha do orçamento.
 *
 * Os acabamentos que têm preço (tabela `acabamentos`) já existem como produtos de serviço, que é
 * como a gráfica os cobra. Esta lista liga o acabamento ao produto de serviço e diz em que medida
 * ele é cobrado:
 *   - "perimetro": metros do contorno de cada peça × quantidade (bainha e ilhós correm ao redor);
 *   - "area": m² da peça × quantidade (laminação cobre a peça inteira);
 *   - "peca": uma por peça (bastão e corda).
 *
 * A quantidade calculada só ESCREVE a linha: depois de adicionada, é uma linha comum, e a equipe
 * muda a quantidade quando a peça leva bainha só em dois lados, por exemplo.
 */

export type MedidaCobrada = "perimetro" | "area" | "peca";

export type AcabamentoCobravel = {
  /** nome em `acabamentos.nome` */
  acabamento: string;
  /** nome em `produtos.nome` do serviço que cobra */
  servico: string;
  medida: MedidaCobrada;
};

export const ACABAMENTOS_COBRAVEIS: readonly AcabamentoCobravel[] = [
  {
    acabamento: "Bainha + ilhós",
    servico: "Acabamento de lona (bainha + ilhós)",
    medida: "perimetro",
  },
  { acabamento: "Só bainha", servico: "Bainha na lona", medida: "perimetro" },
  { acabamento: "Só ilhós", servico: "Ilhós na lona", medida: "perimetro" },
  { acabamento: "Bastão e corda", servico: "Bastão e corda", medida: "peca" },
  { acabamento: "Refile", servico: "Refile de lona", medida: "perimetro" },
  { acabamento: "Colagem da borda", servico: "Colagem da borda", medida: "perimetro" },
  { acabamento: "Laminação de adesivo", servico: "Laminação de adesivo", medida: "area" },
];

const chave = (n: string) => n.trim().toLowerCase();

export function acabamentoCobravel(nome: string): AcabamentoCobravel | null {
  return ACABAMENTOS_COBRAVEIS.find((a) => chave(a.acabamento) === chave(nome)) ?? null;
}

/**
 * O acabamento combinado é cobrado pelos dois serviços ativos, bainha e ilhós, como na tela do orçamento.
 * O serviço combinado está desativado e guardava um preço próprio: o pedido lido pela IA saía a R$ 12,00/m
 * e o digitado à mão a R$ 9,00/m.
 */
const ACABAMENTOS_COMBINADOS: Readonly<Record<string, readonly string[]>> = {
  "bainha + ilhós": ["Só bainha", "Só ilhós"],
};

/** Troca o combinado pelas partes que o cobram, sem repetir ("Bainha + ilhós" e "Só bainha" dão uma bainha só). */
export function partesDosAcabamentos(nomes: readonly string[]): string[] {
  return [...new Set(nomes.flatMap((n) => ACABAMENTOS_COMBINADOS[chave(n)] ?? [n]))];
}

const arred = (n: number, casas: number) => {
  const f = 10 ** casas;
  return Math.round((n + Number.EPSILON) * f) / f;
};

/**
 * Os campos da linha cobrada por área. Sem medida, o banco cobra no mínimo 1 unidade
 * (`tg_item_precificar_por_area`): 0,25 m² de laminação saíam R$ 28,00 com a tela dizendo R$ 7,00. Com largura,
 * altura e preço por m², preço e custo saem da área exata, no orçamento e na OS.
 */
export function camposDaLinhaPorArea(
  peca: { largura: number; altura: number; quantidade: number },
  precoM2: number,
) {
  return {
    unidade: "m2",
    quantidade: Number(peca.quantidade) > 0 ? Number(peca.quantidade) : 1,
    largura: Number(peca.largura),
    altura: Number(peca.altura),
    preco_m2: precoM2,
  };
}

/** Quais lados da peça levam bainha e ilhós. */
export type LadosDaBainha = "contorno" | "maiores" | "menores";

export const OPCOES_DE_LADOS: readonly { chave: LadosDaBainha; titulo: string; detalhe: string }[] =
  [
    { chave: "contorno", titulo: "Contorno todo", detalhe: "os 4 lados" },
    { chave: "maiores", titulo: "Só os 2 lados maiores", detalhe: "os lados compridos" },
    { chave: "menores", titulo: "Só os 2 lados menores", detalhe: "em cima e embaixo, na largura" },
  ];

/**
 * O lado que sugerimos: banner leva bainha (e o bastão) em cima e embaixo, nos lados menores;
 * lona de fachada e o resto levam o contorno todo, que é o que segura o ilhós e a ventania.
 * É só o ponto de partida: a escolha é da equipe.
 */
export function ladosSugeridos(nomeDoProduto: string | null | undefined): LadosDaBainha {
  return /banner/i.test(nomeDoProduto ?? "") ? "menores" : "contorno";
}

/**
 * Marcador de "nenhum acabamento": a pessoa desmarcou, e a tela não sugere outro no lugar
 * (antes sempre ficava um marcado: o padrão do produto, ou o primeiro).
 */
export const NENHUM_ACABAMENTO = "__nenhum__";

/**
 * Toque numa opção de escolha: se ela já era a marcada, desmarca (volta `null`); senão, marca.
 * Cobrar acabamento ou mão de obra à parte é opcional, e o cliente pode não contratar nada.
 */
export function alternarEscolha<T>(marcado: T | null, tocado: T): T | null {
  return marcado === tocado ? null : tocado;
}

/**
 * Quanto cobrar (m ou m²) para a peça e a quantidade; 0 sem medida.
 * Em acabamento cobrado pelo contorno, `lados` nulo (nenhum lado marcado) não cobra nada.
 */
export function quantidadeDoAcabamento(
  medida: MedidaCobrada,
  peca: { largura: number; altura: number; quantidade: number },
  lados: LadosDaBainha | null = "contorno",
): number {
  const l = Number(peca.largura);
  const a = Number(peca.altura);
  const qtd = Number(peca.quantidade) > 0 ? Number(peca.quantidade) : 1;
  if (medida === "peca") return qtd;
  if (!(l > 0) || !(a > 0)) return 0;
  if (medida === "area") return arred(l * a * qtd, 3);
  if (lados === null) return 0;
  const metros =
    lados === "maiores"
      ? 2 * Math.max(l, a)
      : lados === "menores"
        ? 2 * Math.min(l, a)
        : 2 * (l + a);
  return arred(metros * qtd, 2);
}

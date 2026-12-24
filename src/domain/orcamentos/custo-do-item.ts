import {
  areaDaPeca,
  custoDaPecaPorArea,
  custoM2Implicito,
  ehUnidadeDeArea,
  temDimensoes,
  type ItemDimensionado,
} from "@/domain/orcamentos/area";

/**
 * O custo do item do orçamento, como o banco vai gravar (07/12/2026).
 *
 * Trocar a medida ou o produto não refazia o custo: o gatilho só preenchia custo zero, o vendedor não
 * envia custo na edição, e quem vê custo reenviava o custo por m² antigo. A margem mostrada ficava
 * maior que a real. Agora o gatilho `tg_orcamento_item_custo_do_produto` guarda a origem do custo
 * (`custo_origem`) e refaz a conta; estas funções puras só espelham o gatilho para a tela mostrar o
 * mesmo número. Quem grava é o banco.
 */

export type OrigemDoCusto = "produto" | "manual" | "motor" | "calculado";

/** O que a pessoa fez no custo nesta edição: digitou, aplicou a calculadora ou pediu o do cadastro. */
export type CustoDigitado = "manual" | "motor" | "produto" | null;

/** O item como está gravado, guardado ao abrir a edição. */
export type ItemGravado = {
  produtoId: string | null;
  largura: number | null;
  altura: number | null;
  areaMinima: number | null;
  custo: number;
  origem: OrigemDoCusto | null;
};

const ORIGENS: readonly string[] = ["produto", "manual", "motor", "calculado"];

export function origemDoCusto(valor: unknown): OrigemDoCusto | null {
  return typeof valor === "string" && ORIGENS.includes(valor) ? (valor as OrigemDoCusto) : null;
}

const centavos = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

/** O custo de UMA peça pelo cadastro do produto, ou nulo quando o produto não tem custo. */
export function custoDaPecaPeloCadastro(a: {
  custoMedio: number | string | null | undefined;
  unidadeDoProduto?: string | null;
  unidadeDoItem?: string | null;
  temPrecoM2: boolean;
  largura: number | null;
  altura: number | null;
  areaMinima: number | null;
  /** Material que é um por peça, qualquer que seja a área (bastão e corda). */
  materialPorPeca?: number;
}): number | null {
  const custo = Number(a.custoMedio ?? 0);
  if (!(custo > 0)) return null;
  const medida = { largura: a.largura, altura: a.altura };
  const porArea =
    temDimensoes(medida) && (a.temPrecoM2 || ehUnidadeDeArea(a.unidadeDoProduto) || ehUnidadeDeArea(a.unidadeDoItem));
  if (!porArea) return centavos(custo);
  const kit = Math.min(a.materialPorPeca ?? 0, custo);
  if (!(kit > 0)) return custoDaPecaPorArea(medida, custo, a.areaMinima);
  return centavos((custo - kit) * areaDaPeca(medida, a.areaMinima) + kit);
}

type Situacao = {
  editando: boolean;
  /** Orçamento aprovado, convertido ou com OS: o banco nunca recalcula o custo. */
  congelado: boolean;
  digitado: CustoDigitado;
  origemGravada: OrigemDoCusto | null;
  produtoMudou: boolean;
  medidaMudou: boolean;
  /** Custo de uma peça pelo cadastro (`custoDaPecaPeloCadastro`). */
  custoDoProduto: number | null;
  custoGravado?: number;
};

/** O banco vai gravar o custo do cadastro do produto? */
export function custoSegueOProduto(s: Situacao): boolean {
  if (s.congelado || s.digitado === "manual" || s.digitado === "motor") return false;
  if (!((s.custoDoProduto ?? 0) > 0)) return false;
  if (s.digitado === "produto" || !s.editando || s.produtoMudou) return true;
  if (s.origemGravada === "calculado") return false;
  if (s.medidaMudou) return s.origemGravada !== "manual" && s.origemGravada !== "motor";
  return s.custoGravado === 0 && s.origemGravada !== "manual";
}

/**
 * O custo de uma peça que o banco vai gravar quando a pessoa não digitou nada. Nulo = vale o que está
 * no formulário (digitado, calculadora, ou item novo sem custo de cadastro).
 */
export function custoQueOBancoVaiGravar(
  s: Situacao & {
    /** O banco trata o item como vendido por área (preço por m² ou unidade m²). */
    porArea: boolean;
    medida: { largura: number | null; altura: number | null };
    gravado: ItemGravado | null;
  },
): number | null {
  if (s.digitado === "manual" || s.digitado === "motor") return null;
  const custoGravado = s.gravado?.custo;
  if (custoSegueOProduto({ ...s, custoGravado })) return s.custoDoProduto;
  if (!s.editando || !s.gravado) return null;
  if (s.congelado) return s.gravado.custo;
  // Produto novo sem custo (ou item livre): o custo era do produto anterior.
  if (s.produtoMudou) return 0;
  if (s.origemGravada === "calculado" || !s.medidaMudou) return s.gravado.custo;
  // Digitado, ou sem custo de cadastro: mantém o custo por m² e acompanha a área.
  const areaAntes = areaDaPeca(s.gravado, s.gravado.areaMinima);
  if (!s.porArea || !(areaAntes > 0)) return s.gravado.custo;
  return centavos((s.gravado.custo * areaDaPeca(s.medida, s.gravado.areaMinima)) / areaAntes);
}

/** A origem que o item vai ter depois de salvar, para o texto embaixo do campo de custo. */
export function origemQueVaiFicar(s: Situacao): OrigemDoCusto | null {
  if (s.editando && !s.congelado && !s.produtoMudou && s.origemGravada === "calculado") return "calculado";
  if (s.digitado === "manual" || s.digitado === "motor") return s.digitado;
  if (custoSegueOProduto(s)) return "produto";
  if (!s.editando || (!s.congelado && s.produtoMudou)) return null;
  return s.origemGravada;
}

/** Quando oferecer o botão "Usar o custo do produto". */
export function podeUsarCustoDoProduto(s: {
  congelado: boolean;
  origem: OrigemDoCusto | null;
  custoDoProduto: number | null;
}): boolean {
  return !s.congelado && s.origem !== "produto" && s.origem !== "calculado" && (s.custoDoProduto ?? 0) > 0;
}

export function rotuloDaOrigemDoCusto(origem: OrigemDoCusto | null | undefined): string {
  switch (origem) {
    case "produto":
      return "Custo do cadastro do produto";
    case "manual":
      return "Custo digitado";
    case "motor":
      return "Custo da calculadora";
    case "calculado":
      return "Custo calculado em outra tela";
    default:
      return "Origem do custo não registrada";
  }
}

const paraNumero = (texto: string) => {
  const n = Number(String(texto).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

/** O item como está gravado, a partir da linha da view (só a financeira traz custo e origem). */
export function itemGravadoDe(
  linha: { produto_id?: string | null; custo_unitario?: number | string | null; custo_origem?: unknown },
  dimensoes: ItemDimensionado,
  areaMinima: number | null,
): ItemGravado {
  const medido = temDimensoes(dimensoes);
  return {
    produtoId: linha.produto_id ?? null,
    largura: medido ? (dimensoes.largura ?? null) : null,
    altura: medido ? (dimensoes.altura ?? null) : null,
    areaMinima,
    custo: Number(linha.custo_unitario ?? 0),
    origem: origemDoCusto(linha.custo_origem),
  };
}

type FormDoCusto = {
  produto_id: string | null;
  unidade: string;
  area_minima: number | null;
  custo_unitario: string;
  custo_m2: string;
  custo_digitado: CustoDigitado;
};

/** Tudo o que o campo de custo do formulário mostra. */
export function contaDoCustoDoItem(a: {
  form: FormDoCusto;
  gravado: ItemGravado | null;
  orcamento: { status?: string | null; os_id?: string | null } | null | undefined;
  produto: { custo_medio?: number | string | null; unidade?: string | null; area_minima_cobrada?: number | null } | null;
  dimensoes: ItemDimensionado;
  precoM2: number;
  materialPorPeca?: number;
}) {
  const { form, gravado, produto, dimensoes } = a;
  const porArea = temDimensoes(dimensoes);
  const medida = {
    largura: porArea ? (dimensoes.largura ?? null) : null,
    altura: porArea ? (dimensoes.altura ?? null) : null,
  };
  // O Salvar não envia a área mínima: na edição o banco continua com a do item (sem ela, a do produto).
  const areaMinima = gravado?.areaMinima ?? form.area_minima ?? produto?.area_minima_cobrada ?? null;
  const custoDoProduto = custoDaPecaPeloCadastro({
    custoMedio: produto?.custo_medio,
    unidadeDoProduto: produto?.unidade,
    unidadeDoItem: form.unidade,
    temPrecoM2: a.precoM2 > 0,
    ...medida,
    areaMinima,
    materialPorPeca: a.materialPorPeca,
  });
  const status = a.orcamento?.status;
  const situacao = {
    editando: !!gravado,
    congelado: status === "aprovado" || status === "convertido" || !!a.orcamento?.os_id,
    digitado: form.custo_digitado,
    origemGravada: gravado?.origem ?? null,
    produtoMudou: !!gravado && gravado.produtoId !== form.produto_id,
    medidaMudou: !!gravado && (gravado.largura !== medida.largura || gravado.altura !== medida.altura),
    custoDoProduto,
    custoGravado: gravado?.custo,
  };
  const doBanco = custoQueOBancoVaiGravar({
    ...situacao,
    porArea: porArea && (a.precoM2 > 0 || ehUnidadeDeArea(produto?.unidade) || ehUnidadeDeArea(form.unidade)),
    medida,
    // Como no banco: item sem área mínima própria usa a do produto também na área antiga.
    gravado: gravado && { ...gravado, areaMinima },
  });
  const unitario =
    doBanco ??
    (porArea && form.custo_m2.trim() !== ""
      ? custoDaPecaPorArea(dimensoes, paraNumero(form.custo_m2), form.area_minima)
      : paraNumero(form.custo_unitario));
  let noCampo: string;
  if (doBanco !== null) {
    const m2 =
      custoSegueOProduto(situacao) && ehUnidadeDeArea(produto?.unidade) && !((a.materialPorPeca ?? 0) > 0)
        ? produto?.custo_medio
        : custoM2Implicito(dimensoes, doBanco, areaMinima);
    noCampo = porArea ? String(m2 ?? "") : String(doBanco);
  } else if (porArea) {
    noCampo =
      form.custo_m2.trim() !== ""
        ? form.custo_m2
        : String(custoM2Implicito(dimensoes, paraNumero(form.custo_unitario), form.area_minima) ?? "");
  } else {
    noCampo = form.custo_unitario;
  }
  const origem = origemQueVaiFicar(situacao);
  return {
    porArea,
    unitario,
    noCampo,
    origem,
    mostrarOrigem: !!(form.produto_id || gravado || form.custo_digitado),
    podeUsarDoProduto:
      !!form.produto_id && podeUsarCustoDoProduto({ congelado: situacao.congelado, origem, custoDoProduto }),
    // Item que já era do cadastro: o botão só desfaz o que foi digitado agora.
    aoUsarDoProduto: (gravado?.origem === "produto" && !situacao.produtoMudou ? null : "produto") as CustoDigitado,
  };
}

/**
 * Na edição, custo só vai quando quem vê custo mexeu nele (07/12/2026). Reenviar o número que já
 * estava impedia o banco de refazer a conta quando a medida ou o produto mudavam. `parametros` e
 * `origem_calculo` só vão com a calculadora: o formulário não carrega os gravados, e mandar vazio
 * apagava a memória do cálculo e o vínculo da peça 3D.
 */
export function camposDoCustoNaEdicao(
  form: {
    custo_digitado: CustoDigitado;
    custo_previsto: number | null;
    margem_prevista: number | null;
    parametros: Record<string, unknown> | null;
  },
  custoDaPeca: number,
  veCusto: boolean,
): Record<string, unknown> {
  if (!veCusto || !form.custo_digitado) return {};
  if (form.custo_digitado === "produto") return { custo_origem: "produto" };
  const campos = {
    custo_unitario: custoDaPeca,
    custo_origem: form.custo_digitado,
    custo_previsto: 0,
    margem_prevista: null,
  };
  if (form.custo_digitado === "manual") return campos;
  return {
    ...campos,
    custo_previsto: form.custo_previsto ?? 0,
    margem_prevista: form.margem_prevista,
    parametros: form.parametros ?? {},
    origem_calculo: "motor",
  };
}

/** Item novo de produto sem custo digitado vai sem custo: o banco calcula pelo cadastro. */
export function camposDoCustoNoItemNovo(
  form: { custo_digitado: CustoDigitado; produto_id: string | null; origem_calculo: string },
  custoDaPeca: number,
): Record<string, unknown> {
  const campos: Record<string, unknown> = { origem_calculo: form.origem_calculo };
  if (form.custo_digitado === "produto") campos.custo_origem = "produto";
  else if (form.custo_digitado) Object.assign(campos, { custo_unitario: custoDaPeca, custo_origem: form.custo_digitado });
  else if (!form.produto_id) campos.custo_unitario = custoDaPeca;
  return campos;
}

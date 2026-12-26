import { calcMargem } from "@/lib/produtos-catalogo";
import { margemDoItem } from "@/domain/orcamentos/margem-de-producao";

/**
 * Margem do produto no cadastro (24/12/2026): a lista e a pasta usavam só o material e diziam 87% num adesivo que
 * deixa 62%. Agora vale o custo de produção do banco, com imposto e cartão, o mesmo do preço mínimo e do orçamento.
 */
export type CustoDeProducao = { custo: number; taxa: number };

export function lerCustosDeProducao(linhas: unknown): Map<string, CustoDeProducao> {
  const mapa = new Map<string, CustoDeProducao>();
  if (!Array.isArray(linhas)) return mapa;
  for (const l of linhas as Array<Record<string, unknown>>) {
    const custo = Number(l.custo_producao);
    const taxa = Number(l.taxa ?? 0);
    if (Number.isFinite(custo) && custo > 0) mapa.set(String(l.produto_id), { custo, taxa: Number.isFinite(taxa) ? taxa : 0 });
  }
  return mapa;
}

export type ContaDoCadastro = {
  /** Custo usado na margem. */
  custo: number;
  taxa: number;
  margem: number | null;
  /** Menor preço que cumpre a margem mínima, já com imposto e cartão. */
  piso: number | null;
  /** Falso: sem custo de produção, a conta é só do material. */
  completa: boolean;
};

/**
 * `materialNaTela` é o custo digitado no formulário e `materialNoBanco` o que gerou o custo de produção: a diferença
 * entre os dois acompanha a digitação sem esperar o Salvar.
 */
export function contaDoCadastro(a: {
  producao: CustoDeProducao | null | undefined;
  materialNaTela: number;
  materialNoBanco: number;
  preco: number;
  margemMinima: number;
}): ContaDoCadastro {
  const completa = !!a.producao;
  const custo = a.producao ? Math.max(a.producao.custo + a.materialNaTela - a.materialNoBanco, 0) : a.materialNaTela;
  const taxa = a.producao?.taxa ?? 0;
  const margem = completa ? margemDoItem(a.preco, custo, taxa) : calcMargem(custo, a.preco);
  const sobra = 1 - a.margemMinima / 100 - taxa;
  const piso = custo > 0 && a.margemMinima > 0 && sobra > 0.0001 ? Math.ceil((custo / sobra) * 100 - 1e-6) / 100 : null;
  return { custo, taxa, margem, piso, completa };
}

/** "1.234,56", "48,50" e "48.50" da planilha viram número; o que não é número vira nulo, nunca zero calado. */
export function numeroDaPlanilha(texto: string | null | undefined): number | null {
  const t = String(texto ?? "").replace(/R\$|\s/g, "");
  if (!t) return null;
  // "1.000" sem vírgula é mil, e não um.
  const brasileiro = t.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(t);
  const n = Number(brasileiro ? t.replace(/\./g, "").replace(",", ".") : t);
  return Number.isFinite(n) ? n : null;
}

/** Código da cópia, livre no catálogo: duplicar duas vezes o mesmo produto repetia o SKU e o banco recusava. */
export function skuDaCopia(sku: string | null | undefined, emUso: Array<string | null | undefined>): string {
  const base = (sku ?? "").trim();
  if (!base) return "";
  const usados = new Set(emUso.map((s) => (s ?? "").trim().toUpperCase()));
  let n = 1;
  let novo = `${base}-COPIA`;
  while (usados.has(novo.toUpperCase())) novo = `${base}-COPIA${++n}`;
  return novo;
}

/**
 * Margem do orçamento e do item pelo custo de PRODUÇÃO (23/12/2026).
 *
 * `custo_unitario` do item e `custo_estimado` do orçamento guardam só o material: a margem tirada deles dizia 87% num
 * adesivo que deixa 62%. O custo que decide preço mínimo e desconto é o de produção (material, máquina, mão de obra,
 * rateio, perdas e ocupação), e imposto e cartão saem do preço. Quem calcula é o banco (`desconto_avaliar` e
 * `custo_de_producao_do_produto`); aqui só se monta o que a tela mostra, com a mesma regra de `desconto_avaliar`.
 */

export type MargemDoOrcamento = {
  custo: number;
  margem: number | null;
  /** Falso: algum item não tem custo. O custo é só o material conhecido, e não há margem para mostrar. */
  completa: boolean;
};

export function margemDoOrcamento(
  total: number,
  custoSoMaterial: number,
  situacao: { custo?: number | null; taxa?: number } | null | undefined,
): MargemDoOrcamento {
  const completa = situacao?.custo != null;
  const custo = completa ? Number(situacao!.custo) : custoSoMaterial;
  const taxa = completa ? (situacao!.taxa ?? 0) : 0;
  return { custo, margem: completa && total > 0 ? (1 - taxa - custo / total) * 100 : null, completa };
}

export type CustoDeProducaoDoProduto = {
  custo_producao: number;
  taxa: number;
  /** Parte do custo que é uma por peça, qualquer que seja a área (bastão e corda do banner). */
  custo_por_peca?: number;
  /** O mesmo kit, só o material: é o que entra no custo do item. */
  material_por_peca?: number;
};

export function lerCustoDeProducao(cru: unknown): CustoDeProducaoDoProduto | null {
  if (!cru || typeof cru !== "object") return null;
  const r = cru as Record<string, unknown>;
  const custo = Number(r.custo_producao);
  const taxa = Number(r.taxa ?? 0);
  if (!Number.isFinite(custo) || !(custo > 0)) return null;
  const kit = Number(r.custo_por_peca ?? 0);
  const material = Number(r.material_por_peca ?? 0);
  return {
    custo_producao: custo,
    taxa: Number.isFinite(taxa) ? taxa : 0,
    ...(kit > 0 ? { custo_por_peca: kit } : {}),
    ...(material > 0 ? { material_por_peca: material } : {}),
  };
}

/**
 * Custo de UMA peça para a margem do item. Custo já calculado inteiro (3D, troféu, calculadora) vale como está;
 * custo digitado só vale quando passa do custo de produção do cadastro.
 */
export function custoDaPecaParaMargem(a: {
  custoUnitario: number;
  origem: string | null;
  producao: CustoDeProducaoDoProduto | null;
  /** m² cobrados por peça, só quando o PRODUTO é vendido por m². */
  areaPorPeca: number | null;
}): number {
  if (a.origem === "motor" || a.origem === "calculado" || !a.producao) return a.custoUnitario;
  const area = a.areaPorPeca != null && a.areaPorPeca > 0 ? a.areaPorPeca : 1;
  const kit = a.producao.custo_por_peca ?? 0;
  return Math.max((a.producao.custo_producao - kit) * area + kit, a.custoUnitario);
}

/** Margem de uma peça depois de imposto e cartão, em por cento. */
export function margemDoItem(preco: number, custo: number, taxa: number): number | null {
  return preco > 0 ? (1 - taxa - custo / preco) * 100 : null;
}

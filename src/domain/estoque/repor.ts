/** O material abaixo do mínimo e o pedido que o repõe. A lista vem de `materiais_abaixo_do_minimo()`. */
export type MaterialParaRepor = {
  material_id: string;
  material: string;
  unidade: string;
  estoque: number;
  minimo: number;
  /** Quanto já está em rascunho ou a caminho. */
  em_pedido: number;
  /** Até o máximo do cadastro (sem máximo, o dobro do mínimo), menos o que já foi pedido. */
  sugerido: number;
  /** Nulo para quem não vê custo. */
  ultimo_custo: number | null;
  fornecedor: string | null;
  fornecedor_id: string | null;
};

/** Um pedido novo que já abre preenchido; a pessoa confere antes de registrar. */
export type PedidoInicial = {
  fornecedor: string;
  itens: { material_id: string; quantidade: number; custo_unitario: number | null }[];
};

export function porFornecedor(
  lista: MaterialParaRepor[],
): { fornecedor: string | null; materiais: MaterialParaRepor[] }[] {
  const grupos = new Map<string, { fornecedor: string | null; materiais: MaterialParaRepor[] }>();
  for (const m of lista) {
    const chave = m.fornecedor_id ?? m.fornecedor ?? "";
    const g = grupos.get(chave) ?? { fornecedor: m.fornecedor, materiais: [] };
    g.materiais.push(m);
    grupos.set(chave, g);
  }
  // Sem fornecedor vai para o fim: é o que ainda precisa de decisão.
  return [...grupos.values()].sort(
    (a, b) => Number(a.fornecedor === null) - Number(b.fornecedor === null),
  );
}

/** Só o que ainda não foi pedido entra. */
export function pedidoParaRepor(materiais: MaterialParaRepor[]): PedidoInicial {
  return {
    fornecedor: materiais.find((m) => m.fornecedor)?.fornecedor ?? "",
    itens: materiais
      .filter((m) => m.sugerido > 0)
      .map((m) => ({
        material_id: m.material_id,
        quantidade: m.sugerido,
        custo_unitario: m.ultimo_custo || null,
      })),
  };
}

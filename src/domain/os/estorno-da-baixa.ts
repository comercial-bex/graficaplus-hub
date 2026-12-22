/** Estorno da baixa de material da OS (22/12/2026). Quem valida e grava é `estornar_baixa_estoque_os`, uma saída por vez. */

export type MovimentoDeEstoque = {
  id: string;
  tipo: string;
  origem: string | null;
  movimentacao_origem_id: string | null;
};

/** As saídas da baixa da OS que ainda não voltaram ao estoque. */
export function saidasParaEstornar<T extends MovimentoDeEstoque>(movimentos: readonly T[]): T[] {
  const estornadas = new Set(
    movimentos
      .filter((m) => m.tipo === "entrada" && m.movimentacao_origem_id)
      .map((m) => m.movimentacao_origem_id),
  );
  return movimentos.filter(
    (m) => m.tipo === "saida" && m.origem === "baixa_os" && !estornadas.has(m.id),
  );
}

/** O que acontece depois, dito antes de confirmar. */
export function depoisDoEstorno(todas: boolean, osEncerrada: boolean): string {
  if (osEncerrada)
    return "O material volta ao estoque e o custo dele sai desta OS. A OS está encerrada: ela não recebe uma nova baixa.";
  return todas
    ? "O material volta ao estoque e o custo dele sai da OS. Depois você pode baixar de novo com a quantidade certa."
    : "Só o que você marcou volta ao estoque. Para poder baixar de novo, é preciso estornar todos os materiais.";
}

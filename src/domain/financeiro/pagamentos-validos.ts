/**
 * O estorno não muda o pagamento original (continua "pago"): grava uma linha negativa, "cancelado", apontando
 * para ele. Quem soma o que foi recebido precisa tirar o par, senão o dinheiro devolvido continua contando.
 */
export type PagamentoComEstorno = {
  id: string;
  status: string | null;
  valor: number | string | null;
  pagamento_estornado_id?: string | null;
};

export function idsEstornados(pagamentos: ReadonlyArray<PagamentoComEstorno>): Set<string> {
  return new Set(
    pagamentos.flatMap((p) => (p.pagamento_estornado_id ? [p.pagamento_estornado_id] : [])),
  );
}

export function situacaoDoEstorno(
  p: PagamentoComEstorno,
  estornados: Set<string>,
): "linha_de_estorno" | "estornado" | null {
  if (p.pagamento_estornado_id) return "linha_de_estorno";
  return estornados.has(p.id) ? "estornado" : null;
}

export function totalRecebido(pagamentos: ReadonlyArray<PagamentoComEstorno>): number {
  const estornados = idsEstornados(pagamentos);
  return pagamentos
    .filter((p) => p.status === "pago" && !situacaoDoEstorno(p, estornados))
    .reduce((soma, p) => soma + Number(p.valor || 0), 0);
}

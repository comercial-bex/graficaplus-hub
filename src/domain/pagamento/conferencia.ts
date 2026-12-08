import { dataBr } from "@/domain/financeiro/selecao-de-contas";

/** O que `comprovantes_para_conferir` devolve. Sem rede aqui: só tipos e a frase da situação. */
export type ComprovanteNaConferencia = {
  id: string;
  nome: string;
  origem: "cliente" | "equipe";
  created_at: string;
  conferido_em: string | null;
  conferido_por_nome: string | null;
};

export type GrupoDeConferencia = {
  orcamento_id: string;
  numero: number | null;
  cliente: string | null;
  os_numero: number | null;
  pix_marcado: { valor?: number | string; em?: string } | null;
  pagamento_registrado: boolean;
  /** Nulo para quem não vê o financeiro: sabe que há pagamento, não quanto. */
  pagamentos: { valor: number; data: string | null; forma: string | null }[] | null;
  comprovantes: ComprovanteNaConferencia[];
};

const FORMAS: Record<string, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao: "Cartão",
  boleto: "Boleto",
  transferencia: "Transferência",
};

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function situacaoDoPagamento(
  g: Pick<GrupoDeConferencia, "pagamentos" | "pagamento_registrado" | "pix_marcado">,
): { tipo: "registrado" | "so_marcado" | "nenhum"; texto: string } {
  if (g.pagamentos?.length) {
    const lista = g.pagamentos
      .map((p) => {
        const quando = p.data ? ` em ${dataBr(p.data)}` : "";
        const como = p.forma ? ` (${FORMAS[p.forma] ?? p.forma})` : "";
        return `${brl(Number(p.valor))}${quando}${como}`;
      })
      .join("; ");
    return { tipo: "registrado", texto: `Pagamento já registrado: ${lista}.` };
  }
  if (g.pagamento_registrado) return { tipo: "registrado", texto: "Pagamento já registrado." };
  const marcado = Number(g.pix_marcado?.valor ?? 0);
  if (marcado > 0) {
    return {
      tipo: "so_marcado",
      texto: `Pix de ${brl(marcado)} marcado como recebido, mas sem pagamento lançado.`,
    };
  }
  return { tipo: "nenhum", texto: "Nenhum pagamento registrado para este orçamento." };
}

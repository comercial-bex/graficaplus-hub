/** O que a função `situacao_do_saldo_da_os` devolve. Valores vêm nulos para quem não pode vê-los. */
export type PedidoDeLiberacao = {
  id: string;
  status: "solicitada" | "aprovada" | "recusada";
  motivo: string;
  solicitante: string | null;
  solicitado_em: string;
  saldo: number | null;
  autorizador: string | null;
  decidido_em: string | null;
  justificativa: string | null;
};

export type SituacaoDoSaldo = {
  numero: number;
  cliente: string | null;
  finalidade: string;
  status_os: string;
  ve_valores: boolean;
  pode_decidir: boolean;
  tem_saldo: boolean;
  liberado: boolean;
  total: number | null;
  recebido: number | null;
  saldo: number | null;
  vencimento: string | null;
  vencido_do_cliente: number | null;
  pagamentos: { valor: number; data: string | null; status: string; estorno: boolean }[] | null;
  pedidos: PedidoDeLiberacao[];
};

export const motivoValido = (texto: string) => texto.trim().length >= 10;

const ENCERRADA = ["concluido", "faturado"];

export function resumoDoSaldo(s: SituacaoDoSaldo) {
  const encerrada = ENCERRADA.includes(s.status_os);
  const pendente = s.pedidos.find((p) => p.status === "solicitada") ?? null;
  const aberta = !encerrada && s.status_os !== "cancelado";
  return {
    mostrar:
      s.finalidade === "venda" &&
      s.status_os !== "cancelado" &&
      (s.tem_saldo || s.pedidos.length > 0),
    pendente: aberta ? pendente : null,
    podePedir: aberta && s.tem_saldo && !s.liberado && !pendente,
    titulo: !s.tem_saldo
      ? "Saldo quitado"
      : encerrada
        ? "Saldo em aberto: pendência com o Financeiro"
        : s.liberado
          ? "Entrega liberada com saldo em aberto"
          : "Saldo em aberto",
  };
}

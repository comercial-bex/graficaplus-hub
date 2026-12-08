import { diasEntre } from "../orcamentos/fila-sem-os";

/**
 * Fila das parcelas vencidas, montada da mesma resposta de `contas_a_receber`: quem diz se a parcela
 * está atrasada é o banco (`atrasada`); aqui só se conta os dias e se ordena, a mais antiga primeiro.
 */

export type ParcelaDaFila = {
  vencimento: string | null;
  valor: number;
  status: string;
  atrasada: boolean;
};

export function parcelasVencidas<P extends ParcelaDaFila, C extends { parcelas: readonly P[] }>(
  contas: readonly C[],
  hoje: string,
): Array<{ conta: C; parcela: P; dias: number }> {
  return contas
    .flatMap((conta) =>
      conta.parcelas
        .filter((p) => p.atrasada && p.status !== "paga" && !!p.vencimento)
        .map((parcela) => ({
          conta,
          parcela,
          dias: diasEntre(parcela.vencimento as string, hoje),
        })),
    )
    .sort((a, b) => b.dias - a.dias || b.parcela.valor - a.parcela.valor);
}

export const fraseDoAtraso = (dias: number) =>
  dias === 1 ? "1 dia de atraso" : `${dias} dias de atraso`;

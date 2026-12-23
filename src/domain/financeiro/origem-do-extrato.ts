/**
 * De onde veio (ou para onde foi) o dinheiro de uma linha do extrato que não tem pagamento nem conta ligada
 * (23/12/2026). A lista é a mesma do CHECK `caixa_movimentos_motivo_extrato_check`, na migração 20261223100000.
 *
 * Os motivos "já registrada" tiram a linha da soma do Fluxo de caixa: é o mesmo dinheiro de um pagamento ou de uma
 * conta (cartão que junta várias vendas, por exemplo) e contaria duas vezes.
 */
export type MotivoDoExtrato = { valor: string; rotulo: string };

const ENTRADA: MotivoDoExtrato[] = [
  { valor: "venda_ja_registrada", rotulo: "Venda já registrada (não soma)" },
  { valor: "venda_fora_do_sistema", rotulo: "Venda sem OS no sistema" },
  { valor: "aporte_do_socio", rotulo: "Dinheiro do sócio" },
  { valor: "emprestimo", rotulo: "Empréstimo" },
  { valor: "devolucao", rotulo: "Devolução" },
  { valor: "rendimento", rotulo: "Rendimento" },
  { valor: "transferencia", rotulo: "Transferência entre contas" },
  { valor: "outro", rotulo: "Outro" },
];
const SAIDA: MotivoDoExtrato[] = [
  { valor: "conta_ja_registrada", rotulo: "Conta já registrada (não soma)" },
  { valor: "compra_sem_conta", rotulo: "Compra sem conta a pagar" },
  { valor: "despesa_sem_conta", rotulo: "Despesa sem conta a pagar" },
  { valor: "retirada_do_socio", rotulo: "Retirada do sócio" },
  { valor: "emprestimo", rotulo: "Empréstimo" },
  { valor: "tarifa", rotulo: "Tarifa do banco" },
  { valor: "imposto", rotulo: "Imposto" },
  { valor: "devolucao", rotulo: "Devolução a cliente" },
  { valor: "transferencia", rotulo: "Transferência entre contas" },
  { valor: "outro", rotulo: "Outro" },
];

export const motivosDaLinha = (tipo: string): MotivoDoExtrato[] => (tipo === "entrada" ? ENTRADA : SAIDA);

export interface MovimentoDoCaixa {
  origem: string;
  tipo: string;
  valor: number | string;
  pagamento_id: string | null;
  conta_pagar_id: string | null;
  motivo_extrato?: string | null;
}

/** Linha do extrato que ninguém ligou a um registro: é a que pode receber um motivo. */
export const recebeMotivo = (m: MovimentoDoCaixa) =>
  m.origem === "extrato" && !m.pagamento_id && !m.conta_pagar_id;

export const semOrigem = (m: MovimentoDoCaixa) => recebeMotivo(m) && !m.motivo_extrato;

export const DIAS_PARA_AVISAR = 7;

export interface SituacaoDoExtrato {
  /** Último dia com lançamento importado, na conta mais em dia. */
  ate: string;
  dias: number;
}

const diasEntre = (de: string, ate: string) =>
  Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);

/** Extrato parado há mais de 7 dias. Sem nenhum lançamento importado não há o que comparar: `null`. */
export function extratoAtrasado(
  contas: readonly { ultimo_lancamento?: string | null }[],
  hoje: string,
): SituacaoDoExtrato | null {
  const datas = contas.map((c) => c.ultimo_lancamento).filter((d): d is string => !!d);
  if (datas.length === 0) return null;
  const ate = datas.reduce((a, b) => (a > b ? a : b)).slice(0, 10);
  const dias = diasEntre(ate, hoje);
  return dias > DIAS_PARA_AVISAR ? { ate, dias } : null;
}

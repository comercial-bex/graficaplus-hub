/**
 * Ligar à mão uma linha do extrato ao lançamento que já existia no caixa (22/12/2026).
 *
 * A importação cria uma linha no caixa para cada linha do extrato. Quando o mesmo gasto já tinha sido lançado, ele
 * passa a contar duas vezes. Ligar troca a linha criada pela importação pelo lançamento de verdade. Quem decide é
 * `conciliar_transacao`; aqui só se escolhe o que mostrar.
 */

export type MovimentoLigado = {
  origem: string;
  pagamento_id: string | null;
  conta_pagar_id: string | null;
  os_id: string | null;
};

export type Candidato = {
  id: string;
  data: string;
  descricao: string;
  valor: number | string;
  conta_id: string | null;
  conta_pagar_id: string | null;
  pagamento_id: string | null;
};

/** A linha ainda pode ser ligada: está solta, ou só tem a linha que a própria importação criou. */
export function podeLigarAMao(ligado: MovimentoLigado | null): boolean {
  if (!ligado) return true;
  return (
    ligado.origem === "extrato" && !ligado.pagamento_id && !ligado.conta_pagar_id && !ligado.os_id
  );
}

const dias = (a: string, b: string) =>
  Math.abs(new Date(`${a}T12:00:00Z`).getTime() - new Date(`${b}T12:00:00Z`).getTime()) /
  86_400_000;

/**
 * Tira o que já tem dono e o que é de outra conta, e põe a data mais próxima primeiro. `jaLigados` traz os movimentos ligados
 * a uma linha do banco e também as contas e os pagamentos que a conciliação automática já ligou.
 */
export function candidatosParaLigar<T extends Candidato>(
  movimentos: readonly T[],
  jaLigados: ReadonlySet<string>,
  extrato: { data: string; conta_id: string },
): T[] {
  return movimentos
    .filter(
      (m) =>
        ![m.id, m.conta_pagar_id, m.pagamento_id].some((i) => i !== null && jaLigados.has(i)) &&
        (m.conta_id === null || m.conta_id === extrato.conta_id),
    )
    .sort(
      (a, b) =>
        dias(a.data, extrato.data) - dias(b.data, extrato.data) ||
        a.descricao.localeCompare(b.descricao),
    );
}

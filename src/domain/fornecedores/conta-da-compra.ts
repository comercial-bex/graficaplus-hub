/**
 * A conta a pagar que nasce da compra (22/12/2026).
 *
 * Quem recebe um pedido ou registra a compra em Fornecedores escolhe o que
 * fazer com a conta; quem grava é o banco (`_conta_da_compra`), na mesma
 * transação da entrada ou do registro. A conta nasce em aberto: pagar é do
 * financeiro. Aqui ficam só a escolha da pessoa e a leitura da recusa CP001,
 * que é o banco avisando que pode ser a mesma compra lançada duas vezes.
 */
export type EscolhaDaConta = {
  lancar: boolean;
  /** AAAA-MM-DD */
  vencimento: string;
  /** Por que esta compra não gera conta. */
  motivo: string;
};

export type ContaParecida = {
  conta_id: string;
  descricao: string;
  valor: number;
  vencimento: string;
  paga: boolean;
};

/** A resposta da pessoa quando o banco acha uma conta parecida. */
export type RespostaDaParecida = { mesma: string } | { outra: true };

export type ContaParaOBanco =
  | { acao: "lancar"; vencimento: string; confirmar_outra: boolean; valor?: number }
  | { acao: "ligar"; conta_id: string; valor?: number }
  | { acao: "nao_lancar"; motivo: string };

export function problemasDaConta(e: EscolhaDaConta): string[] {
  if (e.lancar) return e.vencimento ? [] : ["Informe o vencimento da conta a pagar."];
  return e.motivo.trim().length < 5
    ? ["Diga por que esta compra não gera conta a pagar (pelo menos 5 letras)."]
    : [];
}

/** `valor` só no recebimento do pedido: o total da nota, quando difere da soma dos itens (frete, desconto). */
export function contaParaOBanco(
  e: EscolhaDaConta,
  resposta?: RespostaDaParecida,
  valor?: number | null,
): ContaParaOBanco {
  if (!e.lancar) return { acao: "nao_lancar", motivo: e.motivo.trim() };
  const total = valor == null ? {} : { valor };
  if (resposta && "mesma" in resposta) return { acao: "ligar", conta_id: resposta.mesma, ...total };
  return { acao: "lancar", vencimento: e.vencimento, confirmar_outra: !!resposta, ...total };
}

/** A conta que o banco achou parecida, ou null quando o erro é outro. */
export function contaParecidaDoErro(erro: unknown): ContaParecida | null {
  const e = erro as { code?: unknown; details?: unknown } | null;
  if (e?.code !== "CP001" || typeof e.details !== "string") return null;
  try {
    const d = JSON.parse(e.details) as Partial<ContaParecida>;
    if (!d.conta_id || !d.vencimento) return null;
    return {
      conta_id: d.conta_id,
      descricao: d.descricao ?? "",
      valor: Number(d.valor ?? 0),
      vencimento: d.vencimento,
      paga: d.paga === true,
    };
  } catch {
    return null;
  }
}

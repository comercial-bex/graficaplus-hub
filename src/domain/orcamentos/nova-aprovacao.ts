/**
 * Pedir nova aprovação ao cliente (16/12/2026). Quem decide e grava é a função do banco
 * `pedir_nova_aprovacao_do_orcamento`; este arquivo só lê a resposta dela e escreve o que a tela diz.
 *
 * A função não manda mensagem ao cliente: por isso toda frase de sucesso termina mandando enviar pelos botões de
 * sempre. Resposta em formato inesperado falha fechado: nunca vira "pedido registrado".
 */

export type RespostaDaNovaAprovacao =
  | {
      tipo: "reaberto";
      versaoNova: number | null;
      versaoDeOrigem: number | null;
      valorAprovado: number | null;
      valorNovo: number | null;
      mensagem: string;
    }
  | { tipo: "sem_mudanca"; mensagem: string }
  | { tipo: "inesperado"; mensagem: string };

export const TEXTO_SEM_MUDANCA =
  "Nada mudou desde a aprovação do cliente, então o orçamento continua aprovado e nada foi reaberto.";
export const TEXTO_RESPOSTA_INESPERADA =
  "Não consegui confirmar o pedido de nova aprovação. Atualize a tela e confira a situação do orçamento.";
export const TEXTO_DEPOIS_DE_REABRIR = "Agora envie ao cliente pelos botões de enviar de sempre.";

const numero = (v: unknown): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function lerRespostaDaNovaAprovacao(bruto: unknown): RespostaDaNovaAprovacao {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) {
    return { tipo: "inesperado", mensagem: TEXTO_RESPOSTA_INESPERADA };
  }
  const r = bruto as Record<string, unknown>;
  if (r.ok !== true) return { tipo: "inesperado", mensagem: TEXTO_RESPOSTA_INESPERADA };
  if (r.sem_mudanca === true) return { tipo: "sem_mudanca", mensagem: TEXTO_SEM_MUDANCA };
  if (r.status !== "enviado") return { tipo: "inesperado", mensagem: TEXTO_RESPOSTA_INESPERADA };

  const versaoNova = numero(r.versao_nova);
  const versaoDeOrigem = numero(r.versao_de_origem);
  const valorAprovado = numero(r.valor_aprovado_anterior);
  const valorNovo = numero(r.valor_novo);
  const partes = [
    versaoNova != null
      ? `Versão ${versaoNova} criada e o orçamento voltou para Enviado ao cliente.`
      : "O orçamento voltou para Enviado ao cliente.",
  ];
  if (valorAprovado != null && valorNovo != null) {
    partes.push(
      valorAprovado === valorNovo
        ? `O valor continua ${brl(valorNovo)}.`
        : `O cliente tinha aprovado ${brl(valorAprovado)}${versaoDeOrigem != null ? ` na versão ${versaoDeOrigem}` : ""}; a versão nova está em ${brl(valorNovo)}.`,
    );
  }
  partes.push(TEXTO_DEPOIS_DE_REABRIR);
  return {
    tipo: "reaberto",
    versaoNova,
    versaoDeOrigem,
    valorAprovado,
    valorNovo,
    mensagem: partes.join(" "),
  };
}

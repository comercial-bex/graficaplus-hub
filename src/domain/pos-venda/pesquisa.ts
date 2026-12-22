/**
 * Pesquisa do pós-venda (22/12/2026). Quem decide é o banco: `pesquisa_enviar` põe a mensagem na fila e um
 * gatilho acompanha a mensagem. Aqui só se traduz a situação para a tela e o `codigo` para o cliente.
 */

type Tom = "lime" | "cyan" | "magenta" | "muted";

const SITUACOES: Record<string, { label: string; tone: Tom }> = {
  agendada: { label: "a enviar", tone: "muted" },
  na_fila: { label: "na fila", tone: "muted" },
  enviada: { label: "enviada", tone: "cyan" },
  falhou: { label: "não saiu", tone: "magenta" },
  respondida: { label: "respondida", tone: "lime" },
};

export function situacaoDaPesquisa(status: string): { label: string; tone: Tom } {
  return SITUACOES[status] ?? { label: status, tone: "muted" };
}

/** A mesma regra de `pesquisa_enviar`: quem já recebeu ou respondeu não recebe de novo. */
export function podeEnviarPesquisa(status: string): boolean {
  return status === "agendada" || status === "falhou";
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function tokenDaPesquisaValido(token: unknown): token is string {
  return typeof token === "string" && UUID.test(token);
}

export type PesquisaPublica =
  | { codigo: "aberta" | "ja_respondida"; numero: string | null; titulo: string | null }
  | { codigo: "nao_encontrada" };

/** Formato inesperado lança: a página diz "tente de novo", nunca "link inválido". */
export function lerPesquisaDoBanco(bruto: unknown): PesquisaPublica {
  const r = (bruto ?? {}) as Record<string, unknown>;
  if (r.codigo === "nao_encontrada") return { codigo: "nao_encontrada" };
  if (r.codigo === "aberta" || r.codigo === "ja_respondida") {
    return {
      codigo: r.codigo,
      numero: r.numero == null ? null : String(r.numero),
      titulo: typeof r.titulo === "string" ? r.titulo : null,
    };
  }
  throw new Error("Resposta inesperada do banco.");
}

export type RespostaDaPesquisa = { ok: boolean; codigo: string };

/** Falha fechada: só `ok: true` com codigo `ok` conta como gravada. */
export function lerRespostaDoBanco(bruto: unknown): RespostaDaPesquisa {
  const r = (bruto ?? {}) as Record<string, unknown>;
  const codigo = typeof r.codigo === "string" ? r.codigo : "indisponivel";
  return { ok: r.ok === true && codigo === "ok", codigo };
}

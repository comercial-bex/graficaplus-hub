/**
 * Próxima ação do contato (23/12/2026): o que fazer e quando, para ninguém esfriar sem que alguém note.
 * Só organiza a tela de Leads: não cria tarefa nem manda mensagem.
 */
export interface LeadDaFila {
  status: string;
  proxima_acao?: string | null;
  proxima_acao_em?: string | null;
}

export type Fila = "todos" | "atrasada" | "hoje" | "sem_acao";

export const leadAberto = (l: LeadDaFila) => l.status !== "ganho" && l.status !== "perdido";

/** O dia da ação em Belém: a coluna guarda data e hora. */
export function diaDaAcao(em: string | null | undefined): string | null {
  if (!em) return null;
  const d = new Date(em);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-CA", { timeZone: "America/Belem" });
}

export function filaDoLead(l: LeadDaFila, hoje: string): Exclude<Fila, "todos"> | "futura" | null {
  if (!leadAberto(l)) return null;
  const dia = diaDaAcao(l.proxima_acao_em);
  if (!l.proxima_acao?.trim() || !dia) return "sem_acao";
  if (dia < hoje) return "atrasada";
  return dia === hoje ? "hoje" : "futura";
}

export function contarFilas(leads: readonly LeadDaFila[], hoje: string): Record<Fila, number> {
  const r: Record<Fila, number> = { todos: leads.length, atrasada: 0, hoje: 0, sem_acao: 0 };
  for (const l of leads) {
    const f = filaDoLead(l, hoje);
    if (f && f !== "futura") r[f] += 1;
  }
  return r;
}

export const filtrarPorFila = <T extends LeadDaFila>(leads: readonly T[], fila: Fila, hoje: string): T[] =>
  fila === "todos" ? [...leads] : leads.filter((l) => filaDoLead(l, hoje) === fila);

/** Meio-dia de Belém: a data escolhida continua a mesma em qualquer fuso. */
export const acaoEm = (dia: string) => `${dia}T12:00:00-03:00`;

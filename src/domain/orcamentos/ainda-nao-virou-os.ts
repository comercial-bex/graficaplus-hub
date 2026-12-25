export type OrcamentoSemOs = {
  id: string;
  numero: number | null;
  titulo: string | null;
  status: string;
  cliente_nome: string | null;
  contato_nome: string | null;
};

const simples = (v: unknown) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Os mais novos primeiro (a ordem em que chegam), no máximo cinco: isto é um aviso, não outra lista. */
export function orcamentosDaBusca(
  lista: readonly OrcamentoSemOs[],
  termo: string,
): OrcamentoSemOs[] {
  const t = simples(termo.trim().replace(/^#/, ""));
  if (t.length < 2) return [];
  return lista
    .filter((o) =>
      [o.numero, o.titulo, o.cliente_nome, o.contato_nome].some((v) => simples(v).includes(t)),
    )
    .slice(0, 5);
}

export function oQueFaltaParaVirarOs(status: string): string {
  if (status === "rascunho") return "É rascunho: falta enviar ao cliente e registrar a aprovação.";
  if (status === "enviado") return "Foi enviado: falta registrar a aprovação do cliente.";
  return "Está aprovado: abra o orçamento e converta em OS.";
}

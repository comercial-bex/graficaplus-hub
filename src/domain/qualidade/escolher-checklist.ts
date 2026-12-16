/**
 * Qual checklist a tela "Qualidade" da OS mostra, e com que nome.
 *
 * A tela lê `qualidade_checklists` (itens em jsonb). Enquanto existia UMA lista, a
 * escolha não importava; com várias, o que está em jogo é não trocar, sem aviso, a
 * lista que a oficina já vê. Por isso:
 *
 *  1. o que a pessoa escolheu no seletor, se ainda estiver na lista;
 *  2. a lista da etapa em que a OS está (`operacao` igual ao status da OS);
 *  3. senão, a MAIS ANTIGA. Antes era a primeira por ordem alfabética de `operacao`,
 *     o que mudaria o padrão de todas as OS no dia em que "acabamento" entrasse
 *     antes de "impressao".
 */

export type ChecklistDeQualidade = {
  id: string;
  nome?: string | null;
  categoria?: string | null;
  operacao: string | null;
  itens: unknown;
  created_at?: string | null;
};

/** Texto do seletor: o nome; sem nome, categoria e operação; sem nada, "geral". */
export function rotuloDoChecklist(
  c: Pick<ChecklistDeQualidade, "nome" | "categoria" | "operacao">,
): string {
  const nome = c.nome?.trim();
  if (nome) return nome;
  const partes = [c.categoria, c.operacao].map((p) => p?.trim()).filter((p): p is string => !!p);
  return partes.length > 0 ? partes.join(" · ") : "geral";
}

/**
 * Os itens como a tela os usa. A marcação é guardada pelo TEXTO do item, então
 * dois itens iguais dividiriam a mesma caixa; e o jsonb pode vir com qualquer
 * coisa dentro. Fica só texto não vazio, sem repetir.
 */
export function itensDoChecklist(
  c: Pick<ChecklistDeQualidade, "itens"> | null | undefined,
): string[] {
  if (!c || !Array.isArray(c.itens)) return [];
  const vistos = new Set<string>();
  for (const item of c.itens) {
    if (typeof item !== "string") continue;
    const texto = item.trim();
    if (texto) vistos.add(texto);
  }
  return [...vistos];
}

/** Mais antigo primeiro; empate (várias linhas gravadas juntas) desfeito pelo rótulo. */
export function ordenarChecklists<T extends ChecklistDeQualidade>(lista: readonly T[]): T[] {
  return [...lista].sort((a, b) => {
    const porData = (a.created_at ?? "").localeCompare(b.created_at ?? "");
    return porData !== 0
      ? porData
      : rotuloDoChecklist(a).localeCompare(rotuloDoChecklist(b), "pt-BR");
  });
}

export function escolherChecklist<T extends ChecklistDeQualidade>(
  lista: readonly T[],
  etapaDaOS: string | null | undefined,
  escolhidoId: string | null | undefined,
): T | null {
  const ordenada = ordenarChecklists(lista);
  return (
    ordenada.find((c) => escolhidoId && c.id === escolhidoId) ??
    ordenada.find((c) => c.operacao && etapaDaOS && c.operacao === etapaDaOS) ??
    ordenada[0] ??
    null
  );
}

/** A lista é a da etapa em que a OS está? (a tela marca "etapa atual") */
export function ehDaEtapaAtual(
  c: Pick<ChecklistDeQualidade, "operacao">,
  etapaDaOS: string | null | undefined,
): boolean {
  return !!c.operacao && !!etapaDaOS && c.operacao === etapaDaOS;
}

export type FalhaDeTela = {
  usuario_id: string;
  tela: string;
  mensagem: string;
  detalhe: string | null;
  codigo: string | null;
  criado_em: string;
};

export type FalhaJunta = {
  chave: string;
  tela: string;
  mensagem: string;
  detalhe: string | null;
  vezes: number;
  pessoas: number;
  ultima: string;
};

/** Junta a mesma mensagem na mesma tela; o detalhe mostrado é o da vez mais recente. */
export function juntarFalhas(linhas: readonly FalhaDeTela[]): FalhaJunta[] {
  const juntas = new Map<string, FalhaJunta & { quem: Set<string> }>();
  for (const l of linhas) {
    const chave = `${l.tela}|${l.mensagem}`;
    const j = juntas.get(chave);
    if (!j) {
      juntas.set(chave, {
        chave,
        tela: l.tela,
        mensagem: l.mensagem,
        detalhe: l.detalhe,
        vezes: 1,
        pessoas: 1,
        ultima: l.criado_em,
        quem: new Set([l.usuario_id]),
      });
      continue;
    }
    j.vezes += 1;
    j.quem.add(l.usuario_id);
    j.pessoas = j.quem.size;
    if (l.criado_em > j.ultima) {
      j.ultima = l.criado_em;
      j.detalhe = l.detalhe;
    }
  }
  return [...juntas.values()]
    .map(({ quem: _quem, ...f }) => f)
    .sort((a, b) => b.vezes - a.vezes || b.ultima.localeCompare(a.ultima));
}

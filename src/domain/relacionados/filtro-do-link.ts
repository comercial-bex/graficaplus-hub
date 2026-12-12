/**
 * O filtro que um link entre telas leva no endereço (`?os=<id>`, `?cliente=<id>`, `?parceiro=<id>`): o destino abre
 * mostrando só aquele registro. Sem React e sem banco, para ser testado.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Só aceita id de verdade: endereço digitado errado abre a lista inteira, não uma lista vazia. */
export function idDaBusca(valor: unknown): string | undefined {
  return typeof valor === "string" && UUID.test(valor) ? valor : undefined;
}

/** `{ chave: id }` quando o id é válido; objeto vazio quando não é. É o corpo do `validateSearch` das rotas. */
export function buscaPorId<K extends string>(busca: Record<string, unknown>, ...chaves: K[]): { [P in K]?: string } {
  const limpa: { [P in K]?: string } = {};
  for (const chave of chaves) {
    const id = idDaBusca(busca[chave]);
    if (id) limpa[chave] = id;
  }
  return limpa;
}

/** As contas a receber do link: pela OS, pelo cliente, ou todas quando o endereço não pede nada. */
export function contasDoLink<T extends { cliente_id: string | null; os_id: string | null }>(
  contas: T[],
  link: { cliente?: string; os?: string },
): T[] {
  return contas.filter((c) => (!link.os || c.os_id === link.os) && (!link.cliente || c.cliente_id === link.cliente));
}

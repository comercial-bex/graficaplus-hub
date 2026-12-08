import { hojeBr } from "../../lib/hoje-br";

/**
 * Fila dos orçamentos aprovados que ainda não viraram OS. Quem diz QUAIS são é o banco, com o mesmo
 * filtro do aviso e do lembrete (`aprovado`, sem OS e sem `sem_os_motivo`); aqui só se monta a linha.
 */

export type OrcamentoDaLista = {
  id: string;
  numero: number | string | null;
  titulo?: string | null;
  cliente_nome?: string | null;
  contato_nome?: string | null;
  /** Só existe na visão de quem pode ver preço. */
  valor_total?: number | string | null;
  aprovado_em?: string | null;
  updated_at?: string | null;
};

export type LinhaSemOs = OrcamentoDaLista & { dias: number | null };

const diaEmUtc = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Dias inteiros entre duas datas "aaaa-mm-dd"; nunca negativo. */
export const diasEntre = (de: string, ate: string) =>
  Math.max(0, Math.round((diaEmUtc(ate) - diaEmUtc(de)) / 86_400_000));

/** As linhas da fila, quem espera há mais tempo primeiro. */
export function filaSemOs(
  lista: readonly OrcamentoDaLista[],
  idsDaFila: readonly string[],
  hoje: string,
): LinhaSemOs[] {
  const naFila = new Set(idsDaFila);
  return lista
    .filter((o) => naFila.has(o.id))
    .map((o) => {
      const desde = o.aprovado_em ?? o.updated_at;
      return { ...o, dias: desde ? diasEntre(hojeBr(desde), hoje) : null };
    })
    .sort((a, b) => (b.dias ?? -1) - (a.dias ?? -1));
}

export function fraseDeEspera(dias: number | null): string {
  if (dias == null) return "aprovado";
  if (dias === 0) return "aprovado hoje";
  if (dias === 1) return "aprovado ontem";
  return `aprovado há ${dias} dias`;
}

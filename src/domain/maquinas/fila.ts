export type FilaDaMaquina = { maquina_id: string; maquina: string; horas_na_fila: number; os_na_fila: number; livre_em: string };

/** Só as máquinas com trabalho esperando, da mais cheia para a mais vazia. */
export function comFila(filas: FilaDaMaquina[]): FilaDaMaquina[] {
  return filas.filter((f) => Number(f.horas_na_fila) > 0).sort((a, b) => Number(b.horas_na_fila) - Number(a.horas_na_fila));
}

export function textoDaFila(f: FilaDaMaquina, hoje: string): string {
  const horas = Number(f.horas_na_fila).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const [a, m, d] = f.livre_em.split("-");
  const livre = f.livre_em === hoje ? "cabe trabalho novo hoje" : `livre a partir de ${d}/${m}/${a}`;
  return `${f.maquina}: ${horas} h em ${f.os_na_fila} OS, ${livre}`;
}

/** A data escolhida cai antes de alguma máquina com fila ficar livre. */
export function maquinasQueNaoAlcancam(filas: FilaDaMaquina[], prazo: string | null | undefined): FilaDaMaquina[] {
  return prazo ? comFila(filas).filter((f) => f.livre_em > prazo) : [];
}

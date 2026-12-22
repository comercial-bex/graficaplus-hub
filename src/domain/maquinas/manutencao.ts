/** O que `manutencao_salvar` responde. Com reserva no horário e sem confirmação, nada é gravado. */
export interface ConflitoDaManutencao {
  titulo: string;
  inicio: string;
  fim: string;
  pode_mover: boolean;
}

export type RespostaDaManutencao =
  | { gravado: false; conflitos: ConflitoDaManutencao[]; pode_remarcar: boolean }
  | { gravado: true; id: string; movidas: { titulo: string; antes: string; depois: string }[] };

/** Instante no formato do campo datetime-local, na hora do aparelho (toISOString daria UTC). */
export function paraCampoDeHora(instante: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${instante.getFullYear()}-${p(instante.getMonth() + 1)}-${p(instante.getDate())}T${p(instante.getHours())}:${p(instante.getMinutes())}`;
}

export function problemaDoHorario(inicio: string, fim: string): string | null {
  if (!inicio || !fim) return "Informe o início e o fim.";
  const i = new Date(inicio).getTime();
  const f = new Date(fim).getTime();
  if (Number.isNaN(i) || Number.isNaN(f)) return "Informe o início e o fim.";
  return f <= i ? "O fim tem que ser depois do início." : null;
}

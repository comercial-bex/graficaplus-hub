/** As rodadas 3D por placa (25/12/2026): a tela mostrava uma linha por rodada, 180 numa OS só, e ninguém apontava. */

export type JobDeRodada = {
  id: string;
  os_id: string | null;
  placa_id: string | null;
  status: string;
  encerrado_com_a_os?: boolean | null;
  custo_previsto_snapshot?: { gramas_previstas?: number; tempo_estimado_segundos?: number } | null;
  ordens_servico?: {
    numero?: number | null;
    titulo?: string | null;
    status?: string | null;
  } | null;
};

export type GrupoDeRodadas = {
  chave: string;
  osId: string | null;
  placaId: string | null;
  numero: number | null;
  titulo: string;
  /** rodadas que o pedido precisa: a que falhou e foi refeita não conta duas vezes */
  total: number;
  feitas: number;
  faltam: number;
  falhas: number;
  /** a OS fechou sem ninguém apontar: o filamento delas não saiu do estoque */
  semRegistro: number;
  gramasPorRodada: number;
  minutosPorRodada: number;
};

const ABERTAS = ["planejado", "aguardando_material", "em_impressao", "pausado"];

export function agruparRodadas(jobs: readonly JobDeRodada[]): GrupoDeRodadas[] {
  const grupos = new Map<string, GrupoDeRodadas>();
  for (const j of jobs) {
    const chave = `${j.os_id ?? ""}|${j.placa_id ?? ""}`;
    let g = grupos.get(chave);
    if (!g) {
      g = {
        chave,
        osId: j.os_id,
        placaId: j.placa_id,
        numero: j.ordens_servico?.numero ?? null,
        titulo: j.ordens_servico?.titulo ?? "",
        total: 0,
        feitas: 0,
        faltam: 0,
        falhas: 0,
        semRegistro: 0,
        gramasPorRodada: Number(j.custo_previsto_snapshot?.gramas_previstas ?? 0),
        minutosPorRodada: Math.round(
          Number(j.custo_previsto_snapshot?.tempo_estimado_segundos ?? 0) / 60,
        ),
      };
      grupos.set(chave, g);
    }
    if (j.encerrado_com_a_os) g.semRegistro += 1;
    else if (j.status === "concluido") g.feitas += 1;
    else if (j.status === "falha") g.falhas += 1;
    else if (ABERTAS.includes(j.status)) g.faltam += 1;
  }
  for (const g of grupos.values()) g.total = g.feitas + g.faltam + g.semRegistro;
  // O que falta imprimir primeiro; depois o que fechou sem registro; no fim o que está em dia.
  const peso = (g: GrupoDeRodadas) => (g.faltam > 0 ? 0 : g.semRegistro > 0 ? 1 : 2);
  return [...grupos.values()].sort(
    (a, b) => peso(a) - peso(b) || (b.numero ?? 0) - (a.numero ?? 0),
  );
}

const numeroBr = (texto: string) => Number(texto.trim().replace(",", "."));

/** O que impede de registrar, em português; null quando pode. O banco confere tudo de novo. */
export function problemaNoRegistro(a: {
  quantas: string;
  disponiveis: number;
  minutos: string;
  resultado: "sucesso" | "falha";
  percentual: string;
}): string | null {
  const n = numeroBr(a.quantas);
  if (!a.quantas.trim() || !Number.isInteger(n) || n < 1)
    return "Informe quantas rodadas, em número inteiro.";
  if (n > a.disponiveis) return `Só há ${a.disponiveis} rodada(s) para registrar nesta placa.`;
  if (a.minutos.trim() && !(numeroBr(a.minutos) > 0))
    return "O tempo por rodada precisa ser maior que zero.";
  if (a.resultado === "falha") {
    const p = numeroBr(a.percentual);
    if (!a.percentual.trim() || !(p >= 0 && p <= 100))
      return "Informe quanto do filamento foi gasto, de 0 a 100%.";
  }
  return null;
}

export { numeroBr };

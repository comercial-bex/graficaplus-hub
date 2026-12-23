/**
 * Regras de tela do material da OS (onda "reservas presas", 08/12/2026). Quem libera a reserva e diz o que ficou
 * sem baixa é o banco; aqui só se lê o que ele devolve, sem refazer a conta (quem não tem `estoque.read` não lê as
 * movimentações e veria falta falsa).
 */

/** Aviso que precisa ser lido: 16 px (o padrão do toast é 13 px), na cor do próprio aviso, e fica 20 segundos. */
export const AVISO_GRANDE = { duration: 20000, style: { fontSize: 16 }, descriptionClassName: "!text-current" };

export type ConsumoDoMaterial = { material_id: string; consumido: number; reservado: number };

/**
 * O que ainda falta para esta OS: tira do necessário o que ela já baixou e o que está reservado para ela mesma.
 * `materiais_faltantes_os` só desconta o saldo LIVRE, então a OS com tudo reservado aparecia como "falta comprar"
 * (22/12/2026). `disponivel` é o saldo livre, sem a reserva desta OS.
 */
export function faltaDeVerdade(
  f: { necessario: number | string; disponivel: number | string; faltante: number | string },
  c?: ConsumoDoMaterial,
): number {
  if (!c) return Number(f.faltante);
  const falta = Number(f.necessario) - c.consumido - c.reservado - Number(f.disponivel);
  // A baixa arredonda em duas casas: sobra menor que um centésimo não é falta.
  return falta < 0.01 ? 0 : Math.min(falta, Number(f.faltante));
}

type Movimento = {
  material_id: string;
  quantidade: number | string | null;
  tipo: string;
  origem?: string | null;
};
type Reserva = {
  material_id: string;
  quantidade: number | string | null;
  quantidade_baixada: number | string | null;
  status: string;
};

export function consumoPorMaterial(movimentos: Movimento[], reservas: Reserva[]): Map<string, ConsumoDoMaterial> {
  const porMaterial = new Map<string, ConsumoDoMaterial>();
  const doMaterial = (id: string) => {
    const atual = porMaterial.get(id) ?? { material_id: id, consumido: 0, reservado: 0 };
    porMaterial.set(id, atual);
    return atual;
  };
  for (const m of movimentos) {
    if (m.tipo === "saida") doMaterial(m.material_id).consumido += Number(m.quantidade ?? 0);
    // O que foi estornado voltou ao estoque: não foi consumido por esta OS.
    else if (m.origem === "estorno_os") doMaterial(m.material_id).consumido -= Number(m.quantidade ?? 0);
  }
  for (const r of reservas) {
    // Reserva liberada ou já baixada não segura material.
    if (r.status !== "reservada" && r.status !== "parcial") continue;
    doMaterial(r.material_id).reservado += Number(r.quantidade ?? 0) - Number(r.quantidade_baixada ?? 0);
  }
  return porMaterial;
}

/** `ordens_servico.fechamento_estimativas` é jsonb: só os textos interessam. */
export function motivosDaEstimativa(valor: unknown): string[] {
  return Array.isArray(valor) ? valor.filter((v): v is string => typeof v === "string") : [];
}

/** A linha que `fechar_os` devolve quando sobrou material sem sair do estoque. */
export function avisoDeMaterialSemBaixa(estimativas: unknown): string | undefined {
  return motivosDaEstimativa(estimativas).find((e) => e.startsWith("Estoque sem baixa:"));
}

/** `semBaixa` é o `sem_baixa` de `baixar_estoque_os`: vazio quando tudo o que a OS previa saiu. */
export function resumoDaBaixa(movimentos: number, semBaixa: unknown): { mensagem: string; parcial: boolean } {
  const falta = typeof semBaixa === "string" ? semBaixa.trim() : "";
  if (!falta) return { mensagem: `${movimentos} material(is) baixado(s).`, parcial: false };
  return {
    // A OS não aceita uma segunda baixa: a diferença se acerta no inventário.
    mensagem: `${movimentos} material(is) baixado(s). Ficou sem baixa: ${falta}. Essa diferença se acerta no inventário.`,
    parcial: true,
  };
}

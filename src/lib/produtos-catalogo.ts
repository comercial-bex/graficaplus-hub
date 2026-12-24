export const CATEGORIAS = [
  { value: "impressao_grande_formato", label: "Impressão grande formato" },
  { value: "adesivos", label: "Adesivos & recorte" },
  { value: "comunicacao_visual", label: "Comunicação visual" },
  { value: "brindes", label: "Brindes & gráfica rápida" },
  { value: "acabamento", label: "Acabamento" },
  { value: "instalacao", label: "Instalação" },
  { value: "servico", label: "Serviço" },
  { value: "outros", label: "Outros" },
] as const;

/**
 * Famílias sugeridas (25/10/2026): agrupam produtos parecidos dentro da categoria. O campo é
 * texto livre — estas são as sugestões da lista, as mesmas que a migração 20261025100000 gravou.
 */
export const FAMILIAS = [
  "Impressão em papel",
  "Lonas frontlight",
  "Lonas backlight",
  "Banners",
  "Adesivos impressos",
  "Adesivos com recorte",
  "Adesivos perfurados",
  "Adesivos especiais",
  "Adesivos de carroceria",
  "Fachadas e letreiros",
  "Placas",
  "Acrílico",
  "Impressos gráficos",
  "Brindes personalizados",
  "Acabamentos",
  "Instalação e deslocamento",
  "Criação e serviços",
] as const;

export const UNIDADES = ["un", "m2", "m", "hora", "peca", "kg", "lote"] as const;

export const TIPOS = [
  { value: "produto", label: "Produto" },
  { value: "servico", label: "Serviço" },
] as const;

export type Produto = {
  id: string;
  sku: string | null;
  nome: string;
  descricao: string | null;
  categoria: string;
  tipo: "produto" | "servico";
  unidade: string;
  preco_base: number | null;
  custo_medio: number;
  margem_minima: number;
  /** Área mínima faturada por peça, em m². Nulo = cobra a área real. */
  area_minima_cobrada: number | null;
  tempo_producao_min: number | null;
  /** Em qual equipamento a peça é feita. Alimenta a largura de bobina no orçamento. */
  maquina_padrao_id: string | null;
  /** O insumo que domina o custo. A ficha técnica segue valendo para o consumo exato. */
  material_principal_id: string | null;
  imagem_url: string | null;
  observacoes_internas: string | null;
  ativo: boolean;
  created_at: string;
  updated_at: string;
};

export function categoriaLabel(v: string) {
  return CATEGORIAS.find((c) => c.value === v)?.label ?? v;
}

export function calcMargem(custo: number, preco: number) {
  if (!preco || preco <= 0) return null;
  return ((preco - custo) / preco) * 100;
}

export function calcMarkup(custo: number, preco: number) {
  if (!custo || custo <= 0) return null;
  return preco / custo;
}

/**
 * Folga do amarelo, em pontos percentuais acima da margem mínima. Margem de
 * 40 com mínimo de 40 até 42,99 é amarela: cumpre o piso, mas qualquer
 * desconto ou alta de custo derruba. Antes o amarelo perdoava 10 pontos
 * ABAIXO do mínimo e pintava de amarelo serviços vendidos abaixo do piso.
 */
export const FOLGA_DA_MARGEM = 3;

/**
 * Abaixo do mínimo é sempre vermelho. Amarelo só para quem cumpre o mínimo
 * com folga menor que FOLGA_DA_MARGEM pontos. Verde acima disso.
 */
export function margemStatus(
  margem: number | null,
  minima: number,
): "ok" | "alerta" | "ruim" | "vazio" {
  if (margem === null) return "vazio";
  // Sem margem mínima definida não há piso para ficar perto dele: só prejuízo é vermelho.
  if (!(minima > 0)) return margem < 0 ? "ruim" : "ok";
  if (margem < minima) return "ruim";
  if (margem < minima + FOLGA_DA_MARGEM) return "alerta";
  return "ok";
}

export function formatBRL(v: number | null | undefined) {
  if (v === null || v === undefined || isNaN(Number(v))) return "—";
  return `R$ ${Number(v).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function parseCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  // O Excel em português salva com ponto e vírgula, porque a vírgula é o decimal.
  const sep = lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].replace(/^\uFEFF/, "").split(sep).map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cells: string[] = [];
    let cur = "";
    let inQ = false;
    for (const ch of line) {
      if (ch === '"') inQ = !inQ;
      else if (ch === sep && !inQ) {
        cells.push(cur);
        cur = "";
      } else cur += ch;
    }
    cells.push(cur);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => (row[h] = (cells[i] ?? "").trim()));
    return row;
  });
}

export function toCSV(rows: Produto[]) {
  const headers = [
    "sku",
    "nome",
    "categoria",
    "tipo",
    "unidade",
    "custo_medio",
    "preco_base",
    "margem_minima",
    "tempo_producao_min",
    "descricao",
    "ativo",
  ];
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows
    .map((r) =>
      [
        r.sku,
        r.nome,
        r.categoria,
        r.tipo,
        r.unidade,
        r.custo_medio,
        r.preco_base,
        r.margem_minima,
        r.tempo_producao_min,
        r.descricao,
        r.ativo,
      ]
        .map(esc)
        .join(","),
    )
    .join("\n");
  return `${headers.join(",")}\n${body}`;
}

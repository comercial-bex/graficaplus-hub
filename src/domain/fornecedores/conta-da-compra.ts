/**
 * A conta a pagar que nasce da compra (22/12/2026).
 *
 * Quem recebe um pedido ou registra a compra em Fornecedores escolhe o que
 * fazer com a conta; quem grava é o banco (`_conta_da_compra`), na mesma
 * transação da entrada ou do registro. A conta nasce em aberto: pagar é do
 * financeiro. Aqui ficam só a escolha da pessoa e a leitura da recusa CP001,
 * que é o banco avisando que pode ser a mesma compra lançada duas vezes.
 *
 * Compra parcelada vira uma conta por parcela (20261222200000).
 */
export type ParcelaDaConta = {
  /** AAAA-MM-DD */
  vencimento: string;
  /** Como a pessoa digitou. Em branco, a parcela divide por igual o que as outras deixaram. */
  valor: string;
};

export type EscolhaDaConta = {
  lancar: boolean;
  /** AAAA-MM-DD. Parcelada, é o vencimento da primeira. */
  vencimento: string;
  /** Vazio ou ausente = à vista; senão, todas as parcelas, a primeira inclusive. */
  parcelas?: ParcelaDaConta[];
  /** Por que esta compra não gera conta. */
  motivo: string;
};

export type ContaParecida = {
  conta_id: string;
  descricao: string;
  valor: number;
  vencimento: string;
  paga: boolean;
  /** A conta bate só com uma das parcelas: não dá para ligar a compra inteira a ela. */
  so_parcela: boolean;
};

/** A resposta da pessoa quando o banco acha uma conta parecida. */
export type RespostaDaParecida = { mesma: string } | { outra: true };

export type ContaParaOBanco =
  | { acao: "lancar"; vencimento: string; confirmar_outra: boolean; valor?: number }
  | {
      acao: "lancar";
      parcelas: { vencimento: string; valor?: number }[];
      confirmar_outra: boolean;
      valor?: number;
    }
  | { acao: "ligar"; conta_id: string; valor?: number }
  | { acao: "nao_lancar"; motivo: string };

/** O mesmo limite do banco. */
export const MAXIMO_DE_PARCELAS = 24;

const centavos = (v: number) => Math.round(v * 100);
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Partes iguais, com os centavos que sobram na primeira: a mesma conta do banco. */
export function dividirEmParcelas(total: number, n: number): number[] {
  const c = centavos(total);
  const cada = Math.floor(c / n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? c - cada * (n - 1) : cada) / 100);
}

/** O mesmo dia, n meses depois; no mês mais curto, o último dia (31/01 vira 28/02). */
function mesesDepois(data: string, n: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const ultimoDia = new Date(Date.UTC(a, m + n, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 + n, Math.min(d, ultimoDia))).toISOString().slice(0, 10);
}

/** De mês em mês a partir do primeiro vencimento. Troca as datas e mantém os valores já digitados. */
export function parcelasMensais(
  n: number,
  primeiro: string,
  atuais: ParcelaDaConta[] = [],
): ParcelaDaConta[] {
  if (n < 2) return [];
  return Array.from({ length: n }, (_, i) => ({
    vencimento: primeiro ? mesesDepois(primeiro, i) : "",
    valor: atuais[i]?.valor ?? "",
  }));
}

/** Quanto vale cada parcela. Null quando o total não é conhecido ou um valor digitado não é número. */
export function valoresDasParcelas(
  parcelas: ParcelaDaConta[],
  total: number | null | undefined,
): number[] | null {
  const digitados = parcelas.map((p) => (p.valor.trim() === "" ? null : lerDinheiro(p.valor)));
  if (digitados.some((v, i) => v === null && parcelas[i].valor.trim() !== "")) return null;
  const emBranco = digitados.filter((v) => v === null).length;
  if (emBranco === 0) return digitados as number[];
  if (total == null) return null;
  const resto =
    (centavos(total) - digitados.reduce<number>((s, v) => s + centavos(v ?? 0), 0)) / 100;
  const partes = dividirEmParcelas(resto, emBranco);
  return digitados.map((v) => v ?? partes.shift()!);
}

/** Aceita "1.234,56", "1234,56" e "1234.56". */
function lerDinheiro(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/i, "");
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  return t !== "" && Number.isFinite(n) ? n : null;
}

function problemasDasParcelas(parcelas: ParcelaDaConta[], total?: number | null): string[] {
  const p: string[] = [];
  parcelas.forEach((x, i) => {
    if (!x.vencimento) p.push(`Informe o vencimento da parcela ${i + 1}.`);
    else if (i > 0 && parcelas[i - 1].vencimento && x.vencimento <= parcelas[i - 1].vencimento)
      p.push(`A parcela ${i + 1} precisa vencer depois da parcela ${i}.`);
  });
  // Sem nenhum valor digitado é o banco que divide.
  if (parcelas.every((x) => x.valor.trim() === "")) return p;
  const valores = valoresDasParcelas(parcelas, total);
  if (!valores) return [...p, "Confira os valores das parcelas."];
  const soma = valores.reduce((s, v) => s + centavos(v), 0) / 100;
  if (total != null && centavos(soma) !== centavos(total))
    p.push(`As parcelas somam ${reais(soma)}, e a compra é de ${reais(total)}.`);
  else if (valores.some((v) => v <= 0)) p.push("Toda parcela precisa ter valor maior que zero.");
  return p;
}

/** `total` é o da compra, para conferir a soma das parcelas. */
export function problemasDaConta(e: EscolhaDaConta, total?: number | null): string[] {
  if (e.lancar && e.parcelas?.length) return problemasDasParcelas(e.parcelas, total);
  if (e.lancar) return e.vencimento ? [] : ["Informe o vencimento da conta a pagar."];
  return e.motivo.trim().length < 5
    ? ["Diga por que esta compra não gera conta a pagar (pelo menos 5 letras)."]
    : [];
}

/**
 * `valor` só no recebimento do pedido: o total da nota, quando difere da soma dos itens (frete, desconto).
 * `total` é o da compra, para completar as parcelas deixadas em branco.
 */
export function contaParaOBanco(
  e: EscolhaDaConta,
  resposta?: RespostaDaParecida,
  valor?: number | null,
  total: number | null | undefined = valor,
): ContaParaOBanco {
  if (!e.lancar) return { acao: "nao_lancar", motivo: e.motivo.trim() };
  const totalDaNota = valor == null ? {} : { valor };
  if (resposta && "mesma" in resposta)
    return { acao: "ligar", conta_id: resposta.mesma, ...totalDaNota };
  if (e.parcelas?.length) {
    const valores = e.parcelas.every((p) => p.valor.trim() === "")
      ? null
      : valoresDasParcelas(e.parcelas, total);
    return {
      acao: "lancar",
      parcelas: e.parcelas.map((p, i) => ({
        vencimento: p.vencimento,
        ...(valores ? { valor: valores[i] } : {}),
      })),
      confirmar_outra: !!resposta,
      ...totalDaNota,
    };
  }
  return { acao: "lancar", vencimento: e.vencimento, confirmar_outra: !!resposta, ...totalDaNota };
}

/** A conta que o banco achou parecida, ou null quando o erro é outro. */
export function contaParecidaDoErro(erro: unknown): ContaParecida | null {
  const e = erro as { code?: unknown; details?: unknown } | null;
  if (e?.code !== "CP001" || typeof e.details !== "string") return null;
  try {
    const d = JSON.parse(e.details) as Partial<ContaParecida>;
    if (!d.conta_id || !d.vencimento) return null;
    return {
      conta_id: d.conta_id,
      descricao: d.descricao ?? "",
      valor: Number(d.valor ?? 0),
      vencimento: d.vencimento,
      paga: d.paga === true,
      so_parcela: d.so_parcela === true,
    };
  } catch {
    return null;
  }
}

/** Contas em aberto contadas pela conta para a qual a compra aponta: a única, ou a primeira parcela. */
export function contasAbertasPorCompra(
  contas: { id: string; parcela_grupo?: string | null }[],
): Map<string, number> {
  const m = new Map<string, number>();
  for (const c of contas) {
    const ref = c.parcela_grupo ?? c.id;
    m.set(ref, (m.get(ref) ?? 0) + 1);
  }
  return m;
}

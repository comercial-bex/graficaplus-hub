/**
 * As contas dos gráficos do Painel (28/12/2026). Funções puras, sem banco.
 *
 * Três gráficos mentiam: "Tempo médio por etapa (h)" desenhava a QUANTIDADE de OS,
 * "Horas por máquina" era zero escrito no código, e "OS por status" mostrava o valor
 * interno do banco. Aqui cada número sai do registro de verdade.
 */
import { hojeBr } from "@/lib/hoje-br";
import { ETAPAS_QUADRO, ROTULO_ETAPA, etapaDe, osEstaAberta, type Etapa } from "@/domain/os/etapas";

const HORA = 3_600_000;
const DIA = 24 * HORA;
const uma = (n: number) => Math.round(n * 10) / 10;

/** Quantas OS em aberto estão em cada etapa do quadro, na ordem do fluxo. */
export function osPorEtapa(os: readonly { status: string | null }[]): { etapa: string; qtd: number }[] {
  const conta = new Map<Etapa, number>();
  for (const o of os) {
    const e = etapaDe(o.status);
    if (e && osEstaAberta(o.status)) conta.set(e, (conta.get(e) ?? 0) + 1);
  }
  return ETAPAS_QUADRO.map((e) => ({ etapa: ROTULO_ETAPA[e], qtd: conta.get(e) ?? 0 }));
}

export type MudancaDeStatus = { os_id: string | null; status_novo: string | null; mudou_em: string | null };

/**
 * Dias, em média, que uma OS fica em cada etapa. Vale só a passagem que TERMINOU (a OS
 * já foi para outra etapa); trocar de status dentro da mesma etapa não zera a contagem.
 * Etapa sem passagem terminada não aparece: zero ali seria inventado.
 */
export function diasPorEtapa(historico: readonly MudancaDeStatus[]): { etapa: string; dias: number; passagens: number }[] {
  const porOs = new Map<string, { quando: number; etapa: Etapa }[]>();
  for (const h of historico) {
    const etapa = etapaDe(h.status_novo);
    const quando = h.mudou_em ? Date.parse(h.mudou_em) : NaN;
    if (!h.os_id || !etapa || Number.isNaN(quando)) continue;
    const lista = porOs.get(h.os_id) ?? [];
    lista.push({ quando, etapa });
    porOs.set(h.os_id, lista);
  }
  const soma = new Map<Etapa, { ms: number; n: number }>();
  for (const passos of porOs.values()) {
    passos.sort((a, b) => a.quando - b.quando);
    let inicio = passos[0];
    for (const p of passos.slice(1)) {
      if (p.etapa === inicio.etapa) continue;
      const s = soma.get(inicio.etapa) ?? { ms: 0, n: 0 };
      soma.set(inicio.etapa, { ms: s.ms + p.quando - inicio.quando, n: s.n + 1 });
      inicio = p;
    }
  }
  return ETAPAS_QUADRO.flatMap((e) => {
    const s = soma.get(e);
    return s ? [{ etapa: ROTULO_ETAPA[e], dias: uma(s.ms / s.n / DIA), passagens: s.n }] : [];
  });
}

export type ApontamentoFechado = { maquina_id: string | null; iniciado_em: string | null; finalizado_em: string | null };

/** Horas apontadas por máquina, da mais usada para a menos usada. Só apontamento encerrado. */
export function horasPorMaquina(
  apontamentos: readonly ApontamentoFechado[],
  maquinas: readonly { id: string; nome: string }[],
): { maquina: string; horas: number }[] {
  const ms = new Map<string, number>();
  for (const a of apontamentos) {
    if (!a.maquina_id || !a.iniciado_em || !a.finalizado_em) continue;
    const dura = Date.parse(a.finalizado_em) - Date.parse(a.iniciado_em);
    if (dura > 0) ms.set(a.maquina_id, (ms.get(a.maquina_id) ?? 0) + dura);
  }
  return maquinas
    .filter((m) => ms.has(m.id))
    .map((m) => ({ maquina: m.nome, horas: uma(ms.get(m.id)! / HORA) }))
    .sort((a, b) => b.horas - a.horas);
}

export type LinhaDoFluxo = { data: string | null; tipo: string | null; valor: number | string | null; realizado: boolean | null };

/** O que entrou e o que saiu de verdade em cada mês (`meses` = "AAAA-MM", na ordem do gráfico). */
export function entradasESaidas(linhas: readonly LinhaDoFluxo[], meses: readonly { chave: string; rotulo: string }[]) {
  const total = new Map(meses.map((m) => [m.chave, { mes: m.rotulo, entradas: 0, saidas: 0 }]));
  for (const l of linhas) {
    const mes = l.realizado ? total.get(String(l.data ?? "").slice(0, 7)) : undefined;
    if (!mes) continue;
    if (l.tipo === "entrada") mes.entradas += Number(l.valor ?? 0);
    else if (l.tipo === "saida") mes.saidas += Number(l.valor ?? 0);
  }
  return [...total.values()];
}

export type ValorDoDia = { data: string; rotulo: string; valor: number };

/** Os dias de um mês ("AAAA-MM"), do dia 1 até `ate` (inclusive) ou até o fim. */
export function diasDoMes(mes: string, ate?: string): string[] {
  const [a, m] = mes.split("-").map(Number);
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: total }, (_, i) => `${mes}-${String(i + 1).padStart(2, "0")}`).filter((d) => !ate || d <= ate);
}

const diaMes = (data: string) => `${data.slice(8, 10)}/${data.slice(5, 7)}`;

/**
 * O valor das OS vendidas em cada dia do mês de `hoje` ("AAAA-MM-DD"), até hoje. OS cancelada
 * não é venda. O dia é o de Macapá, não o do aparelho de quem olha.
 */
export function vendidoPorDia(
  os: readonly { status: string | null; created_at: string | null; valor_total?: number | string | null }[],
  hoje: string,
): { dias: ValorDoDia[]; total: number; quantas: number; media: number; maior: ValorDoDia | null } {
  const dias = diasDoMes(hoje.slice(0, 7), hoje).map((data) => ({ data, rotulo: diaMes(data), valor: 0 }));
  const porData = new Map(dias.map((d) => [d.data, d]));
  let quantas = 0;
  for (const o of os) {
    const dia = o.created_at && o.status !== "cancelado" ? porData.get(hojeBr(o.created_at)) : undefined;
    if (!dia) continue;
    dia.valor += Number(o.valor_total ?? 0);
    quantas += 1;
  }
  const comVenda = dias.filter((d) => d.valor > 0);
  const total = comVenda.reduce((s, d) => s + d.valor, 0);
  return {
    dias,
    total,
    quantas,
    media: comVenda.length ? total / comVenda.length : 0,
    maior: comVenda.reduce<ValorDoDia | null>((m, d) => (!m || d.valor > m.valor ? d : m), null),
  };
}

/** Quais dias levam o valor escrito: até `max` picos, longe um do outro para a letra não encostar. */
export function picos(dias: readonly ValorDoDia[], max = 5, distancia = 3): number[] {
  return dias
    .map((d, i) => ({ i, v: d.valor }))
    .filter(({ i, v }) => v > 0 && v >= (dias[i - 1]?.valor ?? 0) && v >= (dias[i + 1]?.valor ?? 0))
    .sort((a, b) => b.v - a.v)
    .reduce<number[]>((fica, { i }) => (fica.length < max && fica.every((x) => Math.abs(x - i) >= distancia) ? [...fica, i] : fica), [])
    .sort((a, b) => a - b);
}

export type ContaDoMes = { valor: number | string | null; vencimento: string | null; status: string | null; data_pagamento: string | null };

/** A conta paga como saída de caixa: no dia em que foi paga (sem essa data, no vencimento). */
export function saidasDasContas(contas: readonly ContaDoMes[]): LinhaDoFluxo[] {
  return contas
    .filter((c) => c.status === "paga")
    .map((c) => ({ data: c.data_pagamento ?? c.vencimento, tipo: "saida", valor: c.valor, realizado: true }));
}

export type ContasDoDia = { data: string; rotulo: string; pagas: number; abertas: number; folga: boolean };

/** As contas a pagar do mês de `hoje`, cada uma no dia em que vence, separando o que já foi pago. Cancelada não conta. */
export function contasDoMes(contas: readonly ContaDoMes[], hoje: string) {
  const dias: ContasDoDia[] = diasDoMes(hoje.slice(0, 7)).map((data) => ({
    data,
    rotulo: diaMes(data),
    pagas: 0,
    abertas: 0,
    folga: [0, 6].includes(new Date(`${data}T12:00:00Z`).getUTCDay()),
  }));
  const porData = new Map(dias.map((d) => [d.data, d]));
  const r = { pago: 0, vencido: 0, deHoje: 0, aVencer: 0 };
  for (const c of contas) {
    const dia = c.status === "cancelada" ? undefined : porData.get(String(c.vencimento ?? "").slice(0, 10));
    if (!dia) continue;
    const valor = Number(c.valor ?? 0);
    if (c.status === "paga") {
      dia.pagas += valor;
      r.pago += valor;
      continue;
    }
    dia.abertas += valor;
    if (dia.data < hoje) r.vencido += valor;
    else r.aVencer += valor;
    if (dia.data === hoje) r.deHoje += valor;
  }
  return { dias, ...r };
}

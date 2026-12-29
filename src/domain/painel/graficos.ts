/**
 * As contas dos gráficos do Painel (28/12/2026). Funções puras, sem banco.
 *
 * Três gráficos mentiam: "Tempo médio por etapa (h)" desenhava a QUANTIDADE de OS,
 * "Horas por máquina" era zero escrito no código, e "OS por status" mostrava o valor
 * interno do banco. Aqui cada número sai do registro de verdade.
 */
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

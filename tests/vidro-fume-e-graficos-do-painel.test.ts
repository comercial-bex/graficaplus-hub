import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { osQuePedemAtencao } from "../src/domain/os/atencao";
import { contasDoMes, diasPorEtapa, entradasESaidas, horasPorMaquina, osPorEtapa, picos, saidasDasContas, vendidoPorDia } from "../src/domain/painel/graficos";
import { ehTelaDeVidro } from "../src/lib/tela-vidro";

/** Vidro fumê no Painel, nas OS e no Quadro, e os gráficos que mentiam (29/12/2026). */
const CSS = readFileSync("src/styles.css", "utf8");
const DASH = readFileSync("src/routes/_authenticated/dashboard.tsx", "utf8");

const lum = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const razao = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
const bloco = (nome: string) => {
  const i = CSS.indexOf(`\n${nome} {`);
  return CSS.slice(i, CSS.indexOf("\n}", i));
};
const cor = (b: string, n: string) => b.match(new RegExp(`--${n}: (#[0-9a-f]{6})`))![1];

describe("vidro", () => {
  it("vale nas três telas aprovadas, e a ficha da OS e as outras seguem como estavam", () => {
    for (const t of ["/dashboard", "/os", "/os/", "/kanban"]) expect(ehTelaDeVidro(t), t).toBe(true);
    for (const t of ["/os/123", "/financeiro", "/whatsapp", "/"]) expect(ehTelaDeVidro(t), t).toBe(false);
  });

  it("o fumê vale nos dois temas: o <main> recebe dark junto", () => {
    expect(readFileSync("src/routes/_authenticated/route.tsx", "utf8")).toContain('"dark tela-vidro"');
    expect(CSS.indexOf("\n.tela-vidro {")).toBeGreaterThan(CSS.indexOf("\n.dark {"));
  });

  it("a letra lê bem no vidro e no cartão cheio, mesmo com foto clara atrás", () => {
    const b = bloco(".tela-vidro");
    // Pior caso: branco puro da foto atrás do fumê (72%), já desfocado.
    const [r, g, bl, a] = b.match(/--card: rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/)!.slice(1).map(Number);
    const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
    const pior = `#${[r, g, bl].map((c) => hex(c * a + 255 * (1 - a))).join("")}`;
    expect(razao(cor(b, "foreground"), pior)).toBeGreaterThanOrEqual(4.5);
    for (const n of ["foreground", "muted-foreground", "status-cyan", "status-amber", "status-positive", "destructive"]) expect(razao(cor(b, n), "#14171f"), n).toBeGreaterThanOrEqual(7);
    for (const p of b.match(/--vidro-cheio: ([^;]+);/)![1].match(/#[0-9a-f]{6}/g)!) expect(razao("#ffffff", p), p).toBeGreaterThanOrEqual(4.5);
    expect(razao(cor(b, "primary-foreground"), cor(b, "primary"))).toBeGreaterThanOrEqual(4.5);
  });

  it("quem pede menos transparência recebe cartão sólido", () => {
    expect(CSS).toContain("prefers-reduced-transparency: reduce");
  });
});

describe("gráficos do Painel", () => {
  it("OS por etapa usa os nomes do quadro e só conta as abertas", () => {
    const r = osPorEtapa([{ status: "em_impressao" }, { status: "em_corte" }, { status: "entrada" }, { status: "faturado" }, { status: "concluido" }, { status: "cancelado" }]);
    expect(r.find((e) => e.etapa === "Produção")?.qtd).toBe(2);
    expect(r.reduce((s, e) => s + e.qtd, 0)).toBe(3);
  });

  it("tempo por etapa mede dias entre etapas e ignora a passagem que não terminou", () => {
    const h = (os_id: string, status_novo: string, dia: number) => ({ os_id, status_novo, mudou_em: `2026-12-0${dia}T12:00:00Z` });
    const r = diasPorEtapa([h("a", "em_corte", 3), h("a", "entrada", 1), h("a", "em_impressao", 2), h("a", "em_acabamento", 6), h("b", "entrada", 1), h("b", "design", 4)]);
    expect(r).toEqual([
      { etapa: "Atendimento", dias: 2, passagens: 2 },
      { etapa: "Produção", dias: 4, passagens: 1 },
    ]);
  });

  it("horas por máquina soma só o apontamento encerrado", () => {
    const a = (maquina_id: string, finalizado_em: string | null) => ({ maquina_id, iniciado_em: "2026-12-01T10:00:00Z", finalizado_em });
    expect(
      horasPorMaquina([a("1", "2026-12-01T12:30:00Z"), a("1", null), a("2", "2026-12-01T13:00:00Z")], [{ id: "1", nome: "Laser" }, { id: "2", nome: "Plotter" }, { id: "3", nome: "Prensa" }]),
    ).toEqual([{ maquina: "Plotter", horas: 3 }, { maquina: "Laser", horas: 2.5 }]);
  });

  it("entradas e saídas: só o realizado, com estorno abatendo, no mês certo", () => {
    const l = (data: string, tipo: string, valor: number, realizado = true) => ({ data, tipo, valor, realizado });
    expect(
      entradasESaidas([l("2026-12-01", "entrada", 100), l("2026-12-31", "entrada", -30), l("2026-11-30", "saida", 40), l("2026-12-02", "saida", 9, false), l("2026-01-01", "entrada", 7)], [{ chave: "2026-11", rotulo: "nov" }, { chave: "2026-12", rotulo: "dez" }]),
    ).toEqual([{ mes: "nov", entradas: 0, saidas: 40 }, { mes: "dez", entradas: 70, saidas: 0 }]);
  });

  it("faturamento por dia: dia de Macapá, sem cancelada, sem outro mês", () => {
    const o = (created_at: string, valor_total: number, status = "entrada") => ({ created_at, valor_total, status });
    // 02:00 UTC do dia 3 ainda é dia 2 em Macapá.
    const r = vendidoPorDia([o("2026-12-03T02:00:00Z", 100), o("2026-12-03T15:00:00Z", 300), o("2026-12-03T15:00:00Z", 999, "cancelado"), o("2026-11-30T15:00:00Z", 50)], "2026-12-04");
    expect(r.dias.map((d) => d.valor)).toEqual([0, 100, 300, 0]);
    expect([r.total, r.quantas, r.media, r.maior?.rotulo]).toEqual([400, 2, 200, "03/12"]);
  });

  it("só os picos separados levam o valor escrito", () => {
    const dias = [1, 9, 1, 8, 1, 1, 7, 0].map((valor, i) => ({ data: "", rotulo: String(i), valor }));
    expect(picos(dias)).toEqual([1, 6]);
    expect(picos([{ data: "", rotulo: "a", valor: 0 }])).toEqual([]);
  });

  it("contas do mês separa paga, vencida, de hoje e a vencer, no dia do vencimento", () => {
    const c = (dia: string, valor: number, status: string) => ({ vencimento: `2026-12-${dia}`, valor, status, data_pagamento: null });
    const r = contasDoMes([c("01", 10, "paga"), c("02", 20, "atrasada"), c("04", 30, "aberta"), c("31", 40, "aberta"), c("30", 5, "paga"), c("04", 99, "cancelada")], "2026-12-04");
    expect([r.pago, r.vencido, r.deHoje, r.aVencer, r.dias.length]).toEqual([15, 20, 30, 70, 31]);
    expect(r.dias.filter((d) => d.folga).slice(0, 2).map((d) => d.rotulo)).toEqual(["05/12", "06/12"]);
  });

  it("no caixa, a conta sai no mês em que foi paga, não no do vencimento", () => {
    const c = (vencimento: string, data_pagamento: string | null, valor: number, status = "paga") => ({ vencimento, data_pagamento, valor, status });
    const linhas = saidasDasContas([c("2026-11-28", "2026-12-02", 100), c("2027-01-05", "2026-12-20", 50), c("2026-12-10", null, 7), c("2026-12-11", null, 999, "aberta")]);
    expect(entradasESaidas(linhas, [{ chave: "2026-11", rotulo: "nov" }, { chave: "2026-12", rotulo: "dez" }]).map((m) => m.saidas)).toEqual([0, 157]);
  });

  it("OS que pedem atenção: só as abertas, e a sem prazo fica à parte", () => {
    const o = (prazo_entrega: string | null, status = "entrada") => ({ prazo_entrega, status });
    expect(
      osQuePedemAtencao([o("2026-12-01"), o("2026-12-01", "faturado"), o("2026-12-04"), o("2026-12-05"), o("2026-12-09"), o(null)], new Date(2026, 11, 4, 9)),
    ).toEqual({ atrasadas: 1, hoje: 1, amanha: 1, semPrazo: 1, total: 3 });
  });

  it("o painel não volta a inventar hora nem a usar rosca", () => {
    expect(DASH).not.toContain("horas: 0");
    expect(DASH).not.toContain("PieChart");
    expect(DASH).not.toContain("tempoMedioPorEtapa");
  });
});

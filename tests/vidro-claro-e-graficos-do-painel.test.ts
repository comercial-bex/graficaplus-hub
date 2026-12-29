import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { diasPorEtapa, entradasESaidas, horasPorMaquina, osPorEtapa } from "../src/domain/painel/graficos";
import { ehTelaDeVidro } from "../src/lib/tela-vidro";

/** Vidro claro no Painel, nas OS e no Quadro, e os gráficos que mentiam (28/12/2026). */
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

  it("a letra lê bem no fundo e nas duas pontas do cabeçalho, nos dois temas", () => {
    for (const nome of [".tela-vidro", ".dark .tela-vidro"]) {
      const b = bloco(nome);
      const fundo = b.match(/background-color: (#[0-9a-f]{6})/)![1];
      expect(razao(cor(b, "foreground"), fundo)).toBeGreaterThanOrEqual(7);
      expect(razao(cor(b, "muted-foreground"), fundo)).toBeGreaterThanOrEqual(4.5);
      const pontas = b.match(/--vidro-titulo: linear-gradient\(100deg, (#[0-9a-f]{6}), (#[0-9a-f]{6})\)/)!;
      for (const p of [pontas[1], pontas[2]]) expect(razao(cor(b, "vidro-titulo-letra"), p), p).toBeGreaterThanOrEqual(4.5);
    }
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

  it("o painel não volta a inventar hora nem a usar rosca", () => {
    expect(DASH).not.toContain("horas: 0");
    expect(DASH).not.toContain("PieChart");
    expect(DASH).not.toContain("tempoMedioPorEtapa");
  });
});

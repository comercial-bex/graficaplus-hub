import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const banco = vi.hoisted(() => ({ rpcs: [] as string[], tabelas: [] as string[] }));
vi.mock("@/integrations/supabase/client", () => {
  const resposta = (data: unknown) => {
    const q: Record<string, unknown> = {};
    for (const m of ["select", "eq", "in"]) q[m] = () => q;
    q.single = () => Promise.resolve({ data: { id: "os", numero: 7, estoque_baixado: false }, error: null });
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ data, error: null }).then(ok);
    return q;
  };
  return {
    supabase: {
      from: (t: string) => {
        banco.tabelas.push(t);
        return resposta(t === "materiais" ? [{ id: "m1", nome: "Lona", estoque: 10, unidade: "m2" }] : []);
      },
      rpc: (nome: string) => {
        banco.rpcs.push(nome);
        return Promise.resolve({ data: nome === "material_previsto_para_baixa" ? [{ material_id: "m1", os_item_id: "i1", quantidade: 2 }] : null, error: null });
      },
    },
  };
});

import { calcularConsumoPrevisto } from "../src/lib/estoque-baixa";
import { comFila, maquinasQueNaoAlcancam, textoDaFila } from "../src/domain/maquinas/fila";
import { SEM_RESPOSTA, fraseDaAprovacao } from "../src/domain/orcamentos/como-aprovou";

describe("baixa por quem trabalhou na OS", () => {
  it("lê a previsão sem custo, sem tocar a tabela que tem custo", async () => {
    const plano = await calcularConsumoPrevisto("os", true);
    expect(plano.linhas).toMatchObject([{ material_id: "m1", quantidade_sugerida: 2, estoque_atual: 10 }]);
    expect(banco.rpcs).toContain("material_previsto_para_baixa");
    expect(banco.tabelas).not.toContain("os_materiais_previstos");
  });
  it("a migração não devolve custo nem dá estoque.exit ao operador", () => {
    const m = readFileSync("supabase/migrations/20261223120000_baixa_do_operador_fila_e_lembretes.sql", "utf8");
    expect(m).not.toContain("custo_unitario");
    expect(m).not.toContain("INSERT INTO public.perfil_permissoes");
  });
});

describe("fila das máquinas", () => {
  const f = (maquina: string, horas_na_fila: number, livre_em: string) => ({ maquina_id: maquina, maquina, horas_na_fila, os_na_fila: 2, livre_em });
  const filas = [f("Laser", 3, "2026-12-23"), f("Plotter", 30.5, "2026-12-28"), f("UV", 0, "2026-12-23")];
  it("mostra só quem tem fila, a mais cheia primeiro", () => {
    expect(comFila(filas).map((x) => x.maquina)).toEqual(["Plotter", "Laser"]);
    expect(textoDaFila(filas[1], "2026-12-23")).toBe("Plotter: 30,5 h em 2 OS, livre a partir de 28/12/2026");
    expect(textoDaFila(filas[0], "2026-12-23")).toContain("cabe trabalho novo hoje");
  });
  it("máquina em manutenção aparece como parada, nunca como livre", () => {
    const parada = { ...f("UV", 0, "2026-12-23"), os_na_fila: 0, em_manutencao: true };
    expect(comFila([parada])).toHaveLength(1);
    expect(textoDaFila(parada, "2026-12-23")).toContain("em manutenção");
    expect(textoDaFila({ ...f("UV", 2, "2026-12-23"), os_na_fila: 0 }, "2026-12-23")).toContain("2 h reservadas");
  });
  it("avisa quando a data prometida vem antes de a máquina ficar livre", () => {
    expect(maquinasQueNaoAlcancam(filas, "2026-12-24").map((x) => x.maquina)).toEqual(["Plotter"]);
    expect(maquinasQueNaoAlcancam(filas, "2026-12-28")).toEqual([]);
    expect(maquinasQueNaoAlcancam(filas, null)).toEqual([]);
  });
});

describe("como o cliente aprovou", () => {
  it("diz o canal e o que a pessoa escreveu", () => {
    expect(fraseDaAprovacao({ canal: "telefone", quem: " A dona ligou. " })).toBe("Aprovado pela equipe: o cliente confirmou por telefone. A dona ligou.");
    expect(() => fraseDaAprovacao(SEM_RESPOSTA)).toThrow();
  });
});

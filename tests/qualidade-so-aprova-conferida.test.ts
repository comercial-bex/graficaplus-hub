import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { motivoParaNaoRegistrar } from "../src/domain/qualidade/decidir-inspecao";

/** Pedido do dono em 23/12/2026: "Aprovado" sem nenhum item conferido não vale como inspeção. */
const itens = ["Cor confere", "Quantidade bate"];

describe("decidir a inspeção", () => {
  it("aprovado exige ao menos um item marcado", () => {
    expect(motivoParaNaoRegistrar("aprovado", itens, {}, "ok, vi")).toContain("Marque");
    expect(motivoParaNaoRegistrar("aprovado", itens, { "Cor confere": true }, "")).toBeNull();
  });
  it("sem lista cadastrada, aprovado segue possível", () => {
    expect(motivoParaNaoRegistrar("aprovado", [], {}, "")).toBeNull();
  });
  it("ressalva, refazer e reprovar exigem o motivo", () => {
    for (const r of ["aprovado_com_ressalva", "retrabalho", "reprovado"] as const) {
      expect(motivoParaNaoRegistrar(r, itens, {}, "  "), r).toBeTruthy();
      expect(motivoParaNaoRegistrar(r, itens, {}, "risco na borda"), r).toBeNull();
    }
  });
  it("a tela e o banco usam a mesma regra", () => {
    expect(readFileSync("src/components/os/qualidade-card.tsx", "utf8")).toContain("motivoParaNaoRegistrar(resultado");
    const sql = readFileSync("supabase/migrations/20261223230000_qualidade_so_aprova_conferida.sql", "utf8");
    expect(sql).toContain("p_resultado = 'aprovado'");
    // sem resposta nenhuma, quem manda é a lista cadastrada
    expect(sql).toContain("from public.qualidade_checklists c");
    expect(sql).toContain("p_resultado = 'aprovado_com_ressalva'");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  idsEstornados,
  situacaoDoEstorno,
  totalRecebido,
} from "../src/domain/financeiro/pagamentos-validos";

const pagamentos = [
  { id: "a", status: "pago", valor: 150 },
  { id: "b", status: "pago", valor: "300.00" },
  { id: "e", status: "cancelado", valor: -150, pagamento_estornado_id: "a" },
  { id: "p", status: "pendente", valor: 50 },
];

describe("estorno travado (22/12/2026)", () => {
  it("o estornado e a linha negativa não contam como recebido", () => {
    expect(totalRecebido(pagamentos)).toBe(300);
  });

  it("distingue a linha de estorno do pagamento estornado", () => {
    const ids = idsEstornados(pagamentos);
    expect(pagamentos.map((p) => situacaoDoEstorno(p, ids))).toEqual([
      "estornado",
      null,
      "linha_de_estorno",
      null,
    ]);
  });

  it("a migração trava o segundo estorno no banco e não altera dados", () => {
    const sql = readFileSync(
      new URL("../supabase/migrations/20261222100000_estorno_travado.sql", import.meta.url),
      "utf8",
    );
    expect(sql).toContain("CREATE UNIQUE INDEX IF NOT EXISTS pagamentos_um_estorno_por_pagamento");
    expect(sql).toContain("Este pagamento já foi estornado");
    expect(sql).toContain("tg_pagamento_estorno_travado");
    expect(sql).not.toMatch(/^\s*(UPDATE public\.pagamentos|DELETE FROM)/m);
  });
});

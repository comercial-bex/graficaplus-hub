import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { erroDeGravacao, NADA_GRAVADO } from "@/lib/gravacao";

describe("gravação conferida", () => {
  it("zero linhas é erro, mesmo quando o banco não reclamou", () => {
    expect(erroDeGravacao({ data: [], error: null })?.message).toBe(NADA_GRAVADO);
    expect(erroDeGravacao({ data: null, error: null })?.message).toBe(NADA_GRAVADO);
  });

  it("com linha gravada não há erro, e o erro do banco segue inteiro", () => {
    expect(erroDeGravacao({ data: [{ id: "1" }], error: null })).toBeNull();
    const doBanco = { code: "23P01", message: "conflicting key value" };
    expect(erroDeGravacao({ data: null, error: doBanco })).toBe(doBanco);
  });

  /**
   * Varre as telas: `update` e `delete` diretos precisam terminar em `.select(`,
   * senão a permissão recusada vira "Salvo" na tela.
   */
  it("nenhuma tela grava sem conferir as linhas", () => {
    // Aqui zero linhas é resultado normal: não havia o que trocar.
    const ZERO_LINHAS_E_NORMAL = [
      ".update({ padrao: false })",
      ".update({ principal: false })",
      ".update({ pais })",
      ".update({ ordem_kanban",
      'from("produto_acabamentos").delete()',
      'from("parceiro_orcamento_itens").delete()',
    ];
    const telas = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
    const semConferir: string[] = [];
    for (const f of telas) {
      const texto = readFileSync(join("src", f), "utf8");
      for (const m of texto.matchAll(/await [^;]*?\.from\([^;]*?\.(?:update|delete)\([^;]*?;/g)) {
        const trecho = m[0];
        if (/\.select\(|const /.test(trecho)) continue;
        if (ZERO_LINHAS_E_NORMAL.some((t) => trecho.includes(t))) continue;
        semConferir.push(`${f}: ${trecho.replace(/\s+/g, " ").slice(0, 90)}`);
      }
    }
    expect(semConferir).toEqual([]);
  });
});

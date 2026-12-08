import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * `orcamento_itens` dá SELECT coluna a coluna, e as views `_financeiro` e `_operacional` leem com a permissão de
 * quem chama. Coluna nova numa dessas views sem GRANT derruba a tela de itens para quase todo mundo (02/11/2026).
 */
describe("coluna nova em orcamento_itens", () => {
  const pasta = "supabase/migrations";
  const nomes = readdirSync(pasta).filter((n) => n >= "20261102");
  // desde 08/12/2026 o agente do Lovable grava as migrações em drizzle/migrations: as duas pastas contam
  const doLovable = readdirSync("drizzle/migrations").filter((n) => n.endsWith(".sql"));
  const todas = [
    ...nomes.map((n) => readFileSync(`${pasta}/${n}`, "utf8")),
    ...doLovable.map((n) => readFileSync(`drizzle/migrations/${n}`, "utf8")),
  ].join("\n");

  // Decisão escrita (07/12/2026): a origem do custo NÃO é liberada. Quem grava sem ver custo descobriria o custo do
  // produto por tentativa (o banco marca 'produto' quando o número bate). A leitura é pelo espelho financeiro.
  const semLeitura = ["custo_origem"];

  it("toda coluna acrescentada desde 02/11 tem a leitura liberada ou é decisão escrita", () => {
    const novas = [...todas.matchAll(/ALTER TABLE public\.orcamento_itens ADD COLUMN(?: IF NOT EXISTS)? (\w+)/g)].map((m) => m[1]);
    expect(novas).toContain("respostas");
    for (const coluna of novas) {
      if (semLeitura.includes(coluna)) {
        // Fora do GRANT, ela não pode ser lida de orcamento_itens por view nenhuma: derrubaria a tela.
        expect(todas, coluna).not.toMatch(new RegExp(`GRANT SELECT \\([^)]*\\b${coluna}\\b`));
        expect(todas, coluna).not.toMatch(new RegExp(`\\b(oi|i)\\.${coluna}\\b`));
        expect(todas, coluna).toContain(`oic.${coluna}`);
        continue;
      }
      expect(todas, `falta GRANT SELECT (${coluna})`).toMatch(new RegExp(`GRANT SELECT \\([^)]*\\b${coluna}\\b[^)]*\\)[^;]* ON public\\.orcamento_itens TO authenticated`));
    }
  });
});

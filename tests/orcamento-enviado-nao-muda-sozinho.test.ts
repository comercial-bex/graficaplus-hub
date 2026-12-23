import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const m = readFileSync("supabase/migrations/20261223204000_orcamento_enviado_nao_muda_sozinho.sql", "utf8");

describe("orçamento enviado só muda à mão (Harison, 23/12/2026)", () => {
  it("trocar o cliente só reaplica a tabela em rascunho", () => {
    expect(m).toContain("$b$NEW.status::text = 'rascunho'$b$");
  });
  it("a taxa de prazo de quem já foi enviado é a que o cliente recebeu", () => {
    expect(m).toMatch(/v_o\.status <> 'rascunho'[\s\S]*produto_snapshot ->> 'taxa_percentual'/);
  });
  it("gravação sem pessoa nem servidor não muda preço de item enviado", () => {
    expect(m).toContain("auth.uid() IS NULL AND COALESCE(auth.role(), '') = ''");
    expect(m).toContain("BEFORE UPDATE ON public.orcamento_itens");
  });
  it("AGENTS.md avisa quem for escrever a próxima migração", () => {
    expect(readFileSync("AGENTS.md", "utf8")).toContain("bex.correcao_de_orcamento");
  });
});

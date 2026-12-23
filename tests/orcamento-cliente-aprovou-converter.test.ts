import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { telaDoOrcamento } from "./apoio/tela-do-orcamento";

const tela = telaDoOrcamento();

describe("Cliente aprovou: converter em OS num clique", () => {
  it("aprova pela função do banco (com observação) antes de converter", () => {
    expect(tela).toContain('"aprovar_orcamento"');
    expect(tela).toContain("p_observacao: comoAprovou ?? null");
    expect(tela).toContain('converterEmOS(conferindo === "enviado", comoAprovou)');
    expect(tela).toContain('setConferindo("enviado")');
  });
  it("só aparece em orçamento enviado, para quem converte e aprova", () => {
    expect(tela).toContain('orc.status === "enviado" && podeConverter && hasPermission("orcamentos.approve")');
  });
  it("o botão antigo continua chamando sem aprovar", () => {
    expect(tela).toContain('setConferindo("aprovado")');
  });
});

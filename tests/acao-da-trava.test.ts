import { describe, expect, it } from "vitest";
import { acaoDaTrava } from "../src/domain/os/acao-da-trava";

describe("acaoDaTrava (diálogo Finalizar o pedido)", () => {
  it("o gestor valida o atendimento ali mesmo", () => {
    expect(acaoDaTrava("atendimento_nao_validado", true)).toBe("validar_atendimento");
  });
  it("quem não é gestor (inclusive o admin sem o papel) só pode pedir ao gestor", () => {
    expect(acaoDaTrava("atendimento_nao_validado", false)).toBe("pedir_validacao_ao_gestor");
  });
  it("as outras travas não ganham botão (arte, arquivo final, pagamento, material)", () => {
    for (const codigo of ["arte_nao_aprovada", "sem_arquivo_final", "sem_pagamento", "material_insuficiente", "sem_responsavel"]) {
      expect(acaoDaTrava(codigo, true)).toBeNull();
      expect(acaoDaTrava(codigo, false)).toBeNull();
    }
  });
});

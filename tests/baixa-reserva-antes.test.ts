import { beforeEach, describe, expect, it, vi } from "vitest";

// Banco de mentira: guarda a ordem das chamadas e responde o que o teste mandar.
const banco = vi.hoisted(() => ({
  chamadas: [] as string[],
  respostas: {} as Record<string, { data: unknown; error: { message: string } | null }>,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (nome: string) => {
      banco.chamadas.push(nome);
      return Promise.resolve(banco.respostas[nome] ?? { data: null, error: null });
    },
  },
}));

import { aplicarBaixaEstoque } from "../src/lib/estoque-baixa";

const consumo = [{ material_id: "m1", quantidade: 2 }];

describe("a baixa reserva o material antes de baixar", () => {
  beforeEach(() => {
    banco.chamadas = [];
    banco.respostas = {};
  });

  it("chama a reserva primeiro: material que chegou depois da OS não tinha reserva", async () => {
    await aplicarBaixaEstoque("os1", consumo, null);
    expect(banco.chamadas.slice(0, 2)).toEqual(["reservar_materiais_os", "baixar_estoque_os"]);
  });

  it("a recusa da reserva não impede a baixa", async () => {
    banco.respostas.reservar_materiais_os = { data: null, error: { message: "sem permissão" } };
    await aplicarBaixaEstoque("os1", consumo, null);
    expect(banco.chamadas).toContain("baixar_estoque_os");
  });
});

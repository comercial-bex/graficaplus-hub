import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cadeia: any = {
    middleware: () => cadeia,
    inputValidator: () => cadeia,
    handler: () => async () => undefined,
  };
  return { createServerFn: () => cadeia };
});

import {
  lerPesquisaDoBanco,
  lerRespostaDoBanco,
  podeEnviarPesquisa,
  situacaoDaPesquisa,
  tokenDaPesquisaValido,
} from "../src/domain/pos-venda/pesquisa";
import { executarEnvioDaPesquisa } from "../src/lib/api/pesquisa.functions";

/** O SQL de verdade é provado em Postgres por docs/ensaio-pesquisa-do-pos-venda/rodar.sh. */
const PESQUISA = "11111111-1111-4111-8111-111111111111";
const admin = (r: { data?: unknown; error?: unknown }) => ({
  rpc: vi.fn(async () => ({ data: null, error: null, ...r })),
});

describe("situação da pesquisa", () => {
  it("só envia o que ainda não foi ou não saiu", () => {
    expect(
      ["agendada", "na_fila", "enviada", "falhou", "respondida"].filter(podeEnviarPesquisa),
    ).toEqual(["agendada", "falhou"]);
  });
  it("na fila não aparece como enviada", () => {
    expect(situacaoDaPesquisa("na_fila").label).toBe("na fila");
    expect(situacaoDaPesquisa("falhou").label).toBe("não saiu");
  });
});

describe("leitura do que o banco devolve", () => {
  it("token só no formato do link", () => {
    expect(tokenDaPesquisaValido(PESQUISA)).toBe(true);
    for (const t of ["", "abc", `${PESQUISA}x`, null]) expect(tokenDaPesquisaValido(t)).toBe(false);
  });
  it("formato inesperado não vira link inválido nem resposta gravada", () => {
    expect(() => lerPesquisaDoBanco(null)).toThrow();
    expect(lerRespostaDoBanco(null).ok).toBe(false);
    expect(lerRespostaDoBanco({ ok: false, codigo: "ja_respondida" })).toEqual({
      ok: false,
      codigo: "ja_respondida",
    });
    expect(lerRespostaDoBanco({ ok: true, codigo: "ok" }).ok).toBe(true);
  });
});

describe("envio", () => {
  it("chama o banco com quem clicou e o endereço do servidor", async () => {
    const b = admin({ data: { fila_id: "f", mensagem_id: "m" } });
    expect(await executarEnvioDaPesquisa(b, "u", PESQUISA)).toEqual({
      filaId: "f",
      mensagemId: "m",
    });
    expect(b.rpc).toHaveBeenCalledWith("pesquisa_enviar", {
      p_usuario: "u",
      p_pesquisa_id: PESQUISA,
      p_origem: "https://bexprint.com.br",
    });
  });
  it("sem a migração diz que nada foi enviado; recusa do banco chega à tela", async () => {
    await expect(
      executarEnvioDaPesquisa(admin({ error: { code: "PGRST202", message: "x" } }), "u", PESQUISA),
    ).rejects.toThrow("Nada foi enviado");
    await expect(
      executarEnvioDaPesquisa(admin({ error: { message: "Cliente sem telefone" } }), "u", PESQUISA),
    ).rejects.toThrow("Cliente sem telefone");
    await expect(executarEnvioDaPesquisa(admin({ data: {} }), "u", PESQUISA)).rejects.toThrow(
      "não devolveu a fila",
    );
  });
});

describe("tela do Pós-venda", () => {
  const tela = readFileSync("src/routes/_authenticated/pos-venda.tsx", "utf8");
  it("não marca enviada por conta própria e pede confirmação", () => {
    expect(tela).not.toMatch(/status: "enviada"/);
    expect(tela).toContain("setParaEnviar(p)");
    expect(tela).toContain("Enviar a pesquisa pelo WhatsApp?");
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Contrato da migração, lido como texto. O comportamento foi provado no banco vivo, em transação desfeita. */
const sql = readFileSync(
  join(__dirname, "..", "supabase", "migrations", "20261226100000_conversa_so_liga_a_os_do_cliente.sql"),
  "utf8",
);

describe("conversa do WhatsApp e OS", () => {
  it("não liga a OS à conversa de quem é da equipe", () => {
    const gatilho = sql.slice(sql.indexOf("_wa_mensagem_liga_entidade()"));
    const guarda = gatilho.indexOf("_wa_telefone_da_equipe(c.telefone_normalizado)");
    expect(guarda).toBeGreaterThan(0);
    expect(guarda).toBeLessThan(gatilho.indexOf("SET os_id = v_os"));
  });

  it("só troca a OS ligada quando a antiga está encerrada e a nova está aberta", () => {
    expect(sql).toContain("public._wa_os_encerrada(os_id) AND NOT public._wa_os_encerrada(v_os)");
  });

  it("o conserto não apaga arquivo, só tira a ligação", () => {
    expect(sql).not.toMatch(/\bDELETE\s+FROM\b/i);
    expect(sql).toMatch(/UPDATE public\.arquivos a SET os_id = NULL\s+WHERE/);
  });
});

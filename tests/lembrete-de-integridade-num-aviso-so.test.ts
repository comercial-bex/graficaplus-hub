import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  "supabase/migrations/20261223020000_lembrete_de_integridade_num_aviso_so.sql",
  "utf8",
);

describe("lembrete de integridade dos orçamentos num aviso só", () => {
  it("todo lembrete vai no resumo, urgente ou não", () => {
    expect(sql).toContain(
      "v_acao = 'lembrete' OR (NOT r.urgente AND v_dobrar) OR v_individuais >= v_limite",
    );
  });

  it("conta por dia de Belém, para tudo cair na mesma rodada", () => {
    expect(sql).toContain(
      "(al.avisado_em AT TIME ZONE 'America/Belem')::date <= public.hoje_br() - CASE WHEN a.urgente THEN 1 ELSE 7 END",
    );
  });

  it("resumo recusado volta como resumo", () => {
    expect(sql).toContain("CASE WHEN al.em_resumo THEN 'lembrete' ELSE 'reenviar' END");
  });

  it("continua falando só com o grupo da equipe", () => {
    const destinos = [...sql.matchAll(/enfileirar_notificacao\('whatsapp', ([^,]+), NULL,/g)].map(
      (m) => m[1],
    );
    expect(destinos).toEqual(["v_grupo", "v_grupo"]);
  });
});

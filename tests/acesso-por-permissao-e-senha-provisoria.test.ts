import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Duas travas de 08/12/2026: regras restritivas por permissão e senha provisória que se apaga sozinha. */
const migracao = (nome: string) =>
  readFileSync(new URL(`../drizzle/migrations/${nome}.sql`, import.meta.url), "utf8");

describe("acesso por permissão", () => {
  const sql = migracao("0017_restringir_acesso_por_permissao");
  it("só soma regra restritiva, nunca abre acesso", () => {
    expect(sql).toContain("AS RESTRICTIVE FOR %s TO authenticated");
    expect(sql).not.toMatch(/AS PERMISSIVE|TO anon|DISABLE ROW LEVEL/i);
  });
  it("quem não gerencia o WhatsApp não grava na fila de avisos", () => {
    expect(sql).toContain("('notificacoes_fila','=fila','whatsapp.manage','whatsapp.manage','whatsapp.manage')");
  });
  it("o aviso de ordem de serviço continua visível para quem move o Kanban", () => {
    expect(sql).toContain("entidade = ''ordem_servico''");
    expect(sql).toContain("''kanban.move''");
  });
  it("dar baixa e cancelar aviso passam a exigir permissão", () => {
    expect(sql).toContain("public.avisar_manualmente(uuid,text)");
    expect(sql).toContain("public.cancelar_aviso(uuid,text)");
  });
});

describe("senha provisória some sozinha", () => {
  const sql = migracao("0018_senha_provisoria_some_sozinha");
  it("só mexe em aviso já encerrado e com mais de 24 horas", () => {
    expect(sql).toContain("n.created_at < now() - interval '24 hours'");
    expect(sql).toContain("n.status::text IN ('enviado', 'cancelado', 'falha')");
    expect(sql).toContain("p.status::text NOT IN ('enviado', 'cancelado', 'falha')");
  });
  it("alcança a fila, a mensagem enviada e o eco nos eventos brutos", () => {
    expect(sql).toContain("public.ocultar_senha_provisoria_do_parceiro(v_parceiro)");
    expect(sql).toContain("FROM public.whatsapp_mensagens m");
    expect(sql).toContain("UPDATE public.whatsapp_webhook_eventos");
  });
  it("fica fechada para visitante e usuário logado e roda de hora em hora", () => {
    expect(sql).toContain("FROM PUBLIC, anon, authenticated;");
    expect(sql).toContain("cron.schedule('senha-provisoria-some', '25 * * * *'");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { extratoAtrasado, motivosDaLinha, semOrigem } from "@/domain/financeiro/origem-do-extrato";
import { acaoEm, contarFilas, diaDaAcao, filaDoLead, filtrarPorFila } from "@/domain/crm/proxima-acao";

const migracao = readFileSync("supabase/migrations/20261223100000_ligacoes_do_diagnostico.sql", "utf8");

describe("origem da linha do extrato", () => {
  it("a tela oferece exatamente os motivos que o banco aceita", () => {
    for (const tipo of ["entrada", "saida"]) {
      const lista = migracao.match(new RegExp(`tipo = '${tipo}' AND motivo_extrato IN\\s*\\(([^)]+)\\)`))![1];
      expect(motivosDaLinha(tipo).map((m) => m.valor)).toEqual([...lista.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]));
    }
  });
  it("só a linha solta do extrato pede origem", () => {
    const base = { origem: "extrato", tipo: "entrada", valor: 1, pagamento_id: null, conta_pagar_id: null };
    expect(semOrigem(base)).toBe(true);
    expect(semOrigem({ ...base, motivo_extrato: "outro" })).toBe(false);
    expect(semOrigem({ ...base, pagamento_id: "p" })).toBe(false);
    expect(semOrigem({ ...base, origem: "manual" })).toBe(false);
  });
  it("avisa depois de 7 dias, pela conta mais em dia", () => {
    const contas = [{ ultimo_lancamento: "2026-11-16" }, { ultimo_lancamento: null }];
    expect(extratoAtrasado(contas, "2026-12-23")).toEqual({ ate: "2026-11-16", dias: 37 });
    expect(extratoAtrasado(contas, "2026-11-23")).toBeNull();
    expect(extratoAtrasado([{ ultimo_lancamento: null }], "2026-12-23")).toBeNull();
  });
});

describe("próxima ação do contato", () => {
  const hoje = "2026-12-23";
  const l = (status: string, dia?: string) => ({ status, proxima_acao: dia ? "ligar" : null, proxima_acao_em: dia ? acaoEm(dia) : null });
  it("o dia escolhido é o dia lido, em Belém", () => {
    expect(diaDaAcao(acaoEm(hoje))).toBe(hoje);
    expect(diaDaAcao("2026-12-24T02:00:00Z")).toBe(hoje);
  });
  it("separa atrasada, hoje, futura e sem ação; encerrado não entra", () => {
    expect(filaDoLead(l("novo", "2026-12-22"), hoje)).toBe("atrasada");
    expect(filaDoLead(l("novo", hoje), hoje)).toBe("hoje");
    expect(filaDoLead(l("orcamento", "2026-12-24"), hoje)).toBe("futura");
    expect(filaDoLead(l("novo"), hoje)).toBe("sem_acao");
    expect(filaDoLead(l("ganho"), hoje)).toBeNull();
  });
  it("conta e filtra pela mesma regra", () => {
    const leads = [l("novo", "2026-12-22"), l("novo"), l("perdido"), l("novo", "2026-12-30")];
    expect(contarFilas(leads, hoje)).toEqual({ todos: 4, atrasada: 1, hoje: 0, sem_acao: 1 });
    expect(filtrarPorFila(leads, "sem_acao", hoje)).toHaveLength(1);
  });
});

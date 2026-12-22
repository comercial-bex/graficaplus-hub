import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { problemaDoHorario } from "@/domain/maquinas/manutencao";

/**
 * Comissão e manutenção chegam ao Caixa pela conta a pagar (22/12/2026). As regras do banco são provadas pelo ensaio
 * num Postgres 16 descartável; aqui se confere que as telas usam as portas certas.
 */
const ler = (c: string) => readFileSync(c, "utf8");

describe("telas", () => {
  it("a comissão vira conta a pagar, e a tela não marca mais como paga direto", () => {
    const tela = ler("src/components/financeiro/comissoes-panel.tsx");
    expect(tela).toContain('"comissoes_gerar_contas"');
    expect(tela).not.toContain('"comissoes_pagar"');
  });

  it("a saída do extrato é ligada à conta paga ao importar e ao pagar", () => {
    for (const c of [
      "src/routes/_authenticated/contas-bancarias.tsx",
      "src/components/financeiro/contas-a-pagar/use-conta-a-pagar.ts",
    ]) {
      expect(ler(c), c).toContain('rpc("conciliar_extrato_com_contas_pagas", { p_aplicar: true })');
    }
  });

  it("o bloqueio da manutenção não muda de situação pela agenda", () => {
    expect(ler("src/routes/_authenticated/maquinas-agenda.tsx")).toContain("podeOperar && !a.manutencao_id &&");
  });

  it("o horário da manutenção precisa de início e fim, nessa ordem", () => {
    expect(problemaDoHorario("2026-12-28T09:00", "2026-12-28T11:00")).toBeNull();
    expect(problemaDoHorario("2026-12-28T11:00", "2026-12-28T11:00")).toMatch(/depois do início/);
    expect(problemaDoHorario("", "2026-12-28T11:00")).toMatch(/Informe/);
  });
});

describe.skipIf(!existsSync("/usr/lib/postgresql/16/bin/initdb"))("o ensaio num Postgres 16 descartável", () => {
  it("roda todos os cenários até o fim", { timeout: 90_000 }, () => {
    const saida = execFileSync("bash", ["-c", "bash docs/ensaio-comissao-e-manutencao/rodar.sh 2>&1"], {
      encoding: "utf8",
    });
    expect(saida).toContain("== ENSAIO COMPLETO");
  });
});

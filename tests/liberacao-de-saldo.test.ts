import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  motivoValido,
  resumoDoSaldo,
  type SituacaoDoSaldo,
} from "../src/domain/os/saldo-em-aberto";

const base: SituacaoDoSaldo = {
  numero: 1001,
  cliente: "Cliente de ensaio",
  finalidade: "venda",
  status_os: "aguardando_retirada",
  ve_valores: true,
  pode_decidir: false,
  tem_saldo: true,
  liberado: false,
  total: 500,
  recebido: 0,
  saldo: 500,
  vencimento: "2026-11-10",
  vencido_do_cliente: 500,
  pagamentos: [],
  pedidos: [],
};
const pedido = {
  id: "p",
  status: "solicitada" as const,
  motivo: "paga na sexta",
  solicitante: "A",
  solicitado_em: "2026-12-22T12:00:00Z",
  saldo: 500,
  autorizador: null,
  decidido_em: null,
  justificativa: null,
};

describe("entrega com saldo devedor (22/12/2026)", () => {
  it("OS aberta com saldo pede autorização; com pedido pendente, espera o gestor", () => {
    expect(resumoDoSaldo(base).podePedir).toBe(true);
    const r = resumoDoSaldo({ ...base, pedidos: [pedido] });
    expect(r.podePedir).toBe(false);
    expect(r.pendente?.id).toBe("p");
  });

  it("concluída com saldo vira pendência do Financeiro e não pede mais nada", () => {
    const r = resumoDoSaldo({ ...base, status_os: "concluido", liberado: true });
    expect(r.titulo).toContain("Financeiro");
    expect(r.podePedir).toBe(false);
  });

  it("sem saldo e sem histórico não aparece", () => {
    expect(resumoDoSaldo({ ...base, tem_saldo: false }).mostrar).toBe(false);
    expect(motivoValido("   curto   ")).toBe(false);
  });

  it("a liberação não escreve em dinheiro nenhum", () => {
    const sql = readFileSync(
      new URL(
        "../supabase/migrations/20261222110000_liberacao_de_entrega_com_saldo.sql",
        import.meta.url,
      ),
      "utf8",
    );
    expect(sql).not.toMatch(
      /(INSERT INTO|UPDATE|DELETE FROM)\s+public\.(pagamentos|parcelas_receber|contas_receber|caixa_movimentos)\b/,
    );
    expect(sql).toContain("Só o gestor decide a liberação.");
  });
});

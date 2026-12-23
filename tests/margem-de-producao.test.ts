import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { custoDaPecaParaMargem, lerCustoDeProducao, margemDoItem, margemDoOrcamento } from "../src/domain/orcamentos/margem-de-producao";
import { leituraReal, lerCustoReal } from "../src/domain/precos/custo-real";
import { fecharPreco } from "../src/domain/impressao3d/preco";
import { D } from "../src/domain/impressao3d/decimal";

const producao = { custo_producao: 21, taxa: 0.0775 };

describe("margem pelo custo de produção", () => {
  it("o adesivo de R$ 69,90 mostra 62,2%, e não 87% nem 67,4%", () => {
    const r = margemDoOrcamento(69.9, 9.21, { custo: 21, taxa: 0.0775 });
    expect(r.margem).toBeCloseTo(62.2, 1);
    expect(r.completa).toBe(true);
    expect(margemDoItem(69.9, 21, 0.0775)).toBeCloseTo(62.2, 1);
    const real = lerCustoReal({ custo_producao: "21.00", custo_real: "22.76" });
    const l = { real, margem_minima: 40, taxas: { impostoVendaPct: 6, taxaCartaoPct: 3.5 } };
    expect(leituraReal(l, 69.9).margem).toBe(62.2);
    // Sem as taxas lidas, a diferença entre os dois custos do banco dá a mesma conta.
    expect(leituraReal({ ...l, taxas: null }, 69.9).margem).toBe(62.2);
  });

  it("item sem custo: diz que a conta é só do material", () => {
    expect(margemDoOrcamento(100, 40, { custo: null })).toEqual({ custo: 40, margem: null, completa: false });
    expect(margemDoOrcamento(0, 0, null).margem).toBeNull();
  });

  it("custo da peça: área, o maior entre digitado e produção, e custo calculado como está", () => {
    expect(custoDaPecaParaMargem({ custoUnitario: 18.42, origem: "produto", producao, areaPorPeca: 2 })).toBe(42);
    expect(custoDaPecaParaMargem({ custoUnitario: 60, origem: "manual", producao, areaPorPeca: 2 })).toBe(60);
    expect(custoDaPecaParaMargem({ custoUnitario: 9, origem: "calculado", producao, areaPorPeca: null })).toBe(9);
    expect(custoDaPecaParaMargem({ custoUnitario: 9, origem: null, producao: null, areaPorPeca: null })).toBe(9);
  });

  it("resposta estranha do banco vira nulo, nunca zero", () => {
    expect(lerCustoDeProducao(null)).toBeNull();
    expect(lerCustoDeProducao({ custo_producao: 0 })).toBeNull();
    expect(lerCustoDeProducao({ custo_producao: "21.0", taxa: "0.0775" })).toEqual(producao);
  });

  it("3D: imposto e cartão saem do lucro e o preço não muda", () => {
    const sem = fecharPreco(D(50), 2, 1);
    const com = fecharPreco(D(50), 2, 1, 0, 0.0775);
    expect(com.preco.toNumber()).toBe(sem.preco.toNumber());
    expect(com.margem.toNumber()).toBeCloseTo(0.4225, 4);
  });
});

describe("migração do custo único", () => {
  const sql = readFileSync("supabase/migrations/20261223200000_um_custo_so_para_margem_e_desconto.sql", "utf8");
  it("não muda preço, orçamento nem fila de mensagem", () => {
    expect(sql).not.toMatch(/UPDATE\s+public\./i);
    expect(sql).not.toMatch(/INSERT INTO public\.(?!produto_materiais)/i);
    expect(sql).not.toMatch(/whatsapp|notificac/i);
  });
  it("só quem vê o financeiro lê o custo", () => {
    expect(sql).toContain("NOT public.can_see_financials(auth.uid())");
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.custo_de_producao_do_produto(uuid) FROM PUBLIC, anon");
  });
});

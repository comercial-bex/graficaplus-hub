import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contaDoCadastro, lerCustosDeProducao, numeroDaPlanilha, skuDaCopia } from "../src/domain/catalogo/margem-do-cadastro";
import { custoDaPecaParaMargem, lerCustoDeProducao } from "../src/domain/orcamentos/margem-de-producao";
import { precoQueCumpreAMargem } from "../src/domain/catalogo/novo-produto-em-passos";
import { parseCSV } from "../src/lib/produtos-catalogo";
import { custoDaPecaPeloCadastro } from "../src/domain/orcamentos/custo-do-item";

const base = { materialNaTela: 9.21, materialNoBanco: 9.21, preco: 69.9, margemMinima: 40 };

describe("margem do cadastro", () => {
  it("o adesivo de R$ 69,90 mostra 62%, e não 87%", () => {
    const c = contaDoCadastro({ ...base, producao: { custo: 21, taxa: 0.0775 } });
    expect(c.margem).toBeCloseTo(62.2, 1);
    expect(c.completa).toBe(true);
    // O piso cumpre a margem mínima, e um centavo a menos já não cumpre.
    const em = (preco: number) => contaDoCadastro({ ...base, preco, producao: { custo: 21, taxa: 0.0775 } }).margem!;
    expect(em(c.piso!)).toBeGreaterThanOrEqual(40);
    expect(em(c.piso! - 0.01)).toBeLessThan(40);
  });
  it("a margem acompanha o custo digitado antes de salvar", () => {
    const c = contaDoCadastro({ ...base, materialNaTela: 14.21, producao: { custo: 21, taxa: 0 } });
    expect(c.custo).toBeCloseTo(26, 6);
  });
  it("sem o custo de produção, avisa que a conta é só do cadastro", () => {
    const c = contaDoCadastro({ ...base, producao: null });
    expect(c.completa).toBe(false);
    expect(c.margem).toBeCloseTo(86.8, 1);
  });
  it("produto sem custo não entra no mapa", () => {
    const m = lerCustosDeProducao([{ produto_id: "a", custo_producao: "21.0", taxa: "0.0775" }, { produto_id: "b", custo_producao: 0 }]);
    expect(m.get("a")).toEqual({ custo: 21, taxa: 0.0775 });
    expect(m.has("b")).toBe(false);
    expect(lerCustosDeProducao(null).size).toBe(0);
  });
});

describe("kit por peça", () => {
  const medida = { largura: 2, altura: 1, areaMinima: null, temPrecoM2: true, unidadeDoProduto: "m²" };
  it("banner de 2 m² leva um bastão, e não dois", () => {
    expect(custoDaPecaPeloCadastro({ ...medida, custoMedio: 24.45, materialPorPeca: 5 })).toBe(43.9);
    expect(custoDaPecaPeloCadastro({ ...medida, custoMedio: 24.45 })).toBe(48.9);
    const producao = lerCustoDeProducao({ custo_producao: 38.52, taxa: 0, custo_por_peca: 5.75, material_por_peca: 5 })!;
    expect(custoDaPecaParaMargem({ custoUnitario: 0, origem: "produto", producao, areaPorPeca: 2 })).toBeCloseTo(71.29, 6);
  });
});

it("planilha: vírgula é decimal e texto não vira zero calado", () => {
  expect(numeroDaPlanilha("48,50")).toBe(48.5);
  expect(numeroDaPlanilha("R$ 1.234,56")).toBe(1234.56);
  expect(numeroDaPlanilha("48.50")).toBe(48.5);
  expect(numeroDaPlanilha("1.000")).toBe(1000);
  const [linha] = parseCSV("nome;custo_medio;preco_base\nBanner;48,50;95");
  expect(linha).toMatchObject({ nome: "Banner", custo_medio: "48,50", preco_base: "95" });
  expect(numeroDaPlanilha("abc")).toBeNull();
  expect(numeroDaPlanilha("")).toBeNull();
});

it("a migração não muda preço nem manda mensagem", () => {
  const sql = readFileSync("supabase/migrations/20261224100000_cadastro_de_produto_confere.sql", "utf8");
  expect(sql).not.toMatch(/SET\s+preco_base/i);
  expect(sql).not.toMatch(/UPDATE\s+public\.(orcamentos|orcamento_itens|ordens_servico)/i);
  expect(sql).not.toMatch(/whatsapp|notificac/i);
});

it("duplicar duas vezes não repete o código", () => {
  expect(skuDaCopia("ADE-VIN", ["ADE-VIN"])).toBe("ADE-VIN-COPIA");
  expect(skuDaCopia("ADE-VIN", ["ADE-VIN", "ade-vin-copia"])).toBe("ADE-VIN-COPIA2");
  expect(skuDaCopia(null, [])).toBe("");
});

it("o preço sugerido do produto novo conta imposto e cartão", () => {
  expect(precoQueCumpreAMargem(21.0046, 40, 0.0775)).toBe(40.21);
  expect(precoQueCumpreAMargem(16.23, 40)).toBe(27.05);
  const tela = readFileSync("src/components/produtos/novo-produto-em-passos.tsx", "utf8");
  expect(tela).toContain("custo_de_producao_previsto");
  // Não avança com o preço ainda sendo calculado: o produto nasceria valendo zero.
  expect(tela).toContain("passo === 5 && !precoDigitado && previsto.isFetching");
  expect(tela).not.toMatch(/precoQueCumpreAMargem\(custo(Num|Digitado)?,/);
});

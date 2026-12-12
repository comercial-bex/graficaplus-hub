import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import {
  camposDoCustoNaEdicao,
  camposDoCustoNoItemNovo,
  contaDoCustoDoItem,
  itemGravadoDe,
  custoDaPecaPeloCadastro,
  custoQueOBancoVaiGravar,
  custoSegueOProduto,
  origemDoCusto,
  origemQueVaiFicar,
  podeUsarCustoDoProduto,
  rotuloDaOrigemDoCusto,
  type ItemGravado,
} from "../src/domain/orcamentos/custo-do-item";
import { copiaDoItem } from "../src/domain/orcamentos/copia-de-item";

/**
 * O custo do item acompanha a medida e o produto, e diz de onde veio (07/12/2026).
 *
 * Medido no banco: item de 1,00 × 1,00 com o custo de 0,50 × 0,50, porque o gatilho só preenchia custo
 * zero e a edição reenviava o custo antigo. As travas daqui são o que o ensaio no banco não repete.
 */

const SQL = readFileSync("drizzle/migrations/0021_custo.sql", "utf8");
const TELA = readFileSync("src/routes/_authenticated/orcamentos.$id.tsx", "utf8");

const base = {
  editando: true,
  congelado: false,
  digitado: null,
  origemGravada: "produto" as const,
  produtoMudou: false,
  medidaMudou: false,
  custoDoProduto: 9.21,
  custoGravado: 2.3,
};
const gravado: ItemGravado = { produtoId: "p", largura: 0.5, altura: 0.5, areaMinima: null, custo: 2.3, origem: "produto" };
const medida = { largura: 1, altura: 1 };

describe("quando o custo segue o cadastro do produto", () => {
  it("vendedor ou financeiro muda a medida: segue", () => {
    expect(custoSegueOProduto({ ...base, medidaMudou: true })).toBe(true);
    expect(custoSegueOProduto({ ...base, medidaMudou: true, origemGravada: null })).toBe(true);
  });

  it("troca de produto descarta o custo digitado do produto anterior", () => {
    expect(custoSegueOProduto({ ...base, produtoMudou: true, origemGravada: "manual" })).toBe(true);
  });

  it("custo digitado ou da calculadora não segue quando só a medida muda", () => {
    for (const origemGravada of ["manual", "motor", "calculado"] as const) {
      expect(custoSegueOProduto({ ...base, medidaMudou: true, origemGravada })).toBe(false);
    }
    expect(custoSegueOProduto({ ...base, medidaMudou: true, digitado: "manual" })).toBe(false);
  });

  it("aprovado nunca segue, nem pedindo o do produto", () => {
    expect(custoSegueOProduto({ ...base, congelado: true, medidaMudou: true })).toBe(false);
    expect(custoSegueOProduto({ ...base, congelado: true, digitado: "produto" })).toBe(false);
  });

  it("produto sem custo não é seguido", () => {
    expect(custoSegueOProduto({ ...base, medidaMudou: true, custoDoProduto: null })).toBe(false);
  });
});

describe("o número que a tela mostra é o que o banco grava", () => {
  const s = { ...base, porArea: true, medida, gravado, medidaMudou: true };

  it("o caso real: 1 × 1 passa a custar o m², não o quarto de m²", () => {
    expect(custoQueOBancoVaiGravar(s)).toBe(9.21);
  });

  it("custo digitado acompanha a área; item livre antigo também", () => {
    const g = { ...gravado, custo: 10, origem: "manual" as const };
    expect(custoQueOBancoVaiGravar({ ...s, origemGravada: "manual", gravado: g })).toBe(40);
    expect(custoQueOBancoVaiGravar({ ...s, origemGravada: null, custoDoProduto: null, gravado: { ...g, origem: null } })).toBe(40);
    expect(custoQueOBancoVaiGravar({ ...s, porArea: false, origemGravada: "manual", gravado: g })).toBe(10);
  });

  it("aprovado mostra o custo gravado; produto novo sem custo mostra zero", () => {
    expect(custoQueOBancoVaiGravar({ ...s, congelado: true })).toBe(2.3);
    expect(custoQueOBancoVaiGravar({ ...s, produtoMudou: true, custoDoProduto: null })).toBe(0);
  });

  it("quem digitou vê o que digitou", () => {
    expect(custoQueOBancoVaiGravar({ ...s, digitado: "manual" })).toBeNull();
    expect(custoQueOBancoVaiGravar({ ...s, digitado: "motor" })).toBeNull();
  });

  it("o custo pelo cadastro usa a área só quando o item é vendido por área, com o mínimo", () => {
    const a = { custoMedio: 9.21, unidadeDoProduto: "m2", unidadeDoItem: "m2", temPrecoM2: true, ...medida, areaMinima: null };
    expect(custoDaPecaPeloCadastro(a)).toBe(9.21);
    expect(custoDaPecaPeloCadastro({ ...a, largura: 0.1, altura: 0.1, areaMinima: 0.25 })).toBe(2.3);
    expect(custoDaPecaPeloCadastro({ ...a, unidadeDoProduto: "un", unidadeDoItem: "un", temPrecoM2: false, largura: 2 })).toBe(9.21);
    expect(custoDaPecaPeloCadastro({ ...a, custoMedio: 0 })).toBeNull();
  });
});

describe("o texto da origem e o botão", () => {
  it("não rotula como o que não é", () => {
    expect(origemQueVaiFicar({ ...base, congelado: true, digitado: "produto", origemGravada: "manual" })).toBe("manual");
    expect(origemQueVaiFicar({ ...base, digitado: "manual", origemGravada: "calculado" })).toBe("calculado");
    expect(origemQueVaiFicar({ ...base, produtoMudou: true, custoDoProduto: null })).toBeNull();
    expect(origemQueVaiFicar({ ...base, editando: false })).toBe("produto");
    expect(origemDoCusto(undefined)).toBeNull();
  });

  it("o botão some em aprovado, em custo calculado em outra tela e em produto sem custo", () => {
    const o = { congelado: false, origem: "manual" as const, custoDoProduto: 9 };
    expect(podeUsarCustoDoProduto(o)).toBe(true);
    expect(podeUsarCustoDoProduto({ ...o, origem: null })).toBe(true);
    expect(podeUsarCustoDoProduto({ ...o, congelado: true })).toBe(false);
    expect(podeUsarCustoDoProduto({ ...o, origem: "calculado" })).toBe(false);
    expect(podeUsarCustoDoProduto({ ...o, custoDoProduto: null })).toBe(false);
  });

  it("textos em português simples", () => {
    expect(["produto", "manual", "motor", "calculado", null].map((o) => rotuloDaOrigemDoCusto(origemDoCusto(o)))).toEqual([
      "Custo do cadastro do produto",
      "Custo digitado",
      "Custo da calculadora",
      "Custo calculado em outra tela",
      "Origem do custo não registrada",
    ]);
  });
});

describe("copiar item", () => {
  const o = { orcamentoId: "o2", ordem: 0, podeVerPrecos: true, materiaisPorFormula: [] };
  const item = { unidade: "un", quantidade: 1, produto_id: "p", custo_unitario: 40 };

  it("só o custo que veio do cadastro fica para trás", () => {
    expect("custo_unitario" in copiaDoItem({ ...item, custo_origem: "produto" }, o)).toBe(false);
    expect("custo_origem" in copiaDoItem({ ...item, custo_origem: "produto" }, o)).toBe(false);
  });

  it("origem desconhecida leva o custo (peça 3D não tem custo no cadastro)", () => {
    const c = copiaDoItem({ ...item, custo_origem: null }, o);
    expect(c.custo_unitario).toBe(40);
    expect("custo_origem" in c).toBe(false);
  });

  it("repetir pedido grava em lote com linhas sem custo: a coluna que falta usa o padrão, não NULL", async () => {
    const linhas = [copiaDoItem({ ...item, custo_origem: "manual" }, o), copiaDoItem({ ...item, custo_origem: "produto" }, o)];
    // O cliente de verdade, com a rede trocada: é ele que decide o que o banco recebe na coluna ausente.
    const pedidos: { url: string; prefer: string }[] = [];
    const db = createClient("http://banco.test", "chave-de-teste", {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: async (url: RequestInfo | URL, init?: RequestInit) => {
          pedidos.push({ url: String(url), prefer: new Headers(init?.headers).get("Prefer") ?? "" });
          return new Response(null, { status: 201 });
        },
      },
    });
    await (db as any).from("orcamento_itens").insert(linhas, { defaultToNull: false });
    expect(decodeURIComponent(pedidos[0].url)).toContain('"custo_unitario"');
    expect(pedidos[0].prefer).toContain("missing=default");
    expect(TELA).toContain('.from("orcamento_itens").insert(linhas, { defaultToNull: false });');
  });

  it("digitado, calculadora e calculado levam a origem junto", () => {
    for (const custo_origem of ["manual", "motor", "calculado"]) {
      expect(copiaDoItem({ ...item, custo_origem }, o)).toMatchObject({ custo_unitario: 40, custo_origem });
    }
  });
});

describe("a migração", () => {
  it("não deixa o vendedor ler a origem (revelaria o custo por tentativa)", () => {
    expect(SQL).not.toMatch(/GRANT[^;]*custo_origem/i);
    expect(SQL).not.toMatch(/GRANT\s+SELECT/i);
    expect(SQL).toMatch(/oic\.custo_formulas, oi\.instala_item_id, oic\.custo_origem/);
    expect(SQL).toContain("ALTER TABLE public.orcamento_item_custos ADD COLUMN IF NOT EXISTS custo_origem text;");
    expect(SQL).toContain("custo_origem = EXCLUDED.custo_origem");
    expect(SQL).toContain("WITH (security_invoker = true)");
    expect(SQL).toContain("WHERE public.can_see_financials((SELECT auth.uid()));");
  });

  it("zera a previsão velha antes de qualquer saída e não recalcula orçamento fechado", () => {
    const zera = SQL.indexOf("NEW.custo_previsto := 0;");
    const fechado = SQL.indexOf("o.status::text IN ('aprovado','convertido') OR o.os_id IS NOT NULL");
    expect(zera).toBeGreaterThan(-1);
    expect(fechado).toBeGreaterThan(zera);
  });

  it("não mexe em linha antiga, fecha as funções e a soma reage à origem", () => {
    expect(SQL).not.toMatch(/\bUPDATE\s+public\./i);
    expect(SQL).not.toMatch(/\bDELETE\s+FROM\b/i);
    for (const fn of ["tg_orcamento_item_custo_do_produto", "tg_sync_orcamento_item_custos"]) {
      expect(SQL).toContain(`REVOKE ALL ON FUNCTION public.${fn}() FROM PUBLIC, anon, authenticated;`);
    }
    expect(SQL).toMatch(/produto_id, area_minima, custo_origem\s+ON public\.orcamento_itens/);
  });

  it("o retrato das versões tira a coluna: o filtro que está no banco cobre o nome dela", () => {
    // O filtro é o da migração que o criou, não uma cópia escrita aqui.
    const origem = readFileSync("supabase/migrations/20261104100000_custo_nao_escapa_por_funcao.sql", "utf8");
    const filtro = origem.match(/'(\^\(custos\?\|[^']+)'/)?.[1];
    expect(filtro).toBeTruthy();
    expect("custo_origem").toMatch(new RegExp(filtro!));
  });

  it("excluir um produto do cadastro não zera o custo: o ramo vem antes de qualquer recálculo", () => {
    const excluido = SQL.indexOf("NOT EXISTS (SELECT 1 FROM public.produtos p WHERE p.id = OLD.produto_id)");
    expect(excluido).toBeGreaterThan(-1);
    expect(excluido).toBeLessThan(SQL.indexOf("NEW.custo_previsto := 0;"));
    expect(excluido).toBeLessThan(SQL.indexOf("NEW.custo_unitario := 0;"));
  });
});

describe("o que vai gravado", () => {
  const form = {
    custo_digitado: null as "manual" | "motor" | "produto" | null,
    custo_previsto: 50,
    margem_prevista: 0.4,
    parametros: { a: 1 },
    produto_id: "p" as string | null,
    origem_calculo: "manual",
  };

  it("na edição, sem mexer no custo, nada de custo vai: nem custo, nem origem, nem parametros", () => {
    expect(camposDoCustoNaEdicao(form, 9, true)).toEqual({});
  });

  it("quem não vê custo nunca envia custo", () => {
    expect(camposDoCustoNaEdicao({ ...form, custo_digitado: "manual" }, 9, false)).toEqual({});
  });

  it("digitado zera a previsão e não toca em parametros nem origem_calculo", () => {
    expect(camposDoCustoNaEdicao({ ...form, custo_digitado: "manual" }, 9, true)).toEqual({
      custo_unitario: 9,
      custo_origem: "manual",
      custo_previsto: 0,
      margem_prevista: null,
    });
  });

  it("a calculadora leva a memória do cálculo; pedir o do produto leva só a origem", () => {
    expect(camposDoCustoNaEdicao({ ...form, custo_digitado: "motor" }, 9, true)).toMatchObject({
      custo_origem: "motor",
      custo_previsto: 50,
      parametros: { a: 1 },
      origem_calculo: "motor",
    });
    expect(camposDoCustoNaEdicao({ ...form, custo_digitado: "produto" }, 9, true)).toEqual({ custo_origem: "produto" });
  });

  it("item novo de produto vai sem custo; item livre e custo digitado levam", () => {
    expect(camposDoCustoNoItemNovo(form, 9)).toEqual({ origem_calculo: "manual" });
    expect(camposDoCustoNoItemNovo({ ...form, produto_id: null }, 9)).toEqual({ origem_calculo: "manual", custo_unitario: 9 });
    expect(camposDoCustoNoItemNovo({ ...form, custo_digitado: "manual" }, 9)).toMatchObject({ custo_unitario: 9, custo_origem: "manual" });
  });
});

describe("o formulário de ponta a ponta", () => {
  const produto = { custo_medio: 9.21, unidade: "m2", area_minima_cobrada: null };
  const form = { produto_id: "p", unidade: "m2", area_minima: null, custo_unitario: "2.3", custo_m2: "9.2", custo_digitado: null };
  const dimensoes = { largura: 1, altura: 1, quantidade: 1 };
  const gravadoAntes = itemGravadoDe({ produto_id: "p", custo_unitario: 2.3 }, { largura: 0.5, altura: 0.5 }, null);

  it("item antigo com a medida nova passa a mostrar o custo do cadastro", () => {
    const c = contaDoCustoDoItem({ form, gravado: gravadoAntes, orcamento: { status: "rascunho" }, produto, dimensoes, precoM2: 45 });
    expect(c).toMatchObject({ unitario: 9.21, noCampo: "9.21", origem: "produto", podeUsarDoProduto: false });
  });

  it("custo digitado em item sem área mínima própria escala com a do produto, como no banco", () => {
    const antes = itemGravadoDe({ produto_id: "p", custo_unitario: 10, custo_origem: "manual" }, { largura: 0.1, altura: 0.1 }, null);
    const c = contaDoCustoDoItem({
      form, gravado: antes, orcamento: { status: "rascunho" },
      produto: { ...produto, area_minima_cobrada: 0.5 as number }, dimensoes, precoM2: 45,
    });
    // Antes contava como 0,5 m² (o mínimo) e agora 1 m²: dobra. Sem o mínimo daria 100 vezes.
    expect(c.unitario).toBe(20);
  });

  it("aprovado mostra o gravado e não oferece o botão", () => {
    const c = contaDoCustoDoItem({ form, gravado: gravadoAntes, orcamento: { status: "aprovado" }, produto, dimensoes, precoM2: 45 });
    expect(c).toMatchObject({ unitario: 2.3, origem: null, podeUsarDoProduto: false });
  });
});

describe("a tela", () => {
  const CAMPO = readFileSync("src/components/orcamento/campo-do-custo-do-item.tsx", "utf8");

  it("a origem é lida só da view financeira, nunca da tabela", () => {
    expect(TELA).not.toMatch(/\.select\("[^"]*custo_origem/);
    expect(TELA).toContain("gravado: itemGravadoDe(i, dims, areaMinima)");
  });

  it("o texto e o botão têm letra de 16px e ficam atrás de quem vê custo", () => {
    expect(TELA).toMatch(/\{canSeeFinancials && \(\s+<CampoDoCustoDoItem/);
    expect(CAMPO).toContain('<span className="text-base text-foreground">{rotuloDaOrigemDoCusto(conta.origem)}</span>');
    expect(CAMPO).toContain('variant="outline" className="text-base"');
    expect(CAMPO).toContain("Usar o custo do produto");
  });
});

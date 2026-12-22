import { describe, expect, it } from "vitest";
import {
  conferirPedido,
  linhasDoPedido,
  nomeDoItem,
  valorDoRecebimento,
  type ItemDoPedido,
} from "@/components/compras/pedido";
import { pedidoParaRepor, porFornecedor, type MaterialParaRepor } from "@/domain/estoque/repor";
import {
  contaParaOBanco,
  contaParecidaDoErro,
  contasAbertasPorCompra,
  dividirEmParcelas,
  parcelasMensais,
  problemasDaConta,
} from "@/domain/fornecedores/conta-da-compra";
import {
  emAbertoComOFornecedor,
  fornecedorDoCadastro,
} from "@/domain/fornecedores/nome-do-fornecedor";

const lancar = { lancar: true, vencimento: "2026-12-30", motivo: "" };

describe("a conta a pagar da compra", () => {
  it("lança com vencimento; sem vencimento não sai", () => {
    expect(problemasDaConta(lancar)).toEqual([]);
    expect(problemasDaConta({ ...lancar, vencimento: "" })).toHaveLength(1);
    expect(contaParaOBanco(lancar)).toEqual({
      acao: "lancar",
      vencimento: "2026-12-30",
      confirmar_outra: false,
    });
  });

  it("não lançar pede o motivo", () => {
    expect(problemasDaConta({ ...lancar, lancar: false, motivo: " ab " })).toHaveLength(1);
    expect(
      contaParaOBanco({ ...lancar, lancar: false, motivo: " Paga pela Agência " }, undefined, 10),
    ).toEqual({ acao: "nao_lancar", motivo: "Paga pela Agência" });
  });

  it("conta parecida: a mesma liga, outra confirma, e o total da nota acompanha", () => {
    expect(contaParaOBanco(lancar, { mesma: "c1" }, 120)).toEqual({
      acao: "ligar",
      conta_id: "c1",
      valor: 120,
    });
    expect(contaParaOBanco(lancar, { outra: true })).toMatchObject({ confirmar_outra: true });
  });

  it("só o CP001 do banco vira aviso de conta parecida", () => {
    const details = JSON.stringify({
      conta_id: "c1",
      descricao: "Compra",
      valor: 50,
      vencimento: "2026-12-30",
      paga: true,
    });
    expect(contaParecidaDoErro({ code: "CP001", details })).toMatchObject({ valor: 50, paga: true });
    expect(contaParecidaDoErro({ code: "P0001", details })).toBeNull();
    expect(contaParecidaDoErro({ code: "CP001", details: "quebrado" })).toBeNull();
    expect(contaParecidaDoErro(null)).toBeNull();
  });
});

describe("a compra parcelada", () => {
  const em3 = (valores: string[] = []) => ({
    ...lancar,
    parcelas: parcelasMensais(3, "2027-01-31", valores.map((valor) => ({ vencimento: "", valor }))),
  });

  it("vence de mês em mês, no último dia quando o mês é curto", () => {
    expect(em3().parcelas.map((p) => p.vencimento)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(parcelasMensais(2, "2026-12-15")[1].vencimento).toBe("2027-01-15");
    expect(parcelasMensais(1, "2027-01-31")).toEqual([]);
  });

  it("os centavos que sobram vão na primeira, como no banco", () => {
    expect(dividirEmParcelas(1000, 3)).toEqual([333.34, 333.33, 333.33]);
  });

  it("sem valor digitado, o banco divide", () => {
    expect(problemasDaConta(em3(), 1000)).toEqual([]);
    expect(contaParaOBanco(em3(), undefined, null, 1000)).toEqual({
      acao: "lancar",
      confirmar_outra: false,
      parcelas: [
        { vencimento: "2027-01-31" },
        { vencimento: "2027-02-28" },
        { vencimento: "2027-03-31" },
      ],
    });
  });

  it("com entrada digitada, as outras dividem o resto", () => {
    const r = contaParaOBanco(em3(["1.500,00"]), { outra: true }, null, 2000.01);
    expect(r).toMatchObject({
      confirmar_outra: true,
      parcelas: [{ valor: 1500 }, { valor: 250.01 }, { valor: 250 }],
    });
  });

  it("soma errada, valor ilegível, parcela sem valor e data fora de ordem não saem", () => {
    expect(problemasDaConta(em3(["100", "100", "100"]), 301)[0]).toMatch(/somam R\$\s300,00/);
    expect(problemasDaConta(em3(["abc"]), 300)).toHaveLength(1);
    expect(problemasDaConta(em3(["300"]), 300)).toEqual(["Toda parcela precisa ter valor maior que zero."]);
    const fora = em3();
    fora.parcelas[2].vencimento = "2027-02-01";
    expect(problemasDaConta(fora, 300)).toEqual(["A parcela 3 precisa vencer depois da parcela 2."]);
  });

  it("conta quantas parcelas da compra seguem em aberto", () => {
    const m = contasAbertasPorCompra([
      { id: "b", parcela_grupo: "a" },
      { id: "c", parcela_grupo: "a" },
      { id: "x", parcela_grupo: null },
    ]);
    expect([m.get("a"), m.get("x"), m.has("b")]).toEqual([2, 1, false]);
  });
});

describe("o fornecedor do cadastro", () => {
  const lista = [
    { id: "a", nome: "Lona Boa", razao_social: "Lona Boa Ltda" },
    { id: "b", nome: "Tintas", razao_social: "Grupo X" },
    { id: "c", nome: "Papéis", razao_social: "Grupo X" },
  ];

  it("acha por nome ou razão social, sem maiúscula nem espaço; em dúvida, nenhum", () => {
    expect(fornecedorDoCadastro("  lona   BOA ", lista)?.id).toBe("a");
    expect(fornecedorDoCadastro("lona boa ltda", lista)?.id).toBe("a");
    expect(fornecedorDoCadastro("Grupo X", lista)).toBeNull();
    expect(fornecedorDoCadastro("", lista)).toBeNull();
  });

  it("soma o que se deve, incluindo a conta antiga que só tem o texto", () => {
    const conta = { fornecedor: "lona boa", fornecedor_id: null, valor: 0.1, vencimento: "2027-01-10" };
    const r = emAbertoComOFornecedor(
      [
        conta,
        { ...conta, fornecedor: "Outro nome", fornecedor_id: "a", valor: 0.2, vencimento: "2027-01-05" },
        // O vínculo vale mais que o texto.
        { ...conta, fornecedor_id: "b", valor: 99 },
      ],
      "a",
      lista,
    );
    expect(r.total).toBe(0.3);
    expect(r.contas[0].vencimento).toBe("2027-01-05");
  });
});

describe("abaixo do mínimo", () => {
  const m = (id: string, extra: Partial<MaterialParaRepor>): MaterialParaRepor => ({
    material_id: id,
    material: id,
    unidade: "un",
    estoque: 0,
    minimo: 5,
    em_pedido: 0,
    sugerido: 10,
    ultimo_custo: 2,
    fornecedor: "Lona Boa",
    fornecedor_id: "a",
    ...extra,
  });

  it("separa por fornecedor, com o sem fornecedor no fim", () => {
    const g = porFornecedor([m("1", { fornecedor: null, fornecedor_id: null }), m("2", {}), m("3", {})]);
    expect(g.map((x) => [x.fornecedor, x.materiais.length])).toEqual([
      ["Lona Boa", 2],
      [null, 1],
    ]);
  });

  it("o que já está em pedido não entra de novo, e custo zero ou oculto fica em branco", () => {
    const p = pedidoParaRepor([m("1", { sugerido: 0, em_pedido: 10 }), m("2", { ultimo_custo: null })]);
    expect(p).toEqual({
      fornecedor: "Lona Boa",
      itens: [{ material_id: "2", quantidade: 10, custo_unitario: null }],
    });
  });
});

describe("o brinde da OS no pedido de compra", () => {
  const brinde: ItemDoPedido = {
    id: "i1",
    material_id: null,
    descricao: "Caneca azul",
    unidade: "un",
    quantidade: 50,
    quantidade_recebida: 0,
    custo_unitario: 8.5,
    material: null,
  };

  it("mantém o item gravado ao revisar o rascunho, sem pedir material", () => {
    expect(nomeDoItem(brinde)).toBe("Caneca azul");
    const r = conferirPedido({
      fornecedor: "Brindes",
      linhas: linhasDoPedido([brinde], () => "k"),
      nomeDe: () => "",
    });
    expect(r.problemas).toEqual([]);
    expect(r.itens).toEqual([{ item_id: "i1", quantidade: 50, custo_unitario: 8.5 }]);
  });

  it("o recebimento vale o custo informado ou o do pedido", () => {
    expect(valorDoRecebimento([{ item_id: "i1", quantidade: 10 }], [brinde])).toBe(85);
    expect(
      valorDoRecebimento([{ item_id: "i1", quantidade: 10, custo_unitario: 9 }], [brinde]),
    ).toBe(90);
  });
});

import { describe, expect, it } from "vitest";

import { emAbertoDaOs } from "../src/domain/financeiro/contas-a-receber-filtros";
import { emAbertoPrimeiro } from "../src/domain/financeiro/lista-de-contas";
import { conversaoTravadaPelaMudanca } from "../src/domain/orcamentos/o-que-mudou";
import { faltaDeVerdade } from "../src/domain/os/materiais-da-os";
import { osAtrasada } from "../src/domain/os/prazo";

describe("o que ainda falta de material para a OS", () => {
  const f = { necessario: 8, disponivel: 0, faltante: 8 };

  it("o que está reservado para ela mesma não falta", () => {
    expect(faltaDeVerdade(f, { material_id: "m", consumido: 0, reservado: 8 })).toBe(0);
  });
  it("reserva parcial: falta só o resto", () => {
    expect(faltaDeVerdade({ necessario: 3, disponivel: 0, faltante: 3 }, { material_id: "m", consumido: 0, reservado: 1 })).toBe(2);
  });
  it("já baixado não falta, mesmo com o arredondamento da baixa", () => {
    const lona = { necessario: 1.955, disponivel: 0, faltante: 1.955 };
    expect(faltaDeVerdade(lona, { material_id: "m", consumido: 1.96, reservado: 0 })).toBe(0);
    expect(faltaDeVerdade(lona, { material_id: "m", consumido: 1.95, reservado: 0 })).toBe(0);
  });
  it("sem nada reservado nem baixado, vale a conta do banco", () => {
    expect(faltaDeVerdade(f)).toBe(8);
    expect(faltaDeVerdade({ necessario: 5, disponivel: 9, faltante: 0 }, { material_id: "m", consumido: 0, reservado: 0 })).toBe(0);
  });
});

describe("OS atrasada", () => {
  const hoje = new Date(2026, 11, 22);
  it("entregue, faturada ou cancelada não atrasa", () => {
    for (const status of ["concluido", "faturado", "cancelado"])
      expect(osAtrasada({ status, prazo_entrega: "2026-12-01" }, hoje)).toBe(false);
  });
  it("aberta com o prazo vencido atrasa", () => {
    expect(osAtrasada({ status: "em_producao", prazo_entrega: "2026-12-01" }, hoje)).toBe(true);
    expect(osAtrasada({ status: "em_producao", prazo_entrega: "2026-12-22" }, hoje)).toBe(false);
  });
});

describe("botão Converter em OS", () => {
  const aprovada = { tem_versao: true, status: "aprovada" };
  it("trava quando o valor ou os itens não são os aprovados", () => {
    expect(conversaoTravadaPelaMudanca({ ...aprovada, valor_mudou: true })).toBe(true);
    expect(conversaoTravadaPelaMudanca({ ...aprovada, mudou: true, o_que_mudou: { itens_novos: 1 } })).toBe(true);
  });
  it("não trava sem mudança, nem quando só o prazo ou o pagamento mudou", () => {
    expect(conversaoTravadaPelaMudanca(null)).toBe(false);
    expect(conversaoTravadaPelaMudanca({ ...aprovada, mudou: false })).toBe(false);
    expect(conversaoTravadaPelaMudanca({ ...aprovada, mudou: false, o_que_mudou: { termos: ["prazo"] } })).toBe(false);
  });
});

it("contas a pagar: o que falta pagar vem antes, sem mudar a ordem de cada grupo", () => {
  const c = (id: number, status: string) => ({ id, status });
  const lista = [c(1, "paga"), c(2, "aberta"), c(3, "cancelada"), c(4, "aberta")];
  expect(emAbertoPrimeiro(lista).map((x) => x.id)).toEqual([2, 4, 1, 3]);
});

it("registrar pagamento avisa só quando a OS escolhida tem conta em aberto", () => {
  const contas = [{ os_id: "a", a_receber: 80 }, { os_id: "b", a_receber: 0 }, { os_id: null, a_receber: 30 }];
  expect(emAbertoDaOs(contas, "a")).toBe(80);
  expect(emAbertoDaOs(contas, "b")).toBe(0);
  expect(emAbertoDaOs(contas, "")).toBe(0);
});

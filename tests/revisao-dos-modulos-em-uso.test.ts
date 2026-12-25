import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { agruparRodadas, problemaNoRegistro, type JobDeRodada } from "@/domain/impressao3d/rodadas";
import { oQueFaltaParaVirarOs, orcamentosDaBusca, type OrcamentoSemOs } from "@/domain/orcamentos/ainda-nao-virou-os";
import { pixDaEmpresa, textoDosDadosDaGrafica } from "@/domain/pagamento/pix-da-empresa";
import { juntarFalhas } from "@/domain/sistema/falhas";
import { aoMostrarErro, mensagemErro } from "@/lib/erros";
import type { DocumentoPDFProps } from "@/lib/pdf/DocumentoPDF";
import { deveRegistrar, mascarar, telaSemIdentificador } from "@/lib/falhas-de-tela";
import { textoDoPdf } from "./apoio/pdf";

const job = (a: Partial<JobDeRodada>): JobDeRodada => ({
  id: Math.random().toString(),
  os_id: "os1",
  placa_id: "p1",
  status: "planejado",
  ordens_servico: { numero: 10, titulo: "Peça" },
  custo_previsto_snapshot: { gramas_previstas: 15.1, tempo_estimado_segundos: 600 },
  ...a,
});

describe("rodadas 3D por placa", () => {
  it("junta as rodadas e não conta duas vezes a que falhou e foi refeita", () => {
    const [g] = agruparRodadas([
      job({ status: "concluido" }),
      job({ status: "falha" }),
      job({}),
      job({ status: "em_impressao" }),
      job({ status: "cancelado" }),
    ]);
    expect(g).toMatchObject({ total: 3, feitas: 1, faltam: 2, falhas: 1, semRegistro: 0, gramasPorRodada: 15.1, minutosPorRodada: 10 });
  });
  it("separa a rodada que a OS encerrou sem registro e põe o que falta imprimir primeiro", () => {
    const gs = agruparRodadas([
      job({ os_id: "velha", status: "cancelado", encerrado_com_a_os: true, ordens_servico: { numero: 99 } }),
      job({ os_id: "aberta" }),
    ]);
    expect(gs.map((g) => g.osId)).toEqual(["aberta", "velha"]);
    expect(gs[1]).toMatchObject({ total: 1, feitas: 0, semRegistro: 1 });
  });
  it("recusa quantidade maior que a fila, tempo zero e falha sem o gasto", () => {
    const base = { quantas: "5", disponiveis: 10, minutos: "", resultado: "sucesso" as const, percentual: "" };
    expect(problemaNoRegistro(base)).toBeNull();
    expect(problemaNoRegistro({ ...base, quantas: "11" })).toContain("Só há 10");
    expect(problemaNoRegistro({ ...base, quantas: "1,5" })).toContain("inteiro");
    expect(problemaNoRegistro({ ...base, minutos: "0" })).toContain("maior que zero");
    expect(problemaNoRegistro({ ...base, resultado: "falha" })).toContain("filamento");
    expect(problemaNoRegistro({ ...base, resultado: "falha", percentual: "40" })).toBeNull();
  });
});

describe("Pix da gráfica no orçamento", () => {
  const cfg = { pix_tipo: "cnpj", pix_chave: "11222333000181", razao_social: "Gráfica Exemplo LTDA" };
  it("mostra a chave formatada e quem recebe", () => {
    const pix = pixDaEmpresa(cfg)!;
    expect(pix).toEqual({ rotulo: "CNPJ", chave: "11.222.333/0001-81", favorecido: "Gráfica Exemplo LTDA" });
    expect(textoDosDadosDaGrafica(pix)).toContain("Favorecido: Gráfica Exemplo LTDA");
  });
  it("sem chave, com chave torta ou sem favorecido não mostra nada", () => {
    expect(pixDaEmpresa(null)).toBeNull();
    expect(pixDaEmpresa({ ...cfg, pix_chave: null })).toBeNull();
    expect(pixDaEmpresa({ ...cfg, pix_chave: "123" })).toBeNull();
    expect(pixDaEmpresa({ ...cfg, razao_social: " " })).toBeNull();
  });
  it("o documento do parceiro não leva a nossa chave", () => {
    expect(readFileSync("src/domain/parceiros/pdf.ts", "utf8")).not.toMatch(/\bpix\b/);
  });
});

describe("Pix no papel do cliente", () => {
  const props = {
    tipo: "orcamento",
    numero: 1,
    empresa: { nome: "Gráfica", cor: "#112233", pix: { rotulo: "CNPJ", chave: "11.222.333/0001-81", favorecido: "Exemplo" } },
    cliente: { nome: "Cliente" },
    itens: [{ descricao: "Banner", quantidade: 1, valor_unitario: 10, valor_total: 10 }],
    total: 10,
    mostrarValores: true,
  } as unknown as DocumentoPDFProps;
  it("sai no orçamento mesmo sem forma de pagamento combinada", async () => {
    expect(await textoDoPdf(props)).toContain("Pix (CNPJ): 11.222.333/0001-81");
  }, 30_000);
  it("não sai na via de produção", async () => {
    expect(await textoDoPdf({ ...props, mostrarValores: false })).not.toContain("Pix (");
  }, 30_000);
});

describe("busca de OS que ainda é orçamento", () => {
  const o = (a: Partial<OrcamentoSemOs>): OrcamentoSemOs => ({
    id: "1", numero: 300, titulo: "Banner", status: "rascunho", cliente_nome: null, contato_nome: null, ...a,
  });
  it("acha por cliente sem ligar para acento, por contato e por número", () => {
    const lista = [o({ cliente_nome: "Padaria São José" }), o({ id: "2", numero: 41, contato_nome: "Ana" })];
    expect(orcamentosDaBusca(lista, "sao jose").map((x) => x.id)).toEqual(["1"]);
    expect(orcamentosDaBusca(lista, "ANA").map((x) => x.id)).toEqual(["2"]);
    expect(orcamentosDaBusca(lista, "#300").map((x) => x.id)).toEqual(["1"]);
    expect(orcamentosDaBusca(lista, "a")).toEqual([]);
  });
  it("diz o próximo passo de cada situação", () => {
    expect(oQueFaltaParaVirarOs("rascunho")).toContain("rascunho");
    expect(oQueFaltaParaVirarOs("enviado")).toContain("aprovação do cliente");
    expect(oQueFaltaParaVirarOs("aprovado")).toContain("converta");
  });
});

describe("rastro das falhas", () => {
  afterEach(() => aoMostrarErro(null));
  it("avisa quem escuta com a frase mostrada, e a tradução continua a mesma", () => {
    const ouvir = vi.fn();
    aoMostrarErro(ouvir);
    const frase = mensagemErro({ code: "42501", message: "permission denied for table x" });
    expect(frase).toContain("permissão");
    expect(ouvir).toHaveBeenCalledWith({ mensagem: frase, bruto: "permission denied for table x", codigo: "42501" });
  });
  it("não guarda o que foi digitado", () => {
    expect(mascarar("Key (email)=(ana@x.com) already exists")).toBe("Key (email)=(…) already exists");
    expect(mascarar("telefone (96) 99123-4567 inválido")).not.toMatch(/4567|9912/);
    expect(mascarar("fale com ana@x.com")).not.toContain("ana@");
    expect(mascarar('invalid input syntax for type numeric: "12,5"')).not.toContain("12,5");
    expect(mascarar("a".repeat(900))).toHaveLength(300);
  });
  it("tira id e código de link do caminho", () => {
    expect(telaSemIdentificador("/os/3f2a1b4c-1111-2222-3333-444455556666")).toBe("/os/:id");
    expect(telaSemIdentificador("/")).toBe("/");
  });
  it("a mesma falha conta uma vez a cada dez minutos", () => {
    expect(deveRegistrar("k", 0)).toBe(true);
    expect(deveRegistrar("k", 60_000)).toBe(false);
    expect(deveRegistrar("k", 11 * 60_000)).toBe(true);
  });
  it("junta por tela e mensagem, contando pessoas", () => {
    const l = (usuario_id: string, criado_em: string, detalhe: string) =>
      ({ usuario_id, tela: "/os", mensagem: "Erro", detalhe, codigo: null, criado_em });
    expect(juntarFalhas([l("a", "2026-01-02", "novo"), l("b", "2026-01-01", "velho"), l("a", "2026-01-01", "velho")])).toEqual([
      { chave: "/os|Erro", tela: "/os", mensagem: "Erro", detalhe: "novo", vezes: 3, pessoas: 2, ultima: "2026-01-02" },
    ]);
  });
});

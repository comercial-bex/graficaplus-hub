import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { acharProdutos, comecar, pedidoPronto, produtosDoMenu, responderAoCliente, type Passada } from "@/domain/autoatendimento/conversa";
import { aplicarUnidade, lerMedida, lerQuantidade } from "@/domain/autoatendimento/medida";
import { calcularPrevia, type CatalogoDoAutoatendimento, type ProdutoDoAutoatendimento } from "@/domain/autoatendimento/previa";
import { ACABAMENTOS_COBRAVEIS } from "@/domain/orcamentos/cobranca-do-acabamento";
import type { PerguntaDoProduto } from "@/domain/orcamentos/perguntas-do-item";

const pergunta = (id: string, texto: string, respostas: string[], mais: Partial<PerguntaDoProduto> = {}): PerguntaDoProduto => ({
  id,
  pergunta: texto,
  descricao: null,
  obrigatoria: false,
  tipo_resposta: respostas.length ? "unica" : "texto",
  finalidade: "cobranca",
  respostas,
  acoes: [],
  ordem: 1,
  ia_modo: "perguntar",
  ...mais,
});
const arte = (id: string) =>
  pergunta(`${id}-arte`, "A arte está pronta?", ["Sim, arte pronta", "Não, precisamos criar"], { acoes: [{ resposta: "Não, precisamos criar", processo_id: "arte" }] });
const instala = (id: string) =>
  pergunta(`${id}-inst`, "A instalação é por nossa conta?", ["Sim, instalamos", "Não, o cliente instala"], {
    ordem: 10,
    acoes: [
      { resposta: "Sim, instalamos", processo_id: "inst" },
      { resposta: "Sim, instalamos", processo_id: "desl" },
    ],
  });
const embala = (id: string) => pergunta(`${id}-emb`, "Precisa embalar para transporte?", ["Sim", "Não"], { ordem: 20, ia_modo: "seguir_cliente" });
const produto = (id: string, nome: string, preco: number, mais: Partial<ProdutoDoAutoatendimento> = {}): ProdutoDoAutoatendimento => ({
  id,
  nome,
  unidade: "m2",
  tipo: "produto",
  personalidade: null,
  como_medir: null,
  perguntas: null,
  preco,
  area_minima: null,
  faixas: [],
  maior_peca: null,
  apelidos: [],
  acabamentos: [],
  tamanhos: [],
  checklist: [arte(id)],
  ...mais,
});
const DE_LONA = ["Bainha + ilhós", "Só ilhós", "Só bainha", "Refile"];
const MESA = { largura: 1, altura: 0.6 };

// Preços e regras do cadastro de 23/12/2026.
const catalogo: CatalogoDoAutoatendimento = {
  produtos: [
    produto("banner", "Banner com bastão e corda", 64.9, {
      apelidos: ["banner", "banner de lona"],
      area_minima: 1,
      acabamentos: DE_LONA,
      tamanhos: [{ nome: "Banner 0,80 × 1,20", largura: 0.8, altura: 1.2, quando_usar: null }],
      checklist: [arte("b"), instala("b"), embala("b")],
    }),
    produto("banner440", "Banner com bastão e corda (lona 440g)", 89.9, { apelidos: ["banner reforçado"], area_minima: 1 }),
    produto("lona", "Lona 280g impressa", 59.9, { apelidos: ["lona"], acabamentos: DE_LONA }),
    produto("lona440", "Lona 440g reforçada impressa", 70, { apelidos: ["lona grossa"] }),
    produto("adesivo", "Adesivo impresso", 69.9, {
      apelidos: ["adesivo"],
      acabamentos: ["Laminação de adesivo", "Recorte eletrônico (plotter de recorte)"],
      checklist: [],
    }),
    produto("ac2", "Acrílico Virgem Recortado 2mm", 1000, { apelidos: ["acrílico cristal"], area_minima: 0.1, maior_peca: MESA, checklist: [] }),
    produto("ac3", "Acrílico Virgem Recortado 3mm", 1200, { apelidos: ["acrílico cristal"], area_minima: 0.1, maior_peca: MESA, checklist: [] }),
    produto("chaveiro", "CHAVEIRO ACRILICO", 6.8, { unidade: "un", apelidos: ["chaveiro"], checklist: [pergunta("t", "Texto ou logo a aplicar", [])] }),
    produto("3d", "Impressão 3D (serviço)", 0, { tipo: "servico", unidade: "un" }),
    produto("semPreco", "Produto sem preço", 0),
  ],
  servicos_do_acabamento: [
    { acabamento: "Bainha + ilhós", id: "velho", nome: "Acabamento de lona (bainha + ilhós)", unidade: "m", preco: 12 },
    { acabamento: "Só bainha", id: "bainha", nome: "Bainha na lona", unidade: "m", preco: 5.5 },
    { acabamento: "Só ilhós", id: "ilhos", nome: "Ilhós na lona", unidade: "m", preco: 3.5 },
    { acabamento: "Refile", id: "refile", nome: "Refile de lona", unidade: "m", preco: 0.5 },
    { acabamento: "Laminação de adesivo", id: "lam", nome: "Laminação de adesivo", unidade: "m2", preco: 28 },
  ],
  processos: [
    { id: "arte", nome: "Arte final", medida_cobrada: "informar", produto_servico_id: "s-arte" },
    { id: "inst", nome: "Instalação", medida_cobrada: "informar", produto_servico_id: "s-inst" },
    { id: "desl", nome: "Deslocamento de equipe", medida_cobrada: "informar", produto_servico_id: "s-desl" },
  ],
  servicos: [
    { id: "s-arte", nome: "Criação/arte final", unidade: "h", preco_base: 90 },
    { id: "s-inst", nome: "Instalação em campo", unidade: "h", preco_base: 130 },
    { id: "s-desl", nome: "Deslocamento", unidade: "km", preco_base: 4.5 },
  ],
};

function conversar(...mensagens: string[]) {
  let p: Passada = comecar(catalogo);
  const falas = [...p.falas];
  for (const m of mensagens) {
    p = responderAoCliente(p.estado, m, catalogo);
    falas.push(...p.falas);
  }
  return { estado: p.estado, falas, ultima: p.falas.at(-1) ?? "", pedido: pedidoPronto(p.estado, catalogo) };
}

describe("ler a medida que o cliente escreve", () => {
  it.each([
    ["80x120", 0.8, 1.2],
    ["80 x 120 cm", 0.8, 1.2],
    ["0,80 x 1,20", 0.8, 1.2],
    ["0.80 por 1.20 m", 0.8, 1.2],
    ["2m x 70cm", 2, 0.7],
    ["3x2m", 3, 2],
    ["3 metros por 2 metros", 3, 2],
    ["banner de 80×120", 0.8, 1.2],
    ["450 mm x 300 mm", 0.45, 0.3],
    ["5x5 cm", 0.05, 0.05],
  ])("%s", (texto, largura, altura) => {
    expect(lerMedida(texto)).toEqual({ ok: true, largura, altura });
  });

  it("sem unidade e com dúvida, pergunta em vez de chutar", () => {
    for (const t of ["3x2", "5 x 5", "0,80 x 120", "8,5 x 5,5"]) expect(lerMedida(t)).toMatchObject({ ok: false, motivo: "sem_unidade" });
    expect(aplicarUnidade("1", [3, 2])).toEqual({ ok: true, largura: 3, altura: 2 });
    expect(aplicarUnidade("centímetros", [5, 5])).toEqual({ ok: true, largura: 0.05, altura: 0.05 });
  });

  it("recusa o que não é uma medida só, e medida absurda", () => {
    for (const t of ["grande", "80", "80x120 e 60x90", ""]) expect(lerMedida(t)).toMatchObject({ ok: false, motivo: "nao_entendi" });
    expect(lerMedida("800 x 1200 m")).toMatchObject({ ok: false, motivo: "fora_do_limite" });
    expect(lerMedida("0 x 0 cm")).toMatchObject({ ok: false, motivo: "fora_do_limite" });
  });

  it("lê a quantidade por número e por extenso, e não aceita dúvida", () => {
    expect(["10", "uns 200 chaveiros", "duas", "1.500", "2 mil"].map(lerQuantidade)).toEqual([10, 200, 2, 1500, 2000]);
    expect(["10 ou 20", "0", "2,5", "não sei", "999999"].map(lerQuantidade)).toEqual([null, null, null, null, null]);
  });
});

describe("a conta do orçamento prévio é a do banco", () => {
  const item = { produto_id: "banner", nome: "", unidade: "m2", quantidade: 1, largura_m: 0.8, altura_m: 1.2, observacao: null, acabamentos: [] as string[] };
  it("cobra o mínimo por peça, peça a peça", () => {
    expect(calcularPrevia(item, catalogo)?.total).toBe(64.9);
    expect(calcularPrevia({ ...item, quantidade: 3 }, catalogo)?.total).toBe(194.7);
    expect(calcularPrevia({ ...item, produto_id: "ac2", largura_m: 0.3, altura_m: 0.2 }, catalogo)?.total).toBe(100);
  });
  it("bainha e ilhós somam R$ 9,00 por metro, nunca o serviço antigo de R$ 12,00", () => {
    const p = calcularPrevia({ ...item, produto_id: "lona", nome: "Lona", largura_m: 3, altura_m: 1, acabamentos: ["Bainha + ilhós"] }, catalogo);
    expect(p?.linhas.map((l) => l.total)).toEqual([179.7, 44, 28]);
    expect(p?.total).toBe(251.7);
  });
  it("laminação sai pela área exata", () => {
    const p = calcularPrevia({ ...item, produto_id: "adesivo", largura_m: 0.5, altura_m: 0.5, quantidade: 4, acabamentos: ["Laminação de adesivo"] }, catalogo);
    expect(p?.linhas.map((l) => l.total)).toEqual([69.9, 28]);
  });
  it("sem preço ou sem medida não há prévia, nunca R$ 0,00", () => {
    expect(calcularPrevia({ ...item, produto_id: "semPreco" }, catalogo)).toBeNull();
    expect(calcularPrevia({ ...item, altura_m: null }, catalogo)).toBeNull();
  });
  it("a faixa de quantidade vencida não vale", () => {
    const faixa = { id: "f", quantidade_minima: 200, preco_unitario: 6.5, vigencia_fim: "2026-12-09" };
    const com = (f: typeof faixa | (Omit<typeof faixa, "vigencia_fim"> & { vigencia_fim: null })) => ({
      ...catalogo,
      produtos: catalogo.produtos.map((p) => (p.id === "chaveiro" ? { ...p, faixas: [f] } : p)),
    });
    const pedido = { ...item, produto_id: "chaveiro", unidade: "un", quantidade: 200, largura_m: null, altura_m: null };
    expect(calcularPrevia(pedido, com({ ...faixa, vigencia_fim: "2020-01-01" }))?.total).toBe(1360);
    expect(calcularPrevia(pedido, com({ ...faixa, vigencia_fim: null }))?.total).toBe(1300);
  });
});

describe("a conversa do autoatendimento", () => {
  it("o menu só tem produto com preço: serviço e produto zerado são com a equipe", () => {
    const nomes = produtosDoMenu(catalogo).map((p) => p.nome);
    expect(nomes).toContain("Banner com bastão e corda");
    expect(nomes).not.toContain("Impressão 3D (serviço)");
    expect(nomes).not.toContain("Produto sem preço");
  });

  it("do produto ao orçamento prévio", () => {
    const c = conversar("banner", "1", "3", "sim", "não", "nenhum", "sim");
    expect(c.estado.passo).toBe("pronto");
    expect(c.pedido?.previa).toEqual({ linhas: [{ descricao: "Banner com bastão e corda", total: 194.7 }], total: 194.7, a_confirmar: [] });
    expect(c.pedido?.mensagem).toContain("Total: R$ 194,70");
    expect(c.pedido?.leitura.itens[0]).toMatchObject({ produto_id: "banner", quantidade: 3, largura_m: 0.8, altura_m: 1.2 });
    expect(c.pedido?.leitura.itens[0].respostas?.map((r) => r.resposta)).toEqual(["Sim, arte pronta", "Não, o cliente instala"]);
  });

  it("quem já disse a medida junto com o produto não responde de novo", () => {
    expect(conversar("quero um banner 80x120").estado).toMatchObject({ passo: "quantidade", largura_m: 0.8, altura_m: 1.2 });
  });

  it("instalação e arte entram como a combinar, fora do total", () => {
    const c = conversar("banner", "80x120", "1", "2", "1", "1", "1");
    expect(c.pedido?.previa?.total).toBe(64.9 + 8.8 + 5.6);
    expect(c.pedido?.previa?.a_confirmar).toEqual(["Arte final", "Instalação", "Deslocamento de equipe"]);
    expect(c.pedido?.mensagem).toContain("fora deste total");
  });

  it("NENHUMA fala do roteiro tem valor: o preço só aparece na mensagem que espera aprovação", () => {
    const c = conversar("banner", "80x120", "1", "2", "1", "1", "1");
    for (const f of c.falas) expect(f).not.toMatch(/R\$|reais|64,90|total/i);
    expect(c.ultima).toContain("equipe confere");
  });

  it("pergunta metros ou centímetros quando há dúvida", () => {
    const c = conversar("lona", "3x2");
    expect(c.estado.passo).toBe("unidade");
    expect(conversar("lona", "3x2", "1").estado).toMatchObject({ passo: "quantidade", largura_m: 3, altura_m: 2 });
  });

  it("nome que serve a dois produtos vira uma lista curta", () => {
    const c = conversar("acrílico cristal");
    expect(c.estado.opcoes).toEqual(["ac2", "ac3"]);
    expect(conversar("acrílico cristal", "2").estado.produto_id).toBe("ac3");
    expect(acharProdutos("banners", produtosDoMenu(catalogo)).map((p) => p.id)).toEqual(["banner"]);
  });

  it("peça maior que o laser passa para a equipe, e a que cabe girada segue", () => {
    expect(conversar("acrílico cristal", "1", "1,20 x 0,80").estado).toMatchObject({ passo: "equipe", motivo: "peça maior que a máquina" });
    expect(conversar("acrílico cristal", "1", "60 x 100").estado.passo).toBe("quantidade");
  });

  it("três respostas sem entender, ou o pedido de uma pessoa, chamam a equipe e o roteiro cala", () => {
    const c = conversar("lona", "grande", "bem grande", "enorme");
    expect(c.estado.passo).toBe("equipe");
    expect(responderAoCliente(c.estado, "oi", catalogo).falas).toEqual([]);
    expect(conversar("quero falar com um atendente").estado.passo).toBe("equipe");
  });

  it("corrigir volta ao começo e não deixa resto do pedido anterior", () => {
    const c = conversar("adesivo", "50x50", "2", "nenhum", "2");
    expect(c.estado).toMatchObject({ passo: "produto", produto_id: null, largura_m: null, quantidade: null });
  });

  it("pergunta aberta pode ser pulada, e produto por unidade não pede medida", () => {
    const c = conversar("chaveiro", "100", "pular", "1");
    expect(c.pedido?.previa?.total).toBe(680);
    expect(c.falas.join("\n")).not.toContain("Qual a medida");
  });

  it("todo acabamento oferecido tem conta: serviço por hora não é oferecido", () => {
    const c = conversar("adesivo", "50x50", "2");
    expect(c.ultima).toContain("Laminação de adesivo");
    expect(c.ultima).not.toContain("Recorte eletrônico");
    expect(ACABAMENTOS_COBRAVEIS.length).toBeGreaterThan(0);
  });
});

describe("desligado para clientes", () => {
  const ler = (p: string) => readFileSync(p, "utf8");
  it("serviço escolhido que está sem preço vai para a lista a combinar, não some", () => {
    const c = { ...catalogo, servicos: catalogo.servicos.map((x) => (x.id === "s-arte" ? { ...x, preco_base: null } : x)) };
    const item = { produto_id: "banner", nome: "Banner", unidade: "m2", quantidade: 1, largura_m: 1, altura_m: 1, observacao: null, acabamentos: [], respostas: [{ pergunta_id: "b-arte", pergunta: "A arte está pronta?", resposta: "Não, precisamos criar" }] };
    expect(calcularPrevia(item as never, c)?.a_confirmar).toEqual(["Arte final"]);
  });
  it("no WhatsApp só o webhook chama o autoatendimento, antes da triagem, e quem ele atende não segue adiante", () => {
    for (const p of ["whatsapp-triagem.server.ts", "whatsapp-enviar.server.ts", "whatsapp-assistente.server.ts", "whatsapp-fila.server.ts"])
      expect(ler(`src/lib/api/${p}`)).not.toContain("autoatendimento");
    const w = ler("src/lib/api/whatsapp-webhook.server.ts");
    expect(w.indexOf("autoatendimentoSemDerrubar(")).toBeLessThan(w.indexOf("triagemSemDerrubar(alvo"));
    expect(w).toContain("if (r.atende) return json(200");
  });
  it("o catálogo só lê, e só para quem cria orçamento", () => {
    const s = ler("src/lib/api/autoatendimento.functions.ts");
    expect(s).toContain("exigeQuemOrca");
    expect(s).not.toMatch(/\.(insert|update|upsert|delete|rpc)\(/);
  });
});

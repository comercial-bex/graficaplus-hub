import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resumoDoEnvioDeComprovantes, rotuloDeAnexarComprovante } from "../src/domain/pagamento/comprovante";

const le = (p: string) => readFileSync(p, "utf8");
const LISTA = le("src/components/pagamento/comprovantes-do-orcamento.tsx");
const PIX = le("src/components/pagamento/pix-do-orcamento.tsx");
const ACORDO = le("src/components/orcamento/acordo-do-orcamento.tsx");
const SERVIDOR = le("src/lib/api/orcamento-comprovante.functions.ts");

describe("o rótulo do botão de anexar", () => {
  it("sem nenhum comprovante é 'Anexar comprovante'", () => {
    expect(rotuloDeAnexarComprovante(0)).toBe("Anexar comprovante");
  });
  it("com um ou mais é 'Anexar outro comprovante'", () => {
    expect(rotuloDeAnexarComprovante(1)).toBe("Anexar outro comprovante");
    expect(rotuloDeAnexarComprovante(7)).toBe("Anexar outro comprovante");
  });
});

describe("o aviso no fim do envio em lote", () => {
  it("todos entraram", () => {
    expect(resumoDoEnvioDeComprovantes([{ nome: "pix.jpg", erro: null }])).toEqual({ tipo: "ok", texto: "1 anexado" });
    expect(
      resumoDoEnvioDeComprovantes([
        { nome: "pix.jpg", erro: null },
        { nome: "cartao.pdf", erro: null },
        { nome: "c.png", erro: null },
      ]),
    ).toEqual({ tipo: "ok", texto: "3 anexados" });
  });
  it("parte falhou: diz quantos entraram e qual ficou de fora, com o motivo", () => {
    expect(
      resumoDoEnvioDeComprovantes([
        { nome: "pix.jpg", erro: null },
        { nome: "video.mp4", erro: "Mande uma foto (JPG, PNG) ou o PDF do comprovante." },
        { nome: "cartao.pdf", erro: null },
      ]),
    ).toEqual({
      tipo: "parcial",
      texto: "2 anexados. 1 não foi: video.mp4: Mande uma foto (JPG, PNG) ou o PDF do comprovante.",
    });
  });
  it("todos falharam: não diz que algo foi anexado", () => {
    const r = resumoDoEnvioDeComprovantes([
      { nome: "a.exe", erro: "tipo errado" },
      { nome: "b.pdf", erro: "Arquivo maior que 10 MB." },
    ]);
    expect(r).toEqual({ tipo: "falha", texto: "2 não foram: a.exe: tipo errado; b.pdf: Arquivo maior que 10 MB." });
    expect(r.texto).not.toContain("anexado");
  });
});

describe("quem vê o botão de anexar", () => {
  it("é a mesma regra do servidor, decidida dentro da lista", () => {
    expect(SERVIDOR).toMatch(/orcamentos\.update/);
    expect(SERVIDOR).toMatch(/pagamentos\.confirm/);
    expect(LISTA).toContain(
      'const podeAnexar = hasPermission("orcamentos.update") || hasPermission("pagamentos.confirm");',
    );
  });
  it("não depende de o orçamento estar aberto: a lista não lê podeEditar nem status", () => {
    expect(LISTA).not.toContain("podeEditar");
    expect(LISTA).not.toMatch(/\bstatus\b/);
    expect(LISTA).toContain("export function ComprovantesDoOrcamento({ orcamentoId }: { orcamentoId: string })");
    expect(PIX).toContain("<ComprovantesDoOrcamento orcamentoId={orcamentoId} />");
    expect(PIX).not.toContain("podeAnexar");
  });
  it("o resto do cartão do Pix continua travado quando o orçamento fecha", () => {
    expect(PIX).toContain("{podeEditar && !recebido.lancado && (");
  });
  it("aceita vários arquivos de uma vez e mostra o andamento", () => {
    expect(LISTA).toMatch(/type="file"[\s\S]{0,200}\bmultiple\b/);
    expect(LISTA).toContain("`Enviando ${enviando.atual} de ${enviando.total}…`");
    expect(LISTA).toContain("Comprovantes do pagamento");
    expect(LISTA).toContain("Nenhum comprovante anexado. Pix ou cartão pagos por fora precisam do comprovante.");
  });
});

describe("onde a lista aparece", () => {
  it("fora do Pix, fica no acordo, depois de 'Como divide' e antes do quadro das parcelas", () => {
    const comoDivide = ACORDO.indexOf('aria-label="Como divide"');
    const lista = ACORDO.indexOf("<ComprovantesDoOrcamento orcamentoId={orcamentoId} />");
    const quadro = ACORDO.indexOf("Adicione itens para ver o valor de cada parcela.");
    expect(comoDivide).toBeGreaterThan(0);
    expect(lista).toBeGreaterThan(comoDivide);
    expect(quadro).toBeGreaterThan(lista);
    expect(ACORDO).toMatch(/\{formaGravada !== "PIX" && \(\s*<div[^>]*>\s*<ComprovantesDoOrcamento orcamentoId=\{orcamentoId\} \/>/);
  });
  it("no Pix não duplica: o acordo desenha a lista uma vez só", () => {
    expect(ACORDO.split("<ComprovantesDoOrcamento").length - 1).toBe(1);
    expect(PIX.split("<ComprovantesDoOrcamento").length - 1).toBe(1);
  });
});

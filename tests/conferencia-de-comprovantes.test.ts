import { readFileSync, readdirSync } from "node:fs";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const acesso = vi.hoisted(() => ({ chaves: [] as string[] }));
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ hasPermission: (c: string) => acesso.chaves.includes(c) }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/api/orcamento-comprovante.functions", () => ({
  pedirEnvioDoComprovante: vi.fn(),
  registrarComprovante: vi.fn(),
  urlDoComprovante: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children?: ReactNode }) => createElement("a", null, children),
}));

import { ComprovantesDoOrcamento } from "../src/components/pagamento/comprovantes-do-orcamento";
import { ComprovantesAConferir } from "../src/components/pagamento/conferencia-de-comprovantes";
import { situacaoDoPagamento, type GrupoDeConferencia } from "../src/domain/pagamento/conferencia";

const le = (p: string) => readFileSync(p, "utf8");

// Quem aplica escolhe o número e o nome da migração: acha pelo que ela cria.
const arquivo = readdirSync("drizzle/migrations")
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .find((f) =>
    le(`drizzle/migrations/${f}`).includes("FUNCTION public.comprovantes_para_conferir"),
  );
const sql = arquivo ? le(`drizzle/migrations/${arquivo}`) : "";
const semComentario = sql.replace(/--.*$/gm, "");
const [, corpoConferir = "", , corpoLista = ""] = semComentario.split("$f$");

describe("a frase da situação do pagamento", () => {
  const pago = { valor: 150, data: "2026-12-01", forma: "pix" };

  it("com pagamento diz quanto, quando e como, mesmo havendo a marca do Pix", () => {
    const s = situacaoDoPagamento({
      pagamento_registrado: true,
      pagamentos: [pago],
      pix_marcado: { valor: 150 },
    });
    expect(s.tipo).toBe("registrado");
    expect(s.texto.replace(/\s/g, " ")).toBe(
      "Pagamento já registrado: R$ 150,00 em 01/12/2026 (Pix).",
    );
  });
  it("sem ver o financeiro, só diz que está registrado", () => {
    const s = situacaoDoPagamento({
      pagamento_registrado: true,
      pagamentos: null,
      pix_marcado: null,
    });
    expect(s).toEqual({ tipo: "registrado", texto: "Pagamento já registrado." });
  });
  it("só com a marca avisa que falta lançar", () => {
    const s = situacaoDoPagamento({
      pagamento_registrado: false,
      pagamentos: [],
      pix_marcado: { valor: "80" },
    });
    expect(s.tipo).toBe("so_marcado");
    expect(s.texto).toContain("sem pagamento lançado");
  });
  it("sem nada diz que não há pagamento", () => {
    expect(
      situacaoDoPagamento({ pagamento_registrado: false, pagamentos: null, pix_marcado: null })
        .tipo,
    ).toBe("nenhum");
  });
});

describe("a migração da conferência", () => {
  it("existe", () => expect(arquivo).toBeDefined());

  it("conferir pede pagamentos.confirm e o segundo clique não troca quem conferiu", () => {
    expect(corpoConferir).toContain("require_permission('pagamentos.confirm')");
    expect(corpoConferir).toContain("(conferido_em IS NULL) = v_marcar");
  });
  it("conferir não toca em dinheiro, orçamento nem mensagem", () => {
    expect(corpoConferir).not.toMatch(/\b(pagamentos|parcelas_receber|contas_receber)\b(?!\.)/);
    expect(corpoConferir).not.toMatch(/UPDATE\s+public\.orcamentos\b/i);
    expect(semComentario).not.toMatch(/net\.http|whatsapp/i);
  });
  it("a lista geral exige financeiro.read e os valores só vão para quem tem essa chave", () => {
    expect(corpoLista).toContain(
      "v_fin OR (p_orcamento_id IS NOT NULL AND public.has_permission(v_uid, 'pagamentos.confirm'))",
    );
    expect(corpoLista).toContain("'pagamentos', CASE WHEN v_fin THEN pg.lista END");
  });
  it("quem não está logado não executa, e nada antigo é alterado em massa", () => {
    for (const f of [
      "conferir_comprovante_do_orcamento(uuid, boolean)",
      "comprovantes_para_conferir(uuid)",
    ]) {
      expect(sql).toContain(`REVOKE ALL ON FUNCTION public.${f} FROM PUBLIC, anon;`);
      expect(sql).toContain(
        `GRANT EXECUTE ON FUNCTION public.${f} TO authenticated, service_role;`,
      );
    }
    const foraDasFuncoes = semComentario.replace(/\$f\$[\s\S]*?\$f\$/g, "");
    expect(foraDasFuncoes).not.toMatch(/\b(UPDATE|INSERT|DELETE|DROP|TRUNCATE|ALTER)\b/);
  });
});

const grupo: GrupoDeConferencia = {
  orcamento_id: "o1",
  numero: 7,
  cliente: "Cliente de teste",
  os_numero: null,
  pix_marcado: null,
  pagamento_registrado: false,
  pagamentos: [],
  comprovantes: [
    {
      id: "c1",
      nome: "recibo.pdf",
      origem: "cliente",
      created_at: "2026-12-01T12:00:00Z",
      conferido_em: null,
      conferido_por_nome: null,
    },
  ],
};

function html(el: ReturnType<typeof createElement>, dados: [unknown[], unknown][]): string {
  const qc = new QueryClient();
  for (const [chave, valor] of dados) qc.setQueryData(chave, valor);
  return renderToStaticMarkup(createElement(QueryClientProvider, { client: qc }, el));
}

describe("a tela da conferência", () => {
  beforeEach(() => {
    acesso.chaves = [];
  });

  const noOrcamento = (g: GrupoDeConferencia) =>
    html(createElement(ComprovantesDoOrcamento, { orcamentoId: "o1", podeAnexar: false }), [
      [["orcamento-comprovantes", "o1"], g.comprovantes],
      [["orcamento-comprovantes", "o1", "conferencia"], [g]],
    ]);

  it("quem confirma pagamento vê o botão e o aviso de que ele não lança dinheiro", () => {
    acesso.chaves = ["pagamentos.confirm"];
    const h = noOrcamento(grupo);
    expect(h).toContain("Conferi</button>");
    expect(h).toContain("Nenhum pagamento registrado para este orçamento.");
    expect(h).toContain("Conferi não registra pagamento.");
  });
  it("quem só vê o financeiro lê a situação, sem botão e sem ser mandado tocar nele", () => {
    acesso.chaves = ["financeiro.read"];
    const h = noOrcamento(grupo);
    expect(h).toContain("Nenhum pagamento registrado para este orçamento.");
    expect(h).not.toContain("Conferi");
    expect(h).not.toContain("Desfazer");
  });
  it("comprovante já conferido mostra quem conferiu e oferece desfazer, em letra de 16 px", () => {
    acesso.chaves = ["pagamentos.confirm"];
    const h = noOrcamento({
      ...grupo,
      comprovantes: [
        {
          ...grupo.comprovantes[0],
          conferido_em: "2026-12-02T12:00:00Z",
          conferido_por_nome: "Pessoa Teste",
        },
      ],
    });
    expect(h).toContain("por Pessoa Teste");
    expect(h).toContain("Desfazer</button>");
    // O selo e a linha: nada de letra pequena nem cinza no que se lê.
    // O botão do olho não tem texto: a classe de letra dele não é lida por ninguém.
    const linha = h
      .slice(h.indexOf("<li"), h.indexOf("</li>"))
      .replace(/<button[^>]*aria-label="Ver o comprovante"[^>]*>/, "");
    expect(linha).not.toMatch(/\btext-(xs|sm)\b|text-muted-foreground|\btruncate\b/);
  });
  it("a fila diz quantos arquivos faltam e some quando não falta nenhum", () => {
    const fila = (grupos: GrupoDeConferencia[]) =>
      html(createElement(ComprovantesAConferir), [
        [["orcamento-comprovantes", "pendentes", "conferencia"], grupos],
      ]).replace(/<!-- -->/g, "");
    expect(fila([grupo])).toContain("Comprovantes a conferir: 1");
    expect(fila([])).toBe("");
  });
  it("a fila está em Contas a receber e a baixa atualiza a frase", () => {
    const tela = le("src/routes/_authenticated/a-receber.tsx");
    expect(tela).toContain("<ComprovantesAConferir />");
    expect(tela).toContain('invalidateQueries({ queryKey: ["orcamento-comprovantes"] })');
    expect(le("src/components/orcamento/acordo-do-orcamento.tsx")).toContain(
      'invalidateQueries({ queryKey: ["orcamento-comprovantes"] })',
    );
  });
  it("o aviso do orçamento continua mandando registrar o dinheiro, e só fala em Conferi para quem tem o botão", () => {
    const tela = le("src/routes/_authenticated/orcamentos.$id.tsx");
    expect(tela).toMatch(
      /hasPermission\("pagamentos\.confirm"\) \? "[^"]*toque em Conferi[^"]*marque também 'O Pix chegou' \(ou dê a baixa\): Conferi não registra pagamento\." : "O cliente enviou um comprovante\. O financeiro ainda não conferiu\."/,
    );
  });
});

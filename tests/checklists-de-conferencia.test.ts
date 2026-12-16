import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ehDaEtapaAtual,
  escolherChecklist,
  itensDoChecklist,
  ordenarChecklists,
  rotuloDoChecklist,
  type ChecklistDeQualidade,
} from "@/domain/qualidade/escolher-checklist";
import { STATUS } from "@/domain/os/etapas";

/**
 * A tela "Qualidade" da OS lê `qualidade_checklists`. Em 16/12/2026 havia UMA lista (adesivos, em uso: 33 inspeções em 18 OS) e entraram
 * cinco de conferência da peça pronta. O que se protege aqui: a lista que a oficina já vê continua sendo o padrão, o seletor mostra nomes
 * legíveis, e o texto dos itens gravados pela migração serve para QUALQUER OS (a tela não tem "não se aplica").
 */

const ADESIVOS: ChecklistDeQualidade = {
  id: "adesivos",
  nome: null,
  categoria: "adesivos",
  operacao: "impressao",
  itens: ["Cor confere com a prova aprovada pelo cliente", "Quantidade bate com a OS"],
  created_at: "2026-08-25T15:28:58Z",
};
const novo = (id: string, nome: string, operacao: string): ChecklistDeQualidade => ({
  id,
  nome,
  categoria: null,
  operacao,
  itens: ["a"],
  created_at: "2026-12-16T12:00:00Z",
});
const CORTE = novo("corte", "Corte e acabamento", "em_acabamento");
const MONTAGEM = novo("montagem", "Montagem de placa e fachada", "em_acabamento");
const INSTALACAO = novo("instalacao", "Instalação no local", "em_instalacao");
const ENTREGA = novo("entrega", "Conferência antes da entrega", "aguardando_retirada");
const TODOS = [INSTALACAO, ENTREGA, MONTAGEM, ADESIVOS, CORTE];

describe("qual checklist a tela escolhe", () => {
  it("sem etapa que case, o padrão é o mais ANTIGO — a lista de adesivos que a oficina já usa", () => {
    expect(escolherChecklist(TODOS, "em_producao", "")?.id).toBe("adesivos");
    expect(escolherChecklist(TODOS, null, "")?.id).toBe("adesivos");
    expect(escolherChecklist(TODOS, undefined, undefined)?.id).toBe("adesivos");
  });

  it("não depende da ordem alfabética de `operacao` (aguardando_retirada vem antes de impressao)", () => {
    expect(
      [...TODOS].map((c) => c.operacao).sort()[0],
      "premissa do teste: outra operação ganharia no alfabeto",
    ).not.toBe("impressao");
    expect(escolherChecklist(TODOS, "arte_aprovada", "")?.id).toBe("adesivos");
  });

  it("com a OS numa etapa que tem lista, usa a da etapa", () => {
    expect(escolherChecklist(TODOS, "em_instalacao", "")?.id).toBe("instalacao");
    expect(escolherChecklist(TODOS, "aguardando_retirada", "")?.id).toBe("entrega");
  });

  it("com mais de uma lista na mesma etapa, a primeira por nome (o empate das linhas gravadas juntas é desfeito)", () => {
    expect(escolherChecklist(TODOS, "em_acabamento", "")?.id).toBe("corte");
    expect(escolherChecklist([MONTAGEM, CORTE], "em_acabamento", "")?.id).toBe("corte");
  });

  it("o que a pessoa escolheu vale mais que a etapa", () => {
    expect(escolherChecklist(TODOS, "em_instalacao", "adesivos")?.id).toBe("adesivos");
  });

  it("escolha que não está mais na lista (desativada) cai no padrão, sem quebrar", () => {
    expect(escolherChecklist(TODOS, "em_instalacao", "sumiu")?.id).toBe("instalacao");
    expect(escolherChecklist([], "em_instalacao", "sumiu")).toBeNull();
  });

  it("uma lista só: é a escolhida, qualquer que seja a etapa", () => {
    expect(escolherChecklist([ADESIVOS], "em_instalacao", "")?.id).toBe("adesivos");
  });

  it("a etapa atual só é marcada quando a operação é igual ao status da OS", () => {
    expect(ehDaEtapaAtual(CORTE, "em_acabamento")).toBe(true);
    expect(ehDaEtapaAtual(CORTE, "em_producao")).toBe(false);
    expect(ehDaEtapaAtual({ operacao: null }, "em_producao")).toBe(false);
    expect(ehDaEtapaAtual(CORTE, null)).toBe(false);
  });

  it("não muda a lista recebida", () => {
    const entrada = [...TODOS];
    ordenarChecklists(entrada);
    expect(entrada.map((c) => c.id)).toEqual(TODOS.map((c) => c.id));
  });
});

describe("nome e itens na tela", () => {
  it("o seletor mostra o nome; sem nome, categoria e operação; sem nada, 'geral'", () => {
    expect(rotuloDoChecklist(CORTE)).toBe("Corte e acabamento");
    expect(rotuloDoChecklist(ADESIVOS)).toBe("adesivos · impressao");
    expect(rotuloDoChecklist({ nome: "  ", categoria: null, operacao: "impressao" })).toBe(
      "impressao",
    );
    expect(rotuloDoChecklist({ nome: null, categoria: null, operacao: null })).toBe("geral");
  });

  it("os itens são só texto, sem vazio e sem repetir (a marcação é guardada pelo texto)", () => {
    expect(itensDoChecklist({ itens: ["a", " b ", "a", "", 3, null, { x: 1 }] })).toEqual([
      "a",
      "b",
    ]);
  });

  it("jsonb que não é lista não derruba a tela", () => {
    expect(itensDoChecklist({ itens: { a: 1 } })).toEqual([]);
    expect(itensDoChecklist({ itens: null })).toEqual([]);
    expect(itensDoChecklist(null)).toEqual([]);
  });
});

describe("a migração dos checklists de conferência", () => {
  const SQL = readFileSync(
    new URL(
      "../supabase/migrations/20261216120000_checklists_de_conferencia_da_producao.sql",
      import.meta.url,
    ),
    "utf8",
  );
  // Linhas do VALUES: ('Nome', 'categoria'|null, 'operacao', '[...]')
  const LINHAS = [
    ...SQL.matchAll(/\(\s*'([^']+)',\s*('[^']+'|null),\s*'([a-z_]+)',\s*'(\[[^\]]*\])'\s*\)/g),
  ].map((m) => ({
    nome: m[1],
    categoria: m[2] === "null" ? null : m[2].slice(1, -1),
    operacao: m[3],
    itens: JSON.parse(m[4]) as string[],
  }));

  it("traz as cinco listas", () => {
    expect(LINHAS.map((l) => l.nome)).toEqual([
      "Corte e acabamento",
      "Recorte e depilação de vinil",
      "Montagem de placa e fachada",
      "Instalação no local",
      "Conferência antes da entrega",
    ]);
  });

  it("cada lista tem de 5 a 10 itens, sem repetir e sem texto gigante", () => {
    for (const l of LINHAS) {
      expect(l.itens.length, l.nome).toBeGreaterThanOrEqual(5);
      expect(l.itens.length, l.nome).toBeLessThanOrEqual(10);
      expect(new Set(l.itens).size, `${l.nome}: item repetido`).toBe(l.itens.length);
      for (const item of l.itens) {
        expect(item.trim(), l.nome).toBe(item);
        expect(item.length, `${l.nome}: ${item}`).toBeLessThanOrEqual(140);
      }
    }
  });

  it("a operação é um status que a OS realmente tem (senão 'etapa atual' nunca acende)", () => {
    const status = new Set(STATUS.map((s) => s.status));
    for (const l of LINHAS) expect(status.has(l.operacao), `${l.nome}: ${l.operacao}`).toBe(true);
  });

  it("nenhum item pressupõe um tipo de peça que a OS pode não ter (a tela não tem 'não se aplica')", () => {
    const todos = LINHAS.flatMap((l) => l.itens.map((i) => `${l.nome}: ${i}`));
    for (const t of todos)
      expect(t, "grade de tamanhos só vale para uniforme").not.toMatch(/grade/i);
  });

  it("o texto não tem apóstrofo (quebraria o literal SQL)", () => {
    const valores = SQL.slice(SQL.indexOf("from (values"), SQL.indexOf(") as v("));
    expect(valores).not.toMatch(/[’`]/);
  });

  it("é idempotente e não mexe nos itens da lista de adesivos que já está em uso", () => {
    expect(SQL).toMatch(
      /where not exists \(\s*select 1 from public\.qualidade_checklists q where q\.nome = v\.nome/,
    );
    expect(SQL).toMatch(/add column if not exists nome text/);
    // Só atualiza o NOME do que já existe; nenhum UPDATE em `itens`.
    const updates = [...SQL.matchAll(/^update public\.qualidade_checklists\s+set (\w+)/gm)].map(
      (m) => m[1],
    );
    expect(updates).toEqual(["nome"]);
  });

  it("traz o DESFAZER, com a ressalva de lista que já tem inspeção", () => {
    expect(SQL).toMatch(/DESFAZER/);
    expect(SQL).toMatch(/qualidade_inspecoes/);
  });

  it("não cria função nem view: nada a revogar, nenhuma opção de view a perder", () => {
    expect(SQL).not.toMatch(/create\s+(or\s+replace\s+)?(function|view)/i);
  });
});

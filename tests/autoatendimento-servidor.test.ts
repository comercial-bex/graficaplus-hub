import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => {
  const f: Record<string, unknown> = {};
  for (const m of ["middleware", "inputValidator", "handler"]) f[m] = () => f;
  return { createServerFn: () => f };
});

import { atender, precoDeVendaDoServidor, proximaPassada, VALIDADE_DO_ROTEIRO_MS } from "@/lib/api/autoatendimento.server";
import { comecar } from "@/domain/autoatendimento/conversa";
import { lerCatalogo } from "@/lib/api/autoatendimento.functions";

type Linha = Record<string, unknown>;
const tabelas: Record<string, Linha[]> = {};
const gravados: { tabela: string; verbo: string; valor: Linha }[] = [];
const rpcs: { nome: string; p: Linha }[] = [];
let cobre = true;
let gravou = true;
/** Simula outra mensagem do cliente que grava primeiro. */
let concorrente: null | (() => void) = null;

/** Banco de mentira: filtra só por eq e in, que é o que o roteiro usa. */
const db = {
  from(tabela: string) {
    let linhas = tabelas[tabela] ?? [];
    let umaSo = false;
    const c: Record<string, unknown> = {
      select: () => c,
      order: () => c,
      eq: (k: string, v: unknown) => {
        if (!k.includes(".")) linhas = linhas.filter((l) => l[k] === v);
        return c;
      },
      in: (k: string, v: unknown[]) => ((linhas = linhas.filter((l) => v.includes(l[k]))), c),
      insert: (valor: Linha) => {
        gravados.push({ tabela, verbo: "insert", valor });
        linhas = [{ id: `${tabela}-${gravados.length}`, ...valor }];
        return c;
      },
      update: (valor: Linha) => (gravados.push({ tabela, verbo: "update", valor }), c),
      maybeSingle: () => ((umaSo = true), c),
      single: () => ((umaSo = true), c),
      then: (r: (v: unknown) => unknown) => Promise.resolve({ data: umaSo ? (linhas[0] ?? null) : linhas, error: null }).then(r),
    };
    return c;
  },
  rpc: async (nome: string, p: Linha) => {
    rpcs.push({ nome, p });
    if (nome === "autoatendimento_gravar" && concorrente) {
      concorrente();
      concorrente = null;
      return { data: false, error: null };
    }
    return { data: nome === "autoatendimento_cobre" ? cobre : gravou, error: null };
  },
};
const despachar = vi.fn(async () => {});
const mandar = async (texto: string | null, tipo = "texto") => {
  tabelas.whatsapp_mensagens = [{ id: "m", tipo, texto }];
  const r = await atender(db, "c", "m", despachar);
  const g = rpcs.filter((x) => x.nome === "autoatendimento_gravar").at(-1);
  if (g && gravou)
    tabelas.autoatendimento_conversas = [
      { conversa_id: "c", estado: g.p.p_estado, versao: Number(g.p.p_versao) + 1, terminou_em: g.p.p_fim ? "2026-12-23" : null, updated_at: new Date().toISOString() },
    ];
  return { r, g: g?.p };
};

beforeEach(() => {
  for (const t of Object.keys(tabelas)) delete tabelas[t];
  gravados.length = 0;
  rpcs.length = 0;
  cobre = true;
  gravou = true;
  despachar.mockClear();
  Object.assign(tabelas, {
    autoatendimento_config: [{ estado: "teste" }],
    whatsapp_conversas: [{ id: "c", telefone: "5596999990000", nome_contato: "Ana", cliente_id: "cli" }],
    produto_ficha: [{ produto_id: "banner", ia_habilitado: true, apelidos: ["banner"], produtos: { nome: "Banner", unidade: "m2", tipo: "produto" } }],
    produtos: [{ id: "banner", nome: "Banner", unidade: "m2", area_minima_cobrada: 1, maquina_padrao_id: null }],
    produto_precos: [{ produto_id: "banner", preco_base: 64.9 }],
  });
});

describe("autoatendimento no WhatsApp", () => {
  it("desligado lê a chave e sai, sem gravar nem mandar nada", async () => {
    for (const config of [[{ estado: "desligada" }], []]) {
      tabelas.autoatendimento_config = config;
      expect(await atender(db, "c", "m", despachar)).toEqual({ atende: false, motivo: "desligada" });
    }
    expect([rpcs, gravados, despachar.mock.calls]).toEqual([[], [], []]);
  });
  it("conversa que o banco não cobre segue o caminho de antes", async () => {
    cobre = false;
    expect((await mandar("oi")).r).toEqual({ atende: false, motivo: "fora_da_cobertura" });
    expect(despachar).not.toHaveBeenCalled();
  });
  it("do oi ao rascunho: nenhuma fala tem valor, e o orçamento nasce exigindo aprovação", async () => {
    expect((await mandar("Bom dia")).g).toMatchObject({ p_versao: 0, p_fim: null, p_falas: [expect.stringContaining("1. Banner")] });
    await mandar("banner 80x120 cm");
    await mandar("3");
    expect(gravados).toEqual([]);
    const { r, g } = await mandar("sim");
    expect(r).toEqual({ atende: true, motivo: "pronto" });
    expect(g?.p_versao).toBe(3);
    expect(String(g?.p_fim)).toContain("aprovação");
    for (const x of rpcs) expect(JSON.stringify(x.p.p_falas ?? "")).not.toMatch(/R\$|reais|64,9/);
    expect(gravados[0]).toMatchObject({
      tabela: "orcamentos",
      valor: { exige_aprovacao_interna: true, conversa_id: "c", cliente_id: "cli", contato_nome: "Ana" },
    });
    expect(gravados[1]).toMatchObject({ tabela: "orcamento_itens", valor: { produto_id: "banner", quantidade: 3, preco_m2: 64.9 } });
    expect(gravados.at(-1)).toMatchObject({ tabela: "autoatendimento_conversas", valor: { orcamento_id: "orcamentos-1" } });
  });
  it("mensagem repetida não cria segundo rascunho nem segunda fala", async () => {
    for (const t of ["banner 80x120 cm", "3"]) await mandar(t);
    gravou = false;
    despachar.mockClear();
    expect((await mandar("sim")).r).toEqual({ atende: true, motivo: "ja_andou" });
    expect([gravados, despachar.mock.calls]).toEqual([[], []]);
  });
  it("duas mensagens ao mesmo tempo: a que perdeu a corrida é respondida a partir do passo novo", async () => {
    await mandar("banner 80x120 cm");
    const antes = tabelas.autoatendimento_conversas[0];
    concorrente = () => {
      tabelas.autoatendimento_conversas = [
        { ...antes, versao: 2, ultima_mensagem_id: "outra", estado: { ...(antes.estado as Linha), passo: "conferir", quantidade: 3 } },
      ];
    };
    const { r, g } = await mandar("sim");
    expect(r).toEqual({ atende: true, motivo: "pronto" });
    expect(g?.p_versao).toBe(2);
    expect(gravados.filter((x) => x.tabela === "orcamentos")).toHaveLength(1);
  });
  it("áudio ou foto passa para a equipe", async () => {
    const { g } = await mandar(null, "audio");
    expect(g).toMatchObject({ p_fim: "o cliente mandou áudio, foto ou arquivo", p_estado: { passo: "equipe" } });
  });
  it("conversa parada há mais de um dia, ou já terminada, recomeça do menu", async () => {
    const c = await lerCatalogo(db, precoDeVendaDoServidor(db));
    const estado = { ...comecar(c).estado, passo: "quantidade" as const, produto_id: "banner" };
    const agora = Date.now();
    const g = { estado, versao: 2, terminou_em: null, updated_at: new Date(agora - VALIDADE_DO_ROTEIRO_MS - 1).toISOString() };
    const oi = { tipo: "texto", texto: "oi" };
    expect(proximaPassada(g, oi, c, agora).estado.passo).toBe("produto");
    expect(proximaPassada({ ...g, updated_at: new Date(agora).toISOString() }, oi, c, agora).estado.passo).toBe("quantidade");
    expect(proximaPassada({ ...g, updated_at: new Date(agora).toISOString(), terminou_em: "x" }, oi, c, agora).estado.passo).toBe("produto");
  });
  it("a migração nasce desligada, recusa valor na fala e prende o envio à aprovação", () => {
    const m = readFileSync("supabase/migrations/20261223202000_autoatendimento_com_aprovacao.sql", "utf8");
    expect(m).toContain("estado text NOT NULL DEFAULT 'desligada'");
    expect(m).toContain("fala_com_valor");
    expect(m).toContain("has_permission(auth.uid(), 'desconto.approve')");
    expect(m).toMatch(/FUNCTION public\.orcamento_link_publico[\s\S]*IF v_falta THEN\s+RAISE/);
  });
});

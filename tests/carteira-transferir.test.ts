import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import {
  historicoDeTransferencias,
  resumoDaCarteira,
  situacaoDaPessoa,
  totalDaCarteira,
} from "../src/domain/carteira/transferencia";
import { getRoutePermissions, hasPermission } from "../src/lib/permissions";

/**
 * Transferir carteira (08/12/2026): quase metade dos orçamentos abertos estava com vendedor parado ou bloqueado.
 * A ferramenta mostra a lista, só transfere com a confirmação de admin ou gestor e deixa desfazer.
 */

const DIR = "drizzle/migrations";
// O número da migração é decidido na aplicação: o arquivo é achado pelo conteúdo.
const ARQUIVOS = readdirSync(DIR).filter(
  (f) =>
    f.endsWith(".sql") &&
    readFileSync(`${DIR}/${f}`, "utf8").includes("FUNCTION public.transferir_carteira("),
);
const ARQUIVO =
  ARQUIVOS.length === 1 ? readFileSync(`${DIR}/${ARQUIVOS[0]}`, "utf8").replace(/--.*$/gm, "") : "";
// A migração aplicada junta outras correções de tela: aqui vale só o trecho da carteira, que vai até o fim.
const CODIGO = ARQUIVO.slice(
  Math.max(0, ARQUIVO.indexOf("CREATE OR REPLACE FUNCTION public._carteira_itens(")),
);
const TELA = readFileSync("src/routes/_authenticated/transferir-carteira.tsx", "utf8");

function corpo(nome: string): string {
  const inicio = CODIGO.indexOf(`FUNCTION public.${nome}(`);
  expect(inicio, `${nome} não está na migração`).toBeGreaterThan(-1);
  return CODIGO.slice(inicio, CODIGO.indexOf("$f$;", inicio));
}

describe("a migração da transferência de carteira", () => {
  it("existe uma só e aplicar não muda dado nenhum", () => {
    expect(ARQUIVOS).toHaveLength(1);
    const fora = CODIGO.replace(/\$f\$[\s\S]*?\$f\$/g, "");
    expect(fora).not.toMatch(
      /\bUPDATE\s+public\.|\bINSERT\s+INTO\b|\bDELETE\s+FROM\b|\bTRUNCATE\b|^\s*DO\s+\$/im,
    );
  });

  it("só admin ou gestor: as quatro funções da tela conferem o papel", () => {
    expect(corpo("_carteira_exigir_gestor")).toMatch(/'admin'[\s\S]*'gestor'/);
    for (const f of [
      "carteira_pessoas",
      "carteira_previa",
      "transferir_carteira",
      "desfazer_transferencia_de_carteira",
    ]) {
      expect(corpo(f), f).toContain("_carteira_exigir_gestor()");
      expect(CODIGO).toMatch(
        new RegExp(`REVOKE ALL ON FUNCTION public\\.${f}\\([^)]*\\) FROM PUBLIC, anon;`),
      );
    }
  });

  it("as funções internas ficam fechadas para a API", () => {
    for (const f of [
      "_carteira_itens",
      "_carteira_exigir_gestor",
      "_carteira_pode_receber",
      "_carteira_trocar_vendedor_do_orcamento",
    ]) {
      expect(CODIGO).toMatch(
        new RegExp(
          `REVOKE ALL ON FUNCTION public\\.${f}\\([^)]*\\) FROM PUBLIC, anon, authenticated;`,
        ),
      );
    }
  });

  it("só o que está em aberto muda de dono", () => {
    const itens = corpo("_carteira_itens");
    expect(itens).toContain("o.status::text IN ('rascunho', 'enviado')");
    expect(itens).toContain("l.status IN ('novo', 'em_atendimento', 'orcamento')");
    expect(itens).toContain("w.status::text IN ('aberta', 'pendente')");
    expect(itens).toContain("t.status NOT IN ('concluida', 'cancelada')");
    // Autor e OS não são tocados.
    expect(CODIGO).not.toMatch(/created_by|ordens_servico/);
  });

  it("não muda preço nem manda mensagem", () => {
    const troca = corpo("_carteira_trocar_vendedor_do_orcamento");
    expect(troca).toContain("v_depois IS DISTINCT FROM v_antes");
    expect(troca).toContain("SET vendedor_id = p_para WHERE id = p_id");
    expect(CODIGO).not.toMatch(/whatsapp_mensagens|_wa_enfileirar|notificacoes|http_post/);
  });

  it("registra o que foi movido, de forma que dá para desfazer uma vez só", () => {
    const ida = corpo("transferir_carteira");
    expect(ida).toContain("v_assinatura IS DISTINCT FROM p_assinatura");
    expect(ida).toContain("'carteira_transferida'");
    for (const t of ["clientes", "orcamentos", "leads", "conversas", "tarefas"])
      expect(ida).toContain(`'${t}', v_${t}`);
    const volta = corpo("desfazer_transferencia_de_carteira");
    expect(volta).toContain("já foi desfeita");
    expect(volta).toContain("WHERE vendedor_id = v_para");
    // O que quem recebeu já encerrou é histórico dele: não volta.
    expect(volta).toContain("status::text IN ('aberta', 'pendente')");
    expect(volta).toContain("status IN ('novo', 'em_atendimento', 'orcamento')");
    expect(volta).toContain("status NOT IN ('concluida', 'cancelada')");
    expect(volta).toContain("'carteira_transferencia_desfeita'");
    expect(CODIGO).toContain("CREATE TRIGGER tg_registro_de_carteira_so_pelo_sistema");
  });
});

describe("a tela", () => {
  it("abre só para admin e gestor", () => {
    const exigidas = getRoutePermissions("/transferir-carteira")!;
    const abre = (papel: Parameters<typeof hasPermission>[0][number]) =>
      exigidas.some((p) => hasPermission([papel], p));
    expect(abre("admin")).toBe(true);
    expect(abre("gestor")).toBe(true);
    for (const p of ["vendedor", "financeiro", "operador", "designer", "parceiro"] as const)
      expect(abre(p), p).toBe(false);
  });

  it("transferir e desfazer passam por confirmação", () => {
    expect(TELA.match(/<ConfirmarAcao/g)).toHaveLength(2);
    expect(TELA).toContain("aoConfirmar={() => transferir.mutate(previa.data.assinatura)}");
    expect(TELA).toContain("aoConfirmar={() => desfazer.mutate(r.id)}");
  });

  it("não usa letra menor que 16 px", () => {
    expect(TELA).not.toMatch(/text-(xs|sm)\b|text-muted-foreground/);
  });
});

describe("o que a tela escreve", () => {
  it("marca quem está bloqueado ou parado", () => {
    const agora = new Date("2026-12-08T12:00:00Z");
    expect(situacaoDaPessoa({ bloqueado: true, ultimo_acesso: null }, agora)).toBe("bloqueado");
    expect(
      situacaoDaPessoa({ bloqueado: false, ultimo_acesso: "2026-11-18T12:00:00Z" }, agora),
    ).toBe("sem entrar há 20 dias");
    expect(
      situacaoDaPessoa({ bloqueado: false, ultimo_acesso: "2026-12-05T12:00:00Z" }, agora),
    ).toBe("");
  });

  it("resume a contagem sem os zeros", () => {
    expect(resumoDaCarteira({ clientes: 6, orcamentos: 9, leads: 0 })).toBe(
      "6 clientes, 9 orçamentos abertos",
    );
    expect(resumoDaCarteira({})).toBe("nada");
    expect(totalDaCarteira({ clientes: 6, orcamentos: 9, tarefas: 1 })).toBe(16);
  });

  it("marca a transferência que já foi desfeita", () => {
    const base = { created_at: "2026-12-08T00:00:00Z" };
    const lista = historicoDeTransferencias([
      { ...base, id: "u", acao: "carteira_transferencia_desfeita", detalhes: { registro: "a" } },
      { ...base, id: "a", acao: "carteira_transferida", detalhes: {} },
      { ...base, id: "b", acao: "carteira_transferida", detalhes: {} },
    ]);
    expect(lista.map((r) => [r.id, r.desfeita])).toEqual([
      ["a", true],
      ["b", false],
    ]);
  });
});

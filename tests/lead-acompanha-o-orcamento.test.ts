import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

/**
 * O lead não andava com o orçamento (07/12/2026): 45 leads em aberto já tinham
 * orçamento, 13 deles aprovado. Só a tela da conversa gravava lead_id e nada
 * mudava leads.status. A migração liga o orçamento ao lead (só quando há um
 * candidato) e avança a etapa: Orçamento, depois Ganho.
 */

const DIR = "drizzle/migrations";
// O número da migração é decidido na aplicação: o arquivo é achado pelo sufixo.
const ARQUIVOS = readdirSync(DIR).filter((f) => /^\d+_lead\.sql$/.test(f));
const SQL = ARQUIVOS.length === 1 ? readFileSync(`${DIR}/${ARQUIVOS[0]}`, "utf8") : "";
const CODIGO = SQL.replace(/--.*$/gm, "");
const TELA = readFileSync("src/routes/_authenticated/leads.tsx", "utf8");

/** Corpo de uma função da migração, do CREATE até o fim do bloco $f$. */
function corpo(nome: string): string {
  const inicio = CODIGO.indexOf(`FUNCTION public.${nome}(`);
  expect(inicio, `${nome} não está na migração`).toBeGreaterThan(-1);
  const fim = CODIGO.indexOf("END $f$;", inicio);
  expect(fim, `${nome} sem fim`).toBeGreaterThan(inicio);
  return CODIGO.slice(inicio, fim);
}

describe("a migração do lead que acompanha o orçamento", () => {
  it("existe uma só", () => {
    expect(ARQUIVOS).toHaveLength(1);
  });

  it("não retroage nem apaga: fora das funções não há UPDATE, INSERT, DELETE nem DO", () => {
    expect(CODIGO.match(/\$f\$/g)).toHaveLength(8);
    const fora = CODIGO.replace(/\$f\$[\s\S]*?\$f\$/g, "");
    expect(fora).not.toMatch(/\bUPDATE\s+public\./i);
    expect(fora).not.toMatch(/\bINSERT\s+INTO\b/i);
    expect(fora).not.toMatch(/\bDELETE\s+FROM\b|\bTRUNCATE\b|^\s*DO\s+\$/im);
  });

  it("as quatro funções ficam fechadas para a API", () => {
    for (const assinatura of [
      "_lead_do_orcamento(uuid, uuid, text, timestamptz)",
      "_lead_avancar_pelos_orcamentos(uuid)",
      "tg_orcamento_acha_lead()",
      "tg_orcamento_qualifica_lead()",
    ]) {
      expect(CODIGO).toContain(`REVOKE ALL ON FUNCTION public.${assinatura} FROM PUBLIC, anon, authenticated;`);
    }
  });

  it("só liga quando há um candidato aberto, fora da equipe", () => {
    const f = corpo("_lead_do_orcamento");
    expect(f).toContain("cardinality(v_ids) = 1 THEN RETURN v_ids[1]");
    expect(f).toContain("cardinality(v_ids) > 1 THEN RETURN NULL");
    expect(f).toContain("l.status IN ('novo', 'em_atendimento', 'orcamento')");
    expect(f).toContain("NOT public._wa_telefone_da_equipe(l.telefone_normalizado)");
  });

  it("o avanço sai antes para ganho e perdido, e ganho exige orçamento aprovado com cliente", () => {
    const f = corpo("_lead_avancar_pelos_orcamentos");
    const sai = f.indexOf("v_lead.status IN ('ganho', 'perdido') THEN RETURN");
    expect(sai).toBeGreaterThan(-1);
    expect(f.indexOf("SET status = 'ganho'")).toBeGreaterThan(sai);
    expect(f).toContain("o.status::text IN ('aprovado', 'convertido') AND o.cliente_id IS NOT NULL");
  });

  it("a conversa só é ligada ao cliente quando o telefone dela é dele", () => {
    const f = corpo("_lead_avancar_pelos_orcamentos");
    const conversa = f.slice(f.indexOf("UPDATE public.whatsapp_conversas"), f.indexOf("INSERT INTO public.eventos_negocio"));
    expect(conversa).toContain("w.cliente_id IS NULL");
    expect(conversa).toMatch(/w\.telefone_normalizado IN \(\s*SELECT c\.telefone_normalizado FROM public\.clientes c WHERE c\.id = v_orc\.cliente_id/);
  });

  it("na edição comum não religa; na troca de cliente procura de novo", () => {
    const f = corpo("tg_orcamento_acha_lead");
    expect(f).toContain("OLD.lead_id IS NULL AND (");
    expect(f).toContain("NEW.status IS DISTINCT FROM OLD.status AND NEW.status::text IN ('enviado', 'aprovado')");
    expect(f).toMatch(
      /NEW\.lead_id = OLD\.lead_id AND OLD\.cliente_id IS NOT NULL\s+AND NEW\.cliente_id IS DISTINCT FROM OLD\.cliente_id\s+AND OLD\.status::text IN \('rascunho', 'enviado'\)/,
    );
    expect(f).toContain("OLD.lead_id = public._lead_do_orcamento(NULL, OLD.cliente_id, NULL, OLD.created_at)");
  });

  it("falha no lead nunca trava o orçamento", () => {
    for (const nome of ["tg_orcamento_acha_lead", "tg_orcamento_qualifica_lead"]) {
      expect(corpo(nome)).toMatch(/EXCEPTION WHEN OTHERS THEN\s+RAISE WARNING/);
    }
  });

  it("o avanço roda depois de qualquer gravação (sem 'OF lead_id') e o script pode rodar de novo", () => {
    expect(CODIGO).toMatch(/CREATE TRIGGER tg_orcamentos_acha_lead BEFORE INSERT OR UPDATE ON public\.orcamentos/);
    expect(CODIGO).toMatch(/CREATE TRIGGER tg_orcamentos_qualifica_lead AFTER INSERT OR UPDATE ON public\.orcamentos/);
    for (const t of ["tg_orcamentos_acha_lead", "tg_orcamentos_qualifica_lead"]) {
      expect(CODIGO).toContain(`DROP TRIGGER IF EXISTS ${t} ON public.orcamentos;`);
    }
    expect(CODIGO).not.toMatch(/CREATE FUNCTION/);
  });

  it("nenhuma mensagem sai daqui", () => {
    expect(CODIGO).not.toMatch(/enfileirar|notificacoes_fila|net\.http|whatsapp_responder|whatsapp_mensagens/i);
  });
});

describe("a tela de leads, com a etapa andando sozinha", () => {
  it("quem está em Orçamento abre o Converter com a caixa desmarcada", () => {
    expect(TELA).toContain('setComOrcamento(l.status !== "orcamento")');
    expect(TELA).not.toContain("setComOrcamento(true)");
  });

  it("o aviso fala da etapa, sem afirmar que o orçamento existe, em letra de 16px", () => {
    expect(TELA).toMatch(
      /converter\?\.status === "orcamento" && \(\s*<span className="block text-base text-foreground">\s*Este lead está na etapa Orçamento\. Marque só se precisar abrir outro\./,
    );
    expect(TELA).not.toContain("já tem orçamento");
  });
});

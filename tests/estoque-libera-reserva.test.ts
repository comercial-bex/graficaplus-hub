import { describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MateriaisPrevistosCard } from "../src/components/materiais-previstos-card";
import {
  avisoDeMaterialSemBaixa,
  consumoPorMaterial,
  motivosDaEstimativa,
  resumoDaBaixa,
} from "../src/domain/os/materiais-da-os";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ hasPermission: () => true, hasAnyRole: () => true }) }));

/**
 * Reservas presas (08/12/2026): 6 reservas continuavam ativas em 4 OS concluídas, porque nada no banco liberava e o
 * vendedor, sem `estoque.exit`, fechava sem baixar. Ensaiado no banco em transação desfeita: presas 6 -> 0, saldo
 * igual, 0 lotes divergentes, marcadas 0 -> 4, refechar a 174 gerou 0 movimentos, a 223 foi 5,83 -> 5,84 -> 5,83 no
 * custo de material (baixa e estorno), a 231 cancelada aceitou a baixa.
 */
const PASTA = join(__dirname, "..", "drizzle/migrations");
// O número e o nome são decididos na aplicação: o arquivo é achado pelo que ele cria.
const arquivo = readdirSync(PASTA).find(
  (f) => f.endsWith(".sql") && readFileSync(join(PASTA, f), "utf8").includes("FUNCTION public.liberar_reservas_da_os("),
);
const SQL = arquivo ? readFileSync(join(PASTA, arquivo), "utf8") : "";
const CODIGO = SQL.replace(/--[^\n]*/g, "");

const trecho = (inicio: string, fim: string) => {
  const i = SQL.indexOf(inicio);
  const j = SQL.indexOf(fim, i + inicio.length);
  expect(i, `não achei "${inicio}"`).toBeGreaterThanOrEqual(0);
  expect(j, `não achei "${fim}"`).toBeGreaterThan(i);
  return SQL.slice(i, j);
};
const BAIXA = () => trecho("-- 7. Baixa depois de encerrar", "-- 8. Estorno");
const ESTORNO = () => trecho("-- 8. Estorno", "-- 9. fechar_os");
const FECHAR = () => trecho("-- 9. fechar_os", "-- 10. Acerto");

describe("a migração não apaga nada e não cria saldo", () => {
  it("existe", () => {
    expect(arquivo, "falta a migração das reservas em drizzle/migrations").toBeDefined();
  });

  it("sem DELETE, TRUNCATE, BEGIN ou COMMIT, e sem mexer em preço", () => {
    expect(CODIGO).not.toMatch(/\bDELETE\s+FROM\b|\bTRUNCATE\b|^\s*(BEGIN|COMMIT)\s*;/im);
    expect(CODIGO).not.toMatch(/UPDATE\s+public\.(materiais|orcamentos|orcamento_itens|itens_os)\b/i);
    expect(CODIGO).not.toMatch(/valor_total\s*=/i);
  });

  it("o lote só tem a quantidade RESERVADA reduzida, nunca abaixo de zero", () => {
    const updates = [...CODIGO.matchAll(/UPDATE\s+public\.material_lotes\s+SET\s+(\w+)\s*=\s*([^\n]+)/gi)];
    expect(updates).toHaveLength(1);
    expect(updates[0][1]).toBe("quantidade_reservada");
    expect(updates[0][2]).toContain("greatest(quantidade_reservada - ");
    expect(SQL).toContain("SET status='liberada', liberada_em=now(), liberada_motivo=p_motivo");
  });
});

describe("toda porta que encerra a OS libera a reserva", () => {
  it("o gatilho cobre concluída, faturada e cancelada", () => {
    expect(SQL).toContain("NEW.status::text IN ('concluido','faturado','cancelado')");
    expect(SQL).toContain("AFTER UPDATE OF status ON public.ordens_servico");
  });

  it.each([
    "os_material_sem_baixa(uuid)",
    "os_material_sem_baixa_texto(uuid)",
    "liberar_reservas_da_os(uuid, text)",
    "tg_os_libera_reservas()",
    "tg_os_marca_estoque_baixado()",
  ])("%s não é chamável de fora", (f) => {
    expect(SQL).toContain(`REVOKE ALL ON FUNCTION public.${f} FROM PUBLIC, anon, authenticated;`);
  });

  it("OS encerrada não reserva de novo, e a reserva liberada não trava a reabertura", () => {
    expect(SQL).toContain("OS encerrada não reserva material.");
    expect(SQL).toContain("$k$ AND status <> 'liberada'$k$");
  });

  it.each([
    "reservar_materiais_os_interno mudou",
    "baixar_estoque_os mudou",
    "estornar_baixa_estoque_os mudou",
    "fechar_os mudou",
  ])("a troca na definição viva para com erro: %s", (motivo) => {
    expect(SQL).toContain(`RAISE EXCEPTION '${motivo}: revisar migração'`);
  });
});

describe("baixa depois do fechamento", () => {
  it("vale também para a OS cancelada, sem mexer no custo real dela", () => {
    expect(BAIXA()).toContain("if v_status_os in ('concluido','faturado','cancelado') then");
    expect(BAIXA()).toContain("if v_status_os <> 'cancelado' then");
  });

  it("tira a estimativa por uma linha negativa, para o custo não contar duas vezes", () => {
    expect(BAIXA()).toContain("values (p_os_id, 'material', 'fechamento_assistido', -1, v_est, v_uid)");
    expect(BAIXA()).toContain("'sem_baixa', public.os_material_sem_baixa_texto(p_os_id)");
  });

  it("o estorno de todas as baixas devolve a estimativa", () => {
    expect(ESTORNO()).toContain("'material', 'estimativa_restaurada', 1, x.v, v_uid");
    expect(ESTORNO()).toContain("custo_real = coalesce(v.custo_realizado,0)");
  });
});

describe("fechar_os", () => {
  it("não baixa estoque sozinha em OS já concluída ou faturada", () => {
    const f = FECHAR();
    const guarda = f.indexOf("IF v_ja_fechada THEN");
    const senao = f.indexOf("ELSE", guarda);
    expect(f).toContain("SELECT o7.status::text IN ('concluido','faturado') INTO v_ja_fechada");
    expect(guarda).toBeGreaterThanOrEqual(0);
    expect(f.indexOf("PERFORM public.baixar_estoque_os(fechar_os.os_id);")).toBeGreaterThan(senao);
    expect(f.match(/PERFORM public\.baixar_estoque_os/g)).toHaveLength(1);
  });

  it("diz o motivo certo e o que ficou sem baixa", () => {
    expect(FECHAR()).toContain("quem fechou não tem permissão de baixar estoque");
    expect(FECHAR()).toContain("o estoque não permitiu a baixa");
    expect(FECHAR()).toContain("'Estoque sem baixa: '");
    // A OS não aceita uma segunda baixa: depois de baixa parcial o texto não pode mandar baixar de novo.
    expect(FECHAR()).toMatch(/CASE WHEN v_baixa_agora THEN '\. Essa diferença se acerta no inventário\.'\s+ELSE '[^']*registre a baixa\.' END/);
  });

  it("o custo previsto do material não entra duas vezes", () => {
    expect(FECHAR()).toMatch(/IF v_valor_mat > 0 AND NOT EXISTS[\s\S]*?co\.origem = 'fechamento_assistido'/);
  });
});

describe("o que a tela lê", () => {
  it("reserva liberada ou baixada não soma em 'reservado'", () => {
    const r = (status: string) => ({ material_id: "m", quantidade: 10, quantidade_baixada: 4, status });
    const soma = consumoPorMaterial(
      [{ material_id: "m", quantidade: "4", tipo: "saida" }],
      [r("reservada"), r("parcial"), r("liberada"), r("baixada")],
    );
    expect(soma.get("m")).toEqual({ material_id: "m", consumido: 4, reservado: 12 });
    expect(consumoPorMaterial([], [r("liberada")]).size).toBe(0);
  });

  it("acha o aviso de material sem baixa no que o fechamento devolve", () => {
    const aviso = "Estoque sem baixa: Lona 2,00 m². Se foi usado, registre a baixa.";
    expect(avisoDeMaterialSemBaixa(["Sem inspeção de qualidade registrada.", aviso])).toBe(aviso);
    expect(avisoDeMaterialSemBaixa(["Sem inspeção de qualidade registrada."])).toBeUndefined();
    expect(motivosDaEstimativa(null)).toEqual([]);
  });

  it("baixa parcial diz o que faltou; sem o campo (banco antigo) é sucesso comum", () => {
    expect(resumoDaBaixa(1, "Lona 2,00 m²")).toMatchObject({ parcial: true });
    expect(resumoDaBaixa(1, "Lona 2,00 m²").mensagem).toContain("Ficou sem baixa: Lona 2,00 m².");
    expect(resumoDaBaixa(2, undefined)).toEqual({ mensagem: "2 material(is) baixado(s).", parcial: false });
  });
});

describe("o card de materiais, desenhado", () => {
  const desenhar = (encerrada: boolean) => {
    const cliente = new QueryClient();
    const falta = { material_id: "m", material: "Lona", unidade: "m2", necessario: 3, disponivel: 1, faltante: 2 };
    cliente.setQueryData(["os-materiais", "os1"], { faltas: [falta], porMaterial: consumoPorMaterial([], []), obrigatorios: new Set(["m"]) });
    return renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client: cliente },
        createElement(MateriaisPrevistosCard, { osId: "os1", encerrada }),
      ),
    );
  };

  it("em OS aberta oferece reservar e comprar", () => {
    const html = desenhar(false);
    expect(html).toContain("Reservar estoque");
    expect(html).toContain("Compre antes de produzir");
    expect(html).toContain("falta 2");
    expect(html).toContain("obrigatorio-m");
  });

  it("em OS encerrada só conta o que houve", () => {
    const html = desenhar(true);
    expect(html).toContain("precisa 3 m2");
    expect(html).not.toContain("obrigatorio-m");
    expect(html).not.toContain("Reservar estoque");
    expect(html).not.toContain("Compre antes de produzir");
    expect(html).not.toContain("falta 2");
  });
});

describe("as telas", () => {
  const ler = (f: string) => readFileSync(join(__dirname, "..", f), "utf8");
  const TELA = ler("src/routes/_authenticated/os.$id.tsx");

  it("a OS passa ao card se está encerrada", () => {
    expect(TELA).toContain('encerrada={["concluido", "faturado", "cancelado"].includes(os.status)}');
  });

  it("o motivo da estimativa fica escrito na OS, em 16 px, e a frase antiga saiu", () => {
    expect(TELA).toMatch(/role="status" className="[^"]*text-base text-foreground"/);
    expect(TELA).not.toContain("a margem real desta OS é a prevista");
    expect(ler("src/components/os/finalizar-os-dialog.tsx")).not.toContain("a margem real é a prevista");
  });

  it("'Baixar estoque' não depende de a OS estar aberta", () => {
    expect(TELA.match(/disabled=\{os\.estoque_baixado\}/g)).toHaveLength(2);
    expect(TELA).toContain('const podeBaixarEstoque = hasPermission("estoque.exit");');
  });
});

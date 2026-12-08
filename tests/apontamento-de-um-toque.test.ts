import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Apontamento de um toque e a data real da entrega (08/12/2026). Medido no banco: 61 OS, nenhuma com
 * `data_entrega_real`, e 7 apontamentos na história.
 */

const ler = (f: string) => readFileSync(f, "utf8");
const TOQUE = ler("src/components/os/um-toque.tsx");
// O nome da migração é decidido na aplicação: procura pelo conteúdo.
const SQL = () =>
  readdirSync("drizzle/migrations")
    .filter((f) => f.endsWith(".sql"))
    .map((f) => ler(join("drizzle/migrations", f)))
    .find((s) => s.includes("FUNCTION public.tg_entrega_grava_data_real")) ?? "";

describe("Começar e Terminar de um toque", () => {
  it("usa as funções que já existem, com botão grande", () => {
    for (const rpc of ["comecar_na_maquina", "terminar_so_esta_maquina", "cliente_retirou"]) {
      expect(TOQUE).toContain(`"${rpc}"`);
    }
    expect(TOQUE).toContain('BOTAO_GRANDE = "h-14 w-full text-base');
    // Nada de status direto nem de dinheiro neste caminho.
    expect(TOQUE).not.toContain("avancar_os_status");
    expect(TOQUE).not.toMatch(/custo_hora|valor_total|R\$/);
  });

  it("não oferece de novo a retirada já registrada e relê o histórico da OS", () => {
    expect(TOQUE).toContain("retirada && !entregue && !retiradaFeita.data");
    expect(TOQUE).toContain('["historico-os", osId]');
  });

  it("está na OS, no painel da oficina, na ficha do quadro e na agenda de máquinas", () => {
    expect(ler("src/routes/_authenticated/os.$id.tsx")).toContain(
      "<ApontamentoDeUmToque os={os} />",
    );
    expect(ler("src/components/painel/PainelProducao.tsx")).toContain(
      "<BotoesTerminar abertos={abertos} />",
    );
    expect(ler("src/components/kanban/maquina-da-os.tsx")).toContain("<BotoesTerminar");
    const agenda = ler("src/routes/_authenticated/maquinas-agenda.tsx");
    expect(agenda).toContain("<BotoesTerminar abertos={rodando} />");
    expect(agenda).toContain("<BotaoComecarNaMaquina");
  });
});

describe("data real da entrega", () => {
  it("é gravada na baixa da entrega ou retirada, sem regravar a que já existe", () => {
    const sql = SQL();
    expect(sql).toContain("AFTER INSERT OR UPDATE OF status ON public.entregas_instalacoes");
    expect(sql).toContain("IF public.os_saiu_fisicamente(NEW.os_id) THEN");
    expect(sql).toContain("AND o.data_entrega_real IS NULL;");
    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.tg_entrega_grava_data_real() FROM PUBLIC, anon, authenticated;",
    );
  });

  it("não mexe em status, não preenche OS antiga e não manda mensagem", () => {
    const sql = SQL();
    const doGatilho = sql.slice(sql.indexOf("FUNCTION public.tg_entrega_grava_data_real"));
    expect(doGatilho).not.toMatch(/SET\s+status|enfileirar|notificacao|net\.http/i);
    expect(sql.match(/UPDATE public\.ordens_servico/g)?.length).toBe(2);
  });
});

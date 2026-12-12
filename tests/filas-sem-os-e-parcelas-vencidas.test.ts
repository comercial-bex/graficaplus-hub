import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { filaSemOs, fraseDeEspera } from "../src/domain/orcamentos/fila-sem-os";
import { fraseDoAtraso, parcelasVencidas } from "../src/domain/financeiro/parcelas-vencidas";

const ler = (c: string) => readFileSync(join(process.cwd(), c), "utf8");

describe("fila dos aprovados sem OS", () => {
  const lista = [
    { id: "a", numero: 1, aprovado_em: "2026-12-07T12:00:00Z" },
    // 01h UTC ainda é o dia 30/11 em Macapá.
    { id: "b", numero: 2, aprovado_em: "2026-12-01T01:00:00Z" },
    { id: "historico", numero: 3, aprovado_em: "2026-09-01T12:00:00Z" },
  ];

  it("só entra o que o banco mandou, o mais antigo primeiro, com os dias da casa", () => {
    const fila = filaSemOs(lista, ["a", "b"], "2026-12-08");
    expect(fila.map((o) => [o.id, o.dias])).toEqual([
      ["b", 8],
      ["a", 1],
    ]);
    expect(fraseDeEspera(1)).toBe("aprovado ontem");
    expect(fraseDeEspera(8)).toBe("aprovado há 8 dias");
  });

  it("a tela usa o mesmo filtro do lembrete e leva ao orçamento", () => {
    const tela = ler("src/routes/_authenticated/orcamentos.index.tsx");
    expect(tela).toContain('.is("sem_os_motivo", null)');
    expect(tela).toContain("<FilaAprovadosSemOs");
    // Lista que não chegou ou falhou não vira "0 esperando".
    expect(tela).toContain("const filaChegou = listaChegou && !!filaDaOs.data;");
    expect(tela).toContain("falhou={filaDaOs.isError || listaFalhou}");
    expect(ler("src/components/orcamento/fila-aprovados-sem-os.tsx")).toContain(
      'to="/orcamentos/$id"',
    );
  });

  it("a migração libera a leitura da coluna do filtro só para quem entrou", () => {
    const pasta = join(process.cwd(), "drizzle/migrations");
    const sql = (existsSync(pasta) ? readdirSync(pasta) : [])
      .filter((f) => f.endsWith(".sql"))
      .map((f) => readFileSync(join(pasta, f), "utf8"))
      .join("\n");
    expect(sql).toMatch(
      /GRANT SELECT \(sem_os_motivo\) ON (public\.)?"?orcamentos"? TO authenticated/i,
    );
  });
});

describe("fila das parcelas vencidas", () => {
  const p = (vencimento: string | null, valor: number, atrasada: boolean, status = "prevista") => ({
    vencimento,
    valor,
    atrasada,
    status,
  });

  it("uma linha por parcela atrasada, a mais antiga primeiro, com os dias", () => {
    const contas = [
      { id: 1, parcelas: [p("2026-12-07", 10, true), p("2026-12-30", 20, false)] },
      {
        id: 2,
        parcelas: [
          p("2026-11-08", 30, true),
          p("2026-11-01", 40, false, "paga"),
          p(null, 50, false),
        ],
      },
    ];
    const fila = parcelasVencidas(contas, "2026-12-08");
    expect(fila.map((l) => [l.conta.id, l.parcela.valor, l.dias])).toEqual([
      [2, 30, 30],
      [1, 10, 1],
    ]);
    expect(fraseDoAtraso(1)).toBe("1 dia de atraso");
    expect(fraseDoAtraso(30)).toBe("30 dias de atraso");
  });

  it("está em Contas a receber e não tem botão de enviar nada ao cliente", () => {
    expect(ler("src/routes/_authenticated/a-receber.tsx")).toContain("<FilaDeParcelasVencidas");
    const fila = ler("src/components/financeiro/fila-de-parcelas-vencidas.tsx");
    expect(fila).not.toMatch(/wa\.me|api\/whatsapp|supabase|Enviar|Cobrar/);
  });
});

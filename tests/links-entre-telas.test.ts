import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buscaPorId, contasDoLink, idDaBusca } from "../src/domain/relacionados/filtro-do-link";
import { eloDeRecebimento, elosDoCliente } from "../src/domain/relacionados/elos";
import { getRoutePermissions } from "../src/lib/permissions";

/** Links entre as telas: o número da OS, do orçamento e o nome do cliente levam à ficha, e as listas abrem filtradas. */

const ler = (c: string) => readFileSync(c, "utf8");
const rota = (nome: string) => ler(`src/routes/_authenticated/${nome}.tsx`);
const ID = "11111111-2222-3333-4444-555555555555";

describe("o filtro que vem no endereço", () => {
  it("só aceita id de verdade", () => {
    expect(idDaBusca(ID)).toBe(ID);
    for (const ruim of ["abc", "", 12, null, undefined]) expect(idDaBusca(ruim)).toBeUndefined();
    expect(buscaPorId({ os: ID, cliente: "x", outra: ID }, "os", "cliente")).toEqual({ os: ID });
  });

  it("separa as contas da OS ou do cliente; sem pedido, vêm todas", () => {
    const contas = [
      { os_id: "os1", cliente_id: "c1" },
      { os_id: "os2", cliente_id: "c1" },
      { os_id: null, cliente_id: "c2" },
    ];
    expect(contasDoLink(contas, {})).toHaveLength(3);
    expect(contasDoLink(contas, { os: "os2" })).toEqual([contas[1]]);
    expect(contasDoLink(contas, { cliente: "c1" })).toHaveLength(2);
  });

  it("o elo A receber leva o id da ficha de onde saiu", () => {
    const erro = { estado: "erro" } as const;
    expect(eloDeRecebimento(erro, "os", "os1")?.destino).toEqual({ rota: "a-receber", osId: "os1" });
    const doCliente = elosDoCliente({ clienteId: "c1", contas: erro, parceiro: { estado: "sem_acesso" } });
    expect(doCliente[0]?.destino).toEqual({ rota: "a-receber", clienteId: "c1" });
  });

  it("as três listas de destino leem o filtro do endereço e oferecem ver tudo", () => {
    for (const tela of ["a-receber", "entregas", "parceiros"]) {
      expect(rota(tela), tela).toMatch(/validateSearch/);
      expect(rota(tela), tela).toMatch(/Route\.useSearch\(\)/);
      expect(rota(tela), tela).toMatch(/<AvisoDoLink/);
    }
  });
});

describe("o link para a ficha", () => {
  const LINK = ler("src/components/relacionados/link-do-registro.tsx");

  it("só existe para quem abre a tela de destino, e cada destino é uma rota real", () => {
    expect(LINK).toMatch(/getRoutePermissions\(CAMINHO\[tipo\]\)/);
    for (const caminho of ["/os", "/orcamentos", "/clientes"]) expect(getRoutePermissions(caminho)).not.toBeNull();
    for (const arquivo of ["os.$id", "orcamentos.$id", "clientes.$id"]) {
      expect(rota(arquivo)).toContain(`createFileRoute("/_authenticated/${arquivo.replace(".", "/")}")`);
    }
  });

  it("está em cada lista que não levava ao registro", () => {
    const telas = [
      "avisos",
      "entregas",
      "financeiro",
      "maquinas-agenda",
      "movimentacoes",
      "ocorrencias",
      "perdas",
      "pos-venda",
      "producao-3d",
      "whatsapp-monitor",
      "funil",
      "leads",
    ];
    for (const tela of telas) expect(rota(tela), tela).toMatch(/<LinkDoRegistro/);
    expect(ler("src/components/avisos/avisos-enviados.tsx")).toMatch(/<LinkDoRegistro/);
    expect(ler("src/components/crm/quadro-de-leads.tsx")).toMatch(/<LinkDoRegistro/);
  });

  it("nos avisos pendentes, cliente apagado (o nome vem da mensagem guardada) não vira link", () => {
    expect(rota("avisos")).toContain('id={a.cliente_visivel ? a.cliente_id : null}');
  });
});

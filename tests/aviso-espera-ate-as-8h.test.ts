import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CABECALHO_DO_DESPACHANTE } from "../src/domain/whatsapp/despachante";
import {
  avisoEspera,
  EVENTOS_QUE_ESPERAM,
  horaDeEsperar,
  quandoOAvisoSai,
} from "../src/domain/whatsapp/horario-do-aviso";
import { fraseDoAviso, ROTULO_DO_AVISO } from "../src/domain/os/movimentos";

/**
 * Decisão do dono (25/12/2026): "Segurar das 20h às 8h". O aviso automático de pedido criado à
 * noite sai às 8h; o resto da fila não espera. O banco é falso, mas FILTRA as linhas como o de
 * verdade, e o fetch é trocado: nada sai para a rede. Dados inventados.
 */

type Linha = Record<string, unknown> & { id: string; status: string; evento: string };

const banco = vi.hoisted(() => ({ tabelas: {} as Record<string, Record<string, unknown>[]> }));

vi.mock("@/integrations/supabase/client.server", () => {
  const from = (tabela: string) => {
    let linhas = [...(banco.tabelas[tabela] ?? [])];
    let mudar: Record<string, unknown> | null = null;
    let uma = false;
    const cadeia: Record<string, unknown> = {
      select: () => cadeia,
      insert: () => cadeia,
      order: () => cadeia,
      or: () => cadeia,
      lt: (c: string, v: string) => ((linhas = linhas.filter((l) => String(l[c]) < v)), cadeia),
      lte: (c: string, v: string) => ((linhas = linhas.filter((l) => String(l[c]) <= v)), cadeia),
      eq: (c: string, v: unknown) => ((linhas = linhas.filter((l) => l[c] === v)), cadeia),
      in: (c: string, v: unknown[]) => ((linhas = linhas.filter((l) => v.includes(l[c]))), cadeia),
      not: (c: string, op: string, v: string) => {
        if (op !== "in") throw new Error(`operador fora do teste: ${op}`);
        const fora = v.slice(1, -1).split(",");
        linhas = linhas.filter((l) => !fora.includes(String(l[c])));
        return cadeia;
      },
      limit: (n: number) => ((linhas = linhas.slice(0, n)), cadeia),
      update: (campos: Record<string, unknown>) => ((mudar = campos), cadeia),
      maybeSingle: () => ((uma = true), cadeia),
      single: () => ((uma = true), cadeia),
      then: (ok: (v: unknown) => unknown, falha: (e: unknown) => unknown) => {
        if (mudar) for (const l of linhas) Object.assign(l, mudar);
        const copia = linhas.map((l) => ({ ...l }));
        return Promise.resolve({ data: uma ? (copia[0] ?? null) : copia, error: null }).then(ok, falha);
      },
    };
    return cadeia;
  };
  return {
    supabaseAdmin: {
      from,
      rpc: () => Promise.resolve({ data: null, error: null }),
      auth: { getUser: async () => ({ data: { user: null }, error: { message: "sem sessão" } }) },
    },
  };
});

const TOKEN = "um-token-que-so-o-teste-conhece-1234567890";
const GRUPO = "120363000000000000-group";
// Macapá é UTC-3.
const NOITE = "2026-12-26T01:00:00Z"; // 22h
const ANTES_DAS_8 = "2026-12-26T10:59:00Z"; // 7h59
const AS_8 = "2026-12-26T11:00:00Z"; // 8h

let enviados: string[] = [];

function aviso(id: string, evento: string, extra: Record<string, unknown> = {}): Linha {
  return {
    id,
    canal: "whatsapp",
    destinatario: "5596991112233",
    evento,
    template: evento,
    entidade: "ordem_servico",
    entidade_id: `os-${id}`,
    variaveis: { texto: id },
    status: "pendente",
    tentativas: 0,
    max_tentativas: 5,
    created_at: NOITE,
    updated_at: NOITE,
    ...extra,
  };
}

async function rodadaEm(quando: string) {
  vi.setSystemTime(new Date(quando));
  enviados = [];
  const { despacharPeloServidor } = await import("../src/lib/api/whatsapp-enviar.server");
  const r = await despacharPeloServidor(
    new Request("https://print.exemplo/api/whatsapp/despachar", {
      method: "POST",
      headers: { [CABECALHO_DO_DESPACHANTE]: TOKEN },
      body: "{}",
    }),
  );
  expect(r.status).toBe(200);
  return enviados;
}

const situacao = (id: string) => banco.tabelas.notificacoes_fila.find((l) => l.id === id)!;

describe("a rodada do despachante à noite", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.stubEnv("DESPACHANTE_TOKEN", TOKEN);
    vi.stubEnv("ZAPI_TOKEN", "zapi-token-do-teste");
    vi.stubEnv("ZAPI_CLIENT_TOKEN", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) => {
        enviados.push(String(JSON.parse(String(init?.body ?? "{}")).message));
        return new Response(JSON.stringify({ messageId: "MSG-1" }), { status: 200 });
      }),
    );
    banco.tabelas = {
      whatsapp_instancias: [{ id: "inst-1", zapi_instance_id: "INST", conectado: true, ativa: true }],
      notificacao_templates: [...EVENTOS_QUE_ESPERAM, "aviso_grupo_equipe", "parceiro_acesso"].map((evento) => ({
        evento,
        canal: "whatsapp",
        corpo: "{{texto}}",
        ativo: true,
      })),
      ordens_servico: [],
      notificacoes_fila: [],
    };
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("segura os avisos de pedido sem gastar tentativa e solta todos às 8h", async () => {
    banco.tabelas.notificacoes_fila = EVENTOS_QUE_ESPERAM.map((e) => aviso(e, e));
    expect(await rodadaEm(NOITE)).toEqual([]);
    expect(await rodadaEm(ANTES_DAS_8)).toEqual([]);
    for (const e of EVENTOS_QUE_ESPERAM) expect(situacao(e)).toMatchObject({ status: "pendente", tentativas: 0 });

    expect(await rodadaEm(AS_8)).toEqual([...EVENTOS_QUE_ESPERAM]);
    for (const e of EVENTOS_QUE_ESPERAM) expect(situacao(e).status).toBe("enviado");
  });

  it("o aviso à equipe e o acesso do parceiro saem à noite, mesmo atrás de 20 que esperam", async () => {
    banco.tabelas.notificacoes_fila = [
      ...Array.from({ length: 20 }, (_, i) => aviso(`espera-${i}`, "os_em_producao")),
      aviso("grupo", "aviso_grupo_equipe", { destinatario: GRUPO }),
      aviso("acesso", "parceiro_acesso", { entidade: "parceiro" }),
    ];
    expect(await rodadaEm(NOITE)).toEqual(["grupo", "acesso"]);
  });

  it("OS cancelada durante a espera: o aviso não sai", async () => {
    banco.tabelas.notificacoes_fila = [aviso("a", "os_em_producao"), aviso("b", "os_em_producao")];
    banco.tabelas.ordens_servico = [
      { id: "os-a", status: "cancelado" },
      { id: "os-b", status: "em_impressao" },
    ];
    expect(await rodadaEm(AS_8)).toEqual(["b"]);
    expect(situacao("a")).toMatchObject({ status: "cancelado", ultimo_erro: "a OS foi cancelada antes de o aviso sair" });
  });
});

describe("a regra das 20h às 8h", () => {
  it.each([
    ["2026-12-25T22:59:00Z", false], // 19h59
    ["2026-12-25T23:00:00Z", true], // 20h
    ["2026-12-26T03:00:00Z", true], // meia-noite
    [ANTES_DAS_8, true],
    [AS_8, false],
  ])("%s", (quando, espera) => {
    expect(horaDeEsperar(new Date(quando))).toBe(espera);
  });

  it("vale para toda etapa da OS que avisa o cliente, e para o orçamento aprovado", () => {
    expect([...EVENTOS_QUE_ESPERAM].sort()).toEqual([...Object.keys(ROTULO_DO_AVISO), "orcamento_aprovado"].sort());
    expect(avisoEspera("aviso_grupo_equipe", new Date(NOITE))).toBe(false);
    expect(avisoEspera("os_concluida", new Date(NOITE))).toBe(true);
  });

  it("a tela diz a hora certa", () => {
    expect(quandoOAvisoSai(new Date(NOITE))).toBe("às 8h da manhã");
    expect(quandoOAvisoSai(new Date(AS_8))).toBe("em até 2 minutos");
    expect(fraseDoAviso("aguardando_entrega", "os_pronta_entrega", new Date(NOITE))).toEqual({
      titulo: "Etapa atualizada · aviso agendado",
      descricao: "Pronto para entregar: sai pelo WhatsApp às 8h da manhã.",
    });
  });
});

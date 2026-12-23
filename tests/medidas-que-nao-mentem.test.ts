import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ROTULO_DO_ESTOQUE, situacaoDoEstoque } from "../src/domain/estoque/repor";
import { osPrecisaDeMaquina } from "../src/domain/os/etapas";
import { tempoSemContato } from "../src/domain/parceiros/sem-contato";
import { semTokenDoZapi } from "../src/domain/whatsapp/zapi-envio";

/** Números e avisos que diziam o que não era, achados no banco vivo em 23/12/2026. */

const ler = (p: string) => readFileSync(p, "utf8");

describe("estoque", () => {
  it("só pede reposição de quem tem mínimo definido", () => {
    expect(situacaoDoEstoque(0, 5)).toBe("repor");
    expect(situacaoDoEstoque("5", "5")).toBe("repor");
    expect(situacaoDoEstoque(6, 5)).toBe("ok");
    expect(situacaoDoEstoque(0, 0)).toBe("sem_estoque");
    expect(situacaoDoEstoque(null, null)).toBe("sem_estoque");
    expect(situacaoDoEstoque(3, null)).toBe("ok");
    expect(ROTULO_DO_ESTOQUE.sem_estoque).toBe("Sem estoque");
  });
});

describe("conflitos de agenda", () => {
  it("a OS que saiu da produção não gera alerta", () => {
    for (const s of [
      "concluido",
      "faturado",
      "aguardando_retirada",
      "em_entrega",
      "em_instalacao",
      "cancelado",
      "pausado",
    ]) {
      expect(osPrecisaDeMaquina(s), s).toBe(false);
    }
    for (const s of ["entrada", "design", "em_acabamento", undefined, null, "status_novo"]) {
      expect(osPrecisaDeMaquina(s), String(s)).toBe(true);
    }
  });
  it("a tela lê o status da OS e usa o corte", () => {
    const tela = ler("src/routes/_authenticated/conflitos-agenda.tsx");
    expect(tela).toContain("ordens_servico(id, numero, titulo, status, prazo_entrega");
    expect(tela).toContain("osPrecisaDeMaquina(r.ordens_servico?.status)");
  });
});

describe("parceiros", () => {
  it("fala em dias depois de dois dias", () => {
    expect(tempoSemContato(30)).toBe("30h");
    expect(tempoSemContato(48)).toBe("2 dias");
    expect(tempoSemContato(900)).toBe("37 dias");
    expect(tempoSemContato(null)).toBe("0h");
  });
  it("pedido encerrado por decisão não espera OS", () => {
    expect(ler("src/routes/_authenticated/parceiros.tsx")).toContain(
      '.not("sem_os_motivo", "is", null)',
    );
  });
});

describe("o token do Z-API não vai para o log", () => {
  it("some do endereço que o erro do fetch traz", () => {
    const erro =
      'Too many redirects. https://api.z-api.io/instances/ABC/token/SEGREDO123/send-text ("x")';
    expect(semTokenDoZapi(erro)).toBe(
      'Too many redirects. https://api.z-api.io/instances/ABC/token/***/send-text ("x")',
    );
    expect(semTokenDoZapi(null)).toBeNull();
    expect(semTokenDoZapi("falha de rede")).toBe("falha de rede");
  });
  it("todo lugar que fala com o Z-API e devolve o erro passa por ele", () => {
    for (const p of [
      "whatsapp-enviar.server",
      "whatsapp-verificar.functions",
      "whatsapp-caixa.functions",
      "whatsapp-fotos.server",
    ]) {
      expect(ler(`src/lib/api/${p}.ts`), p).toContain("semTokenDoZapi(");
    }
  });
});

describe("a migração", () => {
  const sql = ler("supabase/migrations/20261223210000_medidas_que_nao_mentem.sql");
  it("mede a vez do cliente, traz a mediana e respeita quem olha", () => {
    expect(sql).toContain("security_invoker = true");
    expect(sql).toContain("IS DISTINCT FROM 'entrada'");
    expect(sql).toContain("minutos_mediana_resposta");
    expect(ler("src/routes/_authenticated/relatorios.tsx")).toContain("minutos_mediana_resposta");
  });
  it("não manda mensagem nem muda status", () => {
    expect(sql).not.toMatch(/INSERT INTO|whatsapp_fila_envio|notificacoes_fila|ordens_servico/i);
  });
  it("o cartão usa a mediana de todas as respostas, não a das conversas", () => {
    expect(ler("supabase/migrations/20261223220000_mediana_geral_da_resposta.sql")).toContain(
      "AS minutos_mediana_geral",
    );
    expect(ler("src/routes/_authenticated/relatorios.tsx")).toContain(
      "tempoMedioResposta[0]?.minutos_mediana_geral",
    );
  });
});

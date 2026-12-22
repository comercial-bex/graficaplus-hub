import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  FUNCAO_DE_NOVA_APROVACAO,
  MENSAGEM_FUNCAO_AUSENTE,
  acoesDoOrcamento,
  argumentosDaNovaAprovacao,
  mensagemDaFuncao,
  podePedirNovaAprovacao,
} from "../src/domain/orcamentos/acoes-do-orcamento";
import {
  frasesDaFaixa,
  mudouDepoisDeAprovado,
  type DiferencaDaVersao,
} from "../src/domain/orcamentos/o-que-mudou";
import {
  TEXTO_DEPOIS_DE_REABRIR,
  TEXTO_RESPOSTA_INESPERADA,
  TEXTO_SEM_MUDANCA,
  lerRespostaDaNovaAprovacao,
} from "../src/domain/orcamentos/nova-aprovacao";

/**
 * Pedir nova aprovação ao cliente (16/12/2026). Os números são os do orçamento 217: o cliente aprovou R$ 404,38 na
 * versão 2 e hoje o orçamento está em R$ 374,28, com um item trocado e a forma de pagamento alterada.
 */
const ler = (c: string) => readFileSync(c, "utf8");
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const AGORA = new Date("2026-12-16T10:00:00-03:00");
const TUDO = {
  aprovar: true,
  alterar: true,
  renovar: true,
  apagar: true,
  pedirNovaAprovacao: true,
};

const do217: DiferencaDaVersao = {
  tem_versao: true,
  numero: 2,
  status: "aprovada",
  valor_da_versao: 404.38,
  valor_atual: 374.28,
  mudou: true,
  valor_mudou: true,
  o_que_mudou: {
    mudou: true,
    itens_novos: 1,
    itens_tirados: 1,
    itens_mudados: 0,
    campos: [],
    termos: ["condicao_pagamento.forma"],
  },
};
const semMudanca: DiferencaDaVersao = {
  ...do217,
  valor_atual: 404.38,
  mudou: false,
  valor_mudou: false,
  o_que_mudou: {
    mudou: false,
    itens_novos: 0,
    itens_tirados: 0,
    itens_mudados: 0,
    campos: [],
    termos: [],
  },
};
const orc217 = {
  status: "aprovado",
  os_id: null,
  valor_total: 374.28,
  enviado_em: "2026-11-12T12:50:30Z",
  validade_dias: 20,
};

describe("quando a ação aparece", () => {
  it("aprovado e alterado, com permissão de enviar ou criar: aparece", () => {
    const a = acoesDoOrcamento(
      { ...orc217, mudou_desde_a_aprovacao: mudouDepoisDeAprovado(do217) },
      TUDO,
      AGORA,
    );
    expect(a.pedirNovaAprovacao).toBe(true);
    // As outras continuam como eram para aprovado: nenhuma.
    expect({ ...a, pedirNovaAprovacao: false }).toEqual({
      aprovar: false,
      recusar: false,
      expirar: false,
      renovar: false,
      apagar: false,
      pedirNovaAprovacao: false,
    });
  });

  it("aprovado sem alteração: não aparece", () => {
    expect(mudouDepoisDeAprovado(semMudanca)).toBe(false);
    expect(
      acoesDoOrcamento(
        { ...orc217, mudou_desde_a_aprovacao: mudouDepoisDeAprovado(semMudanca) },
        TUDO,
        AGORA,
      ).pedirNovaAprovacao,
    ).toBe(false);
    // Sem a comparação (consulta não voltou) também não: ausente conta como "não mudou".
    expect(acoesDoOrcamento(orc217, TUDO, AGORA).pedirNovaAprovacao).toBe(false);
  });

  it("só os termos mudaram (forma de pagamento): aparece, como a faixa", () => {
    const soTermo: DiferencaDaVersao = {
      ...semMudanca,
      o_que_mudou: { ...semMudanca.o_que_mudou, termos: ["condicao_pagamento.forma"] },
    };
    expect(mudouDepoisDeAprovado(soTermo)).toBe(true);
    expect(frasesDaFaixa(soTermo, "aprovado")).not.toBeNull();
  });

  it("convertido ou com OS: bloqueado, mesmo alterado e com todas as permissões", () => {
    for (const o of [
      { ...orc217, status: "convertido" },
      { ...orc217, os_id: "os-1" },
    ]) {
      expect(
        acoesDoOrcamento({ ...o, mudou_desde_a_aprovacao: true }, TUDO, AGORA).pedirNovaAprovacao,
      ).toBe(false);
    }
  });

  it("sem permissão: não aparece", () => {
    expect(
      podePedirNovaAprovacao(
        { status: "aprovado", os_id: null, mudou_desde_a_aprovacao: true },
        { pedirNovaAprovacao: false },
      ),
    ).toBe(false);
    expect(
      podePedirNovaAprovacao(
        { status: "aprovado", os_id: null, mudou_desde_a_aprovacao: true },
        {},
      ),
    ).toBe(false);
  });

  it("outro status que não aprovado: não aparece", () => {
    for (const status of ["rascunho", "enviado", "rejeitado", "expirado", "cancelado"]) {
      expect(
        podePedirNovaAprovacao(
          { status, os_id: null, mudou_desde_a_aprovacao: true },
          { pedirNovaAprovacao: true },
        ),
        status,
      ).toBe(false);
    }
  });

  it("a mudança só conta contra a versão APROVADA: última versão enviada não acende a ação", () => {
    expect(mudouDepoisDeAprovado({ ...do217, status: "enviada" })).toBe(false);
    expect(mudouDepoisDeAprovado({ tem_versao: false })).toBe(false);
    expect(mudouDepoisDeAprovado(null)).toBe(false);
  });
});

describe("a resposta do banco vira frase", () => {
  it("reaberto: versão nova, os dois valores e o lembrete de enviar", () => {
    const r = lerRespostaDaNovaAprovacao({
      ok: true,
      sem_mudanca: false,
      status: "enviado",
      versao_de_origem: 2,
      versao_nova: 3,
      valor_aprovado_anterior: 404.38,
      valor_novo: 374.28,
    });
    expect(r.tipo).toBe("reaberto");
    expect(r.mensagem).toBe(
      `Versão 3 criada e o orçamento voltou para Enviado ao cliente. O cliente tinha aprovado ${brl(404.38)} na versão 2; a versão nova está em ${brl(374.28)}. ${TEXTO_DEPOIS_DE_REABRIR}`,
    );
  });

  it("sem permissão para ver preço o banco não manda valor, e a frase não inventa", () => {
    const r = lerRespostaDaNovaAprovacao({
      ok: true,
      sem_mudanca: false,
      status: "enviado",
      versao_nova: 3,
      valor_aprovado_anterior: null,
      valor_novo: null,
    });
    expect(r.mensagem).toBe(
      `Versão 3 criada e o orçamento voltou para Enviado ao cliente. ${TEXTO_DEPOIS_DE_REABRIR}`,
    );
  });

  it("sem mudança: diz que nada foi reaberto", () => {
    expect(lerRespostaDaNovaAprovacao({ ok: true, sem_mudanca: true, status: "aprovado" })).toEqual(
      { tipo: "sem_mudanca", mensagem: TEXTO_SEM_MUDANCA },
    );
  });

  it("formato inesperado falha fechado", () => {
    for (const bruto of [
      null,
      [],
      "ok",
      { ok: false },
      { ok: true, status: "aprovado" },
      { ok: true },
    ]) {
      expect(lerRespostaDaNovaAprovacao(bruto)).toEqual({
        tipo: "inesperado",
        mensagem: TEXTO_RESPOSTA_INESPERADA,
      });
    }
  });

  it("erro do banco usa o padrão do módulo: texto pronto do banco, função ausente vira a mensagem simples", () => {
    expect(
      mensagemDaFuncao({ code: "PGRST202", message: "Could not find the function" }, "x"),
    ).toBe(MENSAGEM_FUNCAO_AUSENTE);
    expect(
      mensagemDaFuncao(
        {
          code: "P0001",
          message: "Este orçamento já virou ordem de serviço e não volta para aprovação.",
          details: "tem_os",
        },
        "x",
      ),
    ).toBe("Este orçamento já virou ordem de serviço e não volta para aprovação.");
    expect(
      mensagemDaFuncao(
        { code: "42501", message: "Permissão necessária: orcamentos.send ou orcamentos.create" },
        "x",
      ),
    ).toBe("Permissão necessária: orcamentos.send ou orcamentos.create");
  });

  it("argumentos: observação vazia vai nula", () => {
    expect(FUNCAO_DE_NOVA_APROVACAO).toBe("pedir_nova_aprovacao_do_orcamento");
    expect(argumentosDaNovaAprovacao("id-1")).toEqual({
      p_orcamento_id: "id-1",
      p_observacao: null,
    });
    expect(argumentosDaNovaAprovacao("id-1", "  trocou o item  ")).toEqual({
      p_orcamento_id: "id-1",
      p_observacao: "trocou o item",
    });
  });
});

describe("o botão na tela", () => {
  const botao = ler("src/components/orcamento/pedir-nova-aprovacao.tsx");
  const faixa = ler("src/components/orcamento/faixa-de-mudanca.tsx");
  const rota = ler("src/routes/_authenticated/orcamentos.$id.tsx");

  it("chama só a função do banco, com confirmação, e nunca grava status direto", () => {
    expect(botao).toMatch(
      /chamar\(\s*FUNCAO_DE_NOVA_APROVACAO,\s*argumentosDaNovaAprovacao\(orcamentoId\),?\s*\)/,
    );
    expect(botao).toContain('mensagemDaFuncao(error, "Não foi possível pedir nova aprovação.")');
    expect(botao).toContain("(supabase as unknown as { rpc: ChamadaDaFuncao }).rpc.bind(supabase)");
    expect(botao).not.toContain("as any");
    expect(botao).toContain("<ConfirmarAcao");
    expect(botao).not.toMatch(/\.update\(|\.from\("orcamentos"\)/);
    expect(botao).toContain("Pedir nova aprovação ao cliente");
  });

  it("o diálogo diz o que acontece, em texto simples", () => {
    const descricao = /descricao="([^"]+)"/.exec(botao)?.[1] ?? "";
    expect(descricao).toContain("volta para Enviado ao cliente");
    expect(descricao).toContain("o link do cliente volta a aceitar resposta");
    expect(descricao).toContain("A aprovação anterior continua registrada no histórico");
    expect(descricao).toContain("Nenhuma mensagem é enviada agora");
    for (const t of [...botao.matchAll(/(?:titulo|descricao|rotuloConfirmar)="([^"]+)"/g)].map(
      (m) => m[1],
    )) {
      expect(t, t).not.toMatch(/[—–→()]/);
    }
  });

  it("mora dentro da faixa de aprovado, para quem pode enviar ou criar", () => {
    expect(faixa).toContain("{frases.aprovada && podePedir && orcamento && (");
    expect(faixa).toContain(
      'hasPermission("orcamentos.send") || hasPermission("orcamentos.create")',
    );
    expect(faixa).toContain("mudou_desde_a_aprovacao: mudouDepoisDeAprovado(versao)");
    expect(faixa).toContain(
      "frasesDaFaixa(versao, statusDoOrcamento, { podePedirNovaAprovacao: podePedir })",
    );
    expect(rota).toContain(
      "<FaixaDeMudanca versao={versao} statusDoOrcamento={orc.status} erro={versaoErro} orcamento={orc} />",
    );
  });

  it("depois de pedir, a tela relê o orçamento, a versão, o histórico e a lista de aprovações", () => {
    expect(botao).toContain('qc.invalidateQueries({ queryKey: ["orcamento", orcamentoId] })');
    expect(botao).toContain('qc.invalidateQueries({ queryKey: ["vw-aprovacoes-orcamento"] })');
    expect(botao).toContain('qc.invalidateQueries({ queryKey: ["orcamento-aprovacoes"] })');
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  TEXTO_RESPOSTA_DA_ARTE,
  TEXTO_SEM_REGISTRO,
  resumoDaAprovacaoNaLista,
  ultimaAprovacaoPorOrcamento,
  type AprovacaoRegistrada,
  type LinhaDaLista,
} from "../src/domain/orcamentos/aprovacao-na-lista";

/**
 * A linha da tela /aprovacoes não cola o valor de hoje na aprovação antiga (16/12/2026). Antes: o 217 aparecia
 * APROVADO, R$ 374,28, última resposta 04/12. A aprovação de 04/12 foi de R$ 404,38.
 */
const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const linha217: LinhaDaLista = {
  status: "aprovado",
  valor_total: 374.28,
  enviado_em: "2026-11-12T12:50:30Z",
  aprovado_em: "2026-12-04T17:10:17Z",
  aprovado_por_nome: null,
  ultima_decisao_em: null,
};
const aprovacaoV2: AprovacaoRegistrada = {
  orcamento_id: "217",
  numero_versao: 2,
  valor_aprovado: 404.38,
  aprovada_em: "2026-12-04T17:10:17Z",
  canal: "equipe",
  cliente_nome: null,
  registrada_por_nome: "Maiara Brito",
};

describe("o 217 na lista", () => {
  it("aprovado e alterado: valor da versão aprovada, o de hoje ao lado e a divergência dita", () => {
    const r = resumoDaAprovacaoNaLista(linha217, aprovacaoV2, true);
    expect(r).toMatchObject({
      valor: 404.38,
      rotuloDoValor: "aprovado na versão 2",
      valorDeHoje: 374.28,
      divergente: true,
      dataDaResposta: "2026-12-04T17:10:17Z",
      textoDaResposta: "registrada por Maiara Brito",
    });
  });

  it("depois do pedido de nova aprovação: valor de hoje, e a aprovação antiga vira nota", () => {
    const r = resumoDaAprovacaoNaLista(
      { ...linha217, status: "enviado", enviado_em: "2026-12-16T13:30:00Z" },
      aprovacaoV2,
      true,
    );
    expect(r.valor).toBe(374.28);
    expect(r.rotuloDoValor).toBe("valor de hoje");
    expect(r.divergente).toBe(false);
    expect(r.dataDaResposta).toBe("2026-12-16T13:30:00Z");
    expect(r.nota).toBe(
      `Já aprovou a versão 2 por ${brl(404.38)} em 04/12/26. Espera resposta da versão nova.`,
    );
  });

  it("o cliente aprovou a versão nova pelo link: vale a aprovação mais nova", () => {
    const v3: AprovacaoRegistrada = {
      ...aprovacaoV2,
      numero_versao: 3,
      valor_aprovado: 374.28,
      canal: "link_do_cliente",
      cliente_nome: "Cliente Fulano",
      registrada_por_nome: null,
      aprovada_em: "2026-12-17T12:00:00Z",
    };
    const ultima = ultimaAprovacaoPorOrcamento([aprovacaoV2, v3]).get("217");
    expect(ultima?.numero_versao).toBe(3);
    const r = resumoDaAprovacaoNaLista(linha217, ultima, true);
    expect(r).toMatchObject({
      valor: 374.28,
      divergente: false,
      valorDeHoje: null,
      textoDaResposta: "pelo link, por Cliente Fulano",
    });
  });
});

describe("a coluna Última resposta mostra a resposta mais nova do cliente (achado do Codex no PR #536)", () => {
  it("aprovou o orçamento e DEPOIS pediu ajuste na arte: a data e o texto são da arte, e a aprovação vai numa linha própria", () => {
    const r = resumoDaAprovacaoNaLista(
      { ...linha217, ultima_decisao_em: "2026-12-10T15:00:00Z" },
      aprovacaoV2,
      true,
    );
    expect(r.dataDaResposta).toBe("2026-12-10T15:00:00Z");
    expect(r.textoDaResposta).toBe(TEXTO_RESPOSTA_DA_ARTE);
    expect(r.nota).toBe("Orçamento aprovado na versão 2 em 04/12/26, registrada por Maiara Brito.");
    // O valor continua o da versão aprovada, com o de hoje ao lado.
    expect(r).toMatchObject({ valor: 404.38, valorDeHoje: 374.28, divergente: true });
  });

  it("a arte foi respondida ANTES da aprovação: a resposta mais nova é a aprovação, sem linha extra", () => {
    const r = resumoDaAprovacaoNaLista(
      { ...linha217, ultima_decisao_em: "2026-12-01T10:00:00Z" },
      aprovacaoV2,
      true,
    );
    expect(r).toMatchObject({
      dataDaResposta: "2026-12-04T17:10:17Z",
      textoDaResposta: "registrada por Maiara Brito",
      nota: null,
    });
  });

  it("sem o registro de aprovações, a arte mais nova também ganha a coluna", () => {
    const r = resumoDaAprovacaoNaLista(
      { ...linha217, ultima_decisao_em: "2026-12-10T15:00:00Z" },
      undefined,
      false,
    );
    expect(r.dataDaResposta).toBe("2026-12-10T15:00:00Z");
    expect(r.textoDaResposta).toBe(TEXTO_RESPOSTA_DA_ARTE);
    expect(r.nota).toBe(TEXTO_SEM_REGISTRO);
  });

  it("nunca mistura: quando o texto é de quem aprovou, a data é a da aprovação", () => {
    for (const arte of [
      null,
      "2026-11-30T10:00:00Z",
      "2026-12-04T17:10:17Z",
      "2026-12-20T10:00:00Z",
    ]) {
      const r = resumoDaAprovacaoNaLista(
        { ...linha217, ultima_decisao_em: arte },
        aprovacaoV2,
        true,
      );
      if (r.textoDaResposta === "registrada por Maiara Brito")
        expect(r.dataDaResposta, String(arte)).toBe(aprovacaoV2.aprovada_em);
      else expect(r.dataDaResposta, String(arte)).toBe(arte);
    }
  });
});

describe("os outros casos", () => {
  it("aprovado sem mudança: um valor só, sem aviso de divergência", () => {
    const r = resumoDaAprovacaoNaLista({ ...linha217, valor_total: 404.38 }, aprovacaoV2, true);
    expect(r).toMatchObject({ valor: 404.38, divergente: false, valorDeHoje: null });
  });

  it("registro indisponível (migração não aplicada ou erro): o valor sai como valor de hoje, nunca como o aprovado", () => {
    const r = resumoDaAprovacaoNaLista(linha217, undefined, false);
    expect(r.valor).toBe(374.28);
    expect(r.rotuloDoValor).toBe("valor de hoje");
    expect(r.nota).toBe(TEXTO_SEM_REGISTRO);
    expect(r.divergente).toBe(false);
  });

  it("quem não vê o financeiro não recebe valor nenhum, nem o aprovado", () => {
    const r = resumoDaAprovacaoNaLista({ ...linha217, valor_total: null }, aprovacaoV2, true);
    expect(r.valor).toBeNull();
    expect(r.rotuloDoValor).toBeNull();
    expect(r.valorDeHoje).toBeNull();
    expect(
      resumoDaAprovacaoNaLista(
        { ...linha217, status: "enviado", valor_total: null },
        aprovacaoV2,
        true,
      ).nota,
    ).not.toContain("R$");
  });

  it("enviado que nunca foi aprovado: como era", () => {
    const r = resumoDaAprovacaoNaLista(
      { ...linha217, status: "enviado", aprovado_em: null },
      undefined,
      true,
    );
    expect(r).toMatchObject({
      valor: 374.28,
      rotuloDoValor: null,
      nota: null,
      dataDaResposta: "2026-11-12T12:50:30Z",
    });
  });
});

describe("a tela", () => {
  const tela = readFileSync("src/routes/_authenticated/aprovacoes.tsx", "utf8");
  it("lê o registro de aprovações e não mostra mais o valor de hoje cru na coluna Valor", () => {
    expect(tela).toContain('.from("orcamento_aprovacoes")');
    expect(tela).toContain(
      "resumoDaAprovacaoNaLista(l, ultimaAprovacao.get(l.id), registroDisponivel)",
    );
    expect(tela).not.toContain("brl(l.valor_total ?? 0)}</TableCell>");
    expect(tela).toContain('label="Mudou depois de aprovado"');
  });
});

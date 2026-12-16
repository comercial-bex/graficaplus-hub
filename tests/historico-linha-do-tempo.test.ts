import { describe, expect, it } from "vitest";
import {
  AUTOR_NAO_REGISTRADO,
  TEXTO_MARCA_SEM_APROVACAO,
  lerHistorico,
  linhaDoTempoDaVersao,
  rotuloDaVersao,
} from "../src/domain/orcamentos/historico-de-versoes";

/**
 * A linha do tempo de cada versão (16/12/2026), com o orçamento 217 como foi ensaiado
 * (docs/ensaio-aprovacoes-por-versao-e-nova-aprovacao.md): V1 enviada em 12/11 com a marca de aprovação emprestada,
 * V2 aprovada pela equipe em 04/12 por R$ 404,38, V3 da nova aprovação, aprovada pelo cliente no link.
 */
const quando = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
const brl = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;

const bruto = [
  {
    id: "v3",
    numero: 3,
    status: "aprovada",
    status_gravado: "aprovada",
    enviada_em: "2026-12-16T14:00:00Z",
    aprovada_em: "2026-12-17T09:00:00Z",
    criada_por: "Maiara Brito",
    autor: "Cliente Fulano",
    valor_total: 374.28,
    qtd_itens: 6,
    retroativa: false,
    e_a_aprovada: true,
    marca_de_aprovacao_sem_aprovacao: false,
    aprovacao: {
      id: "a3",
      em: "2026-12-17T09:00:00Z",
      canal: "link_do_cliente",
      por: null,
      cliente_nome: "Cliente Fulano",
      valor: 374.28,
      observacao: null,
      carga_retroativa: false,
    },
    pedido_de_nova_aprovacao: {
      em: "2026-12-16T13:30:00Z",
      por: "Maiara Brito",
      observacao: "Trocou o adesivo.",
      versao_de_origem: 2,
      valor_aprovado_antes: 404.38,
    },
    o_que_mudou: {
      mudou: true,
      itens_novos: 1,
      itens_tirados: 1,
      itens_mudados: 0,
      campos: [],
      termos: ["condicao_pagamento.forma"],
    },
    valor_anterior: 404.38,
  },
  {
    id: "v2",
    numero: 2,
    status: "aprovada",
    status_gravado: "aprovada",
    enviada_em: null,
    aprovada_em: "2026-12-04T17:10:17Z",
    criada_por: "Maiara Brito",
    autor: "Maiara Brito",
    valor_total: 404.38,
    qtd_itens: 6,
    retroativa: false,
    e_a_aprovada: false,
    marca_de_aprovacao_sem_aprovacao: false,
    aprovacao: {
      id: "a2",
      em: "2026-12-04T17:10:17Z",
      canal: "equipe",
      por: "Maiara Brito",
      cliente_nome: null,
      valor: 404.38,
      observacao: "Aprovado pela equipe: o cliente confirmou por WhatsApp ou no balcão.",
      carga_retroativa: true,
    },
    pedido_de_nova_aprovacao: null,
    o_que_mudou: { mudou: false, termos: ["validade_dias"] },
    valor_anterior: 404.38,
  },
  {
    id: "v1",
    numero: 1,
    status: "enviada",
    status_gravado: "aprovada",
    enviada_em: "2026-11-12T12:50:32Z",
    aprovada_em: null,
    criada_por: "Maiara Brito",
    autor: "Maiara Brito",
    valor_total: 404.38,
    qtd_itens: 6,
    retroativa: false,
    e_a_aprovada: false,
    marca_de_aprovacao_sem_aprovacao: true,
    aprovacao: null,
    pedido_de_nova_aprovacao: null,
    o_que_mudou: null,
    valor_anterior: null,
  },
];

describe("o histórico do 217 depois da correção", () => {
  const [v3, v2, v1] = lerHistorico(bruto)!;

  it("a versão 1 deixa de exibir a aprovação que não é dela", () => {
    expect(rotuloDaVersao(v1, { maisRecente: false })).toBe("Enviada ao cliente");
    expect(linhaDoTempoDaVersao(v1, quando, brl)).toEqual([
      "Enviada ao cliente em 12/11 por Maiara Brito.",
      TEXTO_MARCA_SEM_APROVACAO,
    ]);
    expect(linhaDoTempoDaVersao(v1, quando, brl).join(" ")).not.toMatch(
      /Aprovada|Aprovação registrada|Valor aprovado/,
    );
  });

  it("a versão 2 mostra a SUA aprovação: valor, quem e quando, mesmo depois da nova aprovação", () => {
    expect(rotuloDaVersao(v2)).toBe("Aprovada");
    expect(linhaDoTempoDaVersao(v2, quando, brl)).toEqual([
      "Aprovação registrada por Maiara Brito em 04/12.",
      "Valor aprovado: R$ 404,38.",
      "Observação: Aprovado pela equipe: o cliente confirmou por WhatsApp ou no balcão.",
    ]);
  });

  it("a versão 3 conta quem pediu a nova aprovação, o envio e a resposta do cliente", () => {
    expect(rotuloDaVersao(v3, { maisRecente: true })).toBe("Versão aprovada");
    expect(linhaDoTempoDaVersao(v3, quando, brl)).toEqual([
      "Nova aprovação pedida por Maiara Brito em 16/12, a partir da versão 2.",
      "Motivo: Trocou o adesivo.",
      "Enviada ao cliente em 16/12.",
      "Aprovada pelo cliente no link em 17/12, por Cliente Fulano.",
      "Valor aprovado: R$ 374,28.",
    ]);
  });

  it("versão nova antes da resposta: aguardando resposta, sem dizer que foi enviada", () => {
    const aguardando = {
      ...v3,
      aprovacao: null,
      enviada_em: null,
      e_a_aprovada: false,
      status: "enviada",
    };
    expect(rotuloDaVersao(aguardando, { maisRecente: true })).toBe(
      "Aguardando resposta do cliente",
    );
    expect(rotuloDaVersao(aguardando, { maisRecente: false })).toBe(
      "Nova aprovação pedida, sem resposta nesta versão",
    );
    expect(linhaDoTempoDaVersao(aguardando, quando, brl)).toEqual([
      "Nova aprovação pedida por Maiara Brito em 16/12, a partir da versão 2.",
      "Motivo: Trocou o adesivo.",
    ]);
  });
});

describe("os outros jeitos de uma aprovação ter sido gravada", () => {
  const base = lerHistorico([bruto[1]])![0];

  it("sem registro de quem, e sem data (carga retroativa de versão antiga)", () => {
    expect(
      linhaDoTempoDaVersao(
        {
          ...base,
          aprovacao: { ...base.aprovacao!, canal: "nao_registrado", por: null, observacao: null },
        },
        quando,
        brl,
      )[0],
    ).toBe("Aprovada em 04/12, sem registro de quem aprovou.");
    expect(
      linhaDoTempoDaVersao(
        {
          ...base,
          aprovacao: {
            ...base.aprovacao!,
            canal: "nao_registrado",
            em: null,
            por: null,
            observacao: null,
          },
        },
        quando,
        brl,
      )[0],
    ).toBe("Aprovada, sem a data nem quem aprovou registrados.");
  });

  it("banco antigo, sem o registro: continua lendo aprovada_em e o autor", () => {
    const antigo = lerHistorico([
      {
        id: "x",
        numero: 2,
        status: "aprovada",
        enviada_em: null,
        aprovada_em: "2026-12-04T17:10:17Z",
        autor: null,
        valor_total: 10,
        qtd_itens: 1,
        e_a_aprovada: true,
      },
    ])![0];
    expect(antigo.aprovacao).toBeNull();
    expect(antigo.criada_por).toBeNull();
    expect(linhaDoTempoDaVersao(antigo, quando, brl)).toEqual([
      "Aprovada em 04/12.",
      AUTOR_NAO_REGISTRADO,
    ]);
  });

  it("lerHistorico lê aprovação e pedido e ignora formato torto", () => {
    const [v] = lerHistorico([{ ...bruto[0], aprovacao: "x", pedido_de_nova_aprovacao: [] }])!;
    expect(v.aprovacao).toBeNull();
    expect(v.pedido_de_nova_aprovacao).toBeNull();
    const [w] = lerHistorico([bruto[0]])!;
    expect(w.aprovacao).toMatchObject({
      canal: "link_do_cliente",
      cliente_nome: "Cliente Fulano",
      valor: 374.28,
    });
    expect(w.pedido_de_nova_aprovacao).toMatchObject({
      por: "Maiara Brito",
      versao_de_origem: 2,
      valor_aprovado_antes: 404.38,
    });
  });
});

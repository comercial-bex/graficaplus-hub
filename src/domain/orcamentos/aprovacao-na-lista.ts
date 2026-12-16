/**
 * A linha da tela "Aprovações do cliente" (/aprovacoes) sem misturar dois fatos (16/12/2026).
 *
 * Antes, a linha do orçamento 217 dizia APROVADO, R$ 374,28 e "última resposta 04/12": o valor de HOJE colado na
 * aprovação de 04/12, que foi de R$ 404,38. Agora o valor de um orçamento aprovado é o da versão que o cliente
 * aprovou (lido do registro `orcamento_aprovacoes`) e, quando o valor de hoje é outro, a linha diz os dois.
 * Sem o registro (migração não aplicada ou leitura com erro), o valor sai marcado como "valor de hoje": nunca
 * como se fosse o aprovado.
 */

export type AprovacaoRegistrada = {
  orcamento_id: string;
  numero_versao: number;
  valor_aprovado: number | string | null;
  aprovada_em: string | null;
  canal: string;
  cliente_nome: string | null;
  registrada_por_nome: string | null;
};

export type LinhaDaLista = {
  status: string;
  /** Nulo para quem não vê o financeiro: a linha não fala de valor. */
  valor_total: number | string | null;
  enviado_em: string | null;
  aprovado_em: string | null;
  aprovado_por_nome: string | null;
  ultima_decisao_em: string | null;
};

export type ResumoDaAprovacaoNaLista = {
  /** O valor da coluna Valor. */
  valor: number | null;
  /** O que esse valor é: "aprovado na versão 2" ou "valor de hoje". Nulo quando não precisa dizer. */
  rotuloDoValor: string | null;
  /** O valor de hoje, quando é diferente do aprovado. */
  valorDeHoje: number | null;
  divergente: boolean;
  /** A data da coluna Última resposta. */
  dataDaResposta: string | null;
  /** Quem respondeu, ou o que a data é. */
  textoDaResposta: string | null;
  /** Aviso extra da linha (aprovação antiga de orçamento que voltou a esperar resposta). */
  nota: string | null;
};

export const TEXTO_SEM_REGISTRO =
  "Não consegui ler o valor aprovado; o valor mostrado é o de hoje.";

const num = (v: number | string | null | undefined): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dia = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    timeZone: "America/Sao_Paulo",
  });

/** A aprovação mais nova de cada orçamento (a versão de número maior: as versões só crescem). */
export function ultimaAprovacaoPorOrcamento(
  linhas: AprovacaoRegistrada[],
): Map<string, AprovacaoRegistrada> {
  const m = new Map<string, AprovacaoRegistrada>();
  for (const a of linhas) {
    const atual = m.get(a.orcamento_id);
    if (!atual || Number(a.numero_versao) > Number(atual.numero_versao)) m.set(a.orcamento_id, a);
  }
  return m;
}

function quemAprovou(a: AprovacaoRegistrada): string | null {
  if (a.canal === "link_do_cliente")
    return a.cliente_nome ? `pelo link, por ${a.cliente_nome}` : "pelo link do cliente";
  if (a.canal === "equipe")
    return a.registrada_por_nome
      ? `registrada por ${a.registrada_por_nome}`
      : "registrada pela equipe";
  return null;
}

export function resumoDaAprovacaoNaLista(
  l: LinhaDaLista,
  a: AprovacaoRegistrada | undefined,
  registroDisponivel: boolean,
): ResumoDaAprovacaoNaLista {
  const hoje = num(l.valor_total);
  const veValor = hoje !== null;
  const aprovadoOuConvertido = l.status === "aprovado" || l.status === "convertido";
  const comum: ResumoDaAprovacaoNaLista = {
    valor: hoje,
    rotuloDoValor: null,
    valorDeHoje: null,
    divergente: false,
    dataDaResposta: l.ultima_decisao_em ?? l.aprovado_em ?? l.enviado_em,
    textoDaResposta: l.aprovado_por_nome ? `por ${l.aprovado_por_nome}` : null,
    nota: null,
  };

  if (aprovadoOuConvertido) {
    if (!registroDisponivel) {
      return {
        ...comum,
        rotuloDoValor: veValor ? "valor de hoje" : null,
        dataDaResposta: l.aprovado_em,
        textoDaResposta: l.aprovado_por_nome
          ? `aprovado por ${l.aprovado_por_nome}`
          : l.aprovado_em
            ? "aprovado"
            : null,
        nota: veValor ? TEXTO_SEM_REGISTRO : null,
      };
    }
    if (!a) {
      return {
        ...comum,
        rotuloDoValor: veValor ? "valor de hoje" : null,
        dataDaResposta: l.aprovado_em,
        textoDaResposta: "aprovação sem versão no registro",
      };
    }
    const aprovado = num(a.valor_aprovado);
    const divergente =
      veValor && aprovado !== null && Math.abs(aprovado - (hoje as number)) >= 0.005;
    return {
      valor: veValor ? aprovado : null,
      rotuloDoValor: veValor ? `aprovado na versão ${a.numero_versao}` : null,
      valorDeHoje: divergente ? hoje : null,
      divergente,
      dataDaResposta: a.aprovada_em,
      textoDaResposta: quemAprovou(a),
      nota: null,
    };
  }

  // Voltou a esperar resposta depois de uma aprovação (pedido de nova aprovação): a aprovação antiga vira nota.
  if (l.status === "enviado" && a) {
    const aprovado = num(a.valor_aprovado);
    const valor = veValor && aprovado !== null ? ` por ${brl(aprovado)}` : "";
    const quando = a.aprovada_em ? ` em ${dia(a.aprovada_em)}` : "";
    return {
      ...comum,
      rotuloDoValor: veValor ? "valor de hoje" : null,
      dataDaResposta: l.ultima_decisao_em ?? l.enviado_em,
      textoDaResposta: null,
      nota: `Já aprovou a versão ${a.numero_versao}${valor}${quando}. Espera resposta da versão nova.`,
    };
  }

  return comum;
}

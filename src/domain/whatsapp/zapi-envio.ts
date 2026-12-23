import { ehCelularBrasileiro } from "@/domain/contato/ddds-do-brasil";
import { chaveWhatsApp, numeroEstrangeiro, numeroRecebidoDeFora } from "@/domain/documentos";

/**
 * O envio pelo Z-API.
 *
 * A entrada (receber mensagem) já existia e funciona. A saída não: a tabela
 * `whatsapp_fila_envio` existe desde junho, a tela de monitor enfileira nela —
 * e nada nunca consumiu essa fila. Mensagem enfileirada ficava lá para sempre.
 * É o elo morto clássico: a peça modelada que ninguém preenche, só que aqui é
 * a peça preenchida que ninguém lê.
 *
 * Este módulo é puro de propósito: monta o endereço e o corpo, e não fala com
 * a rede. O token não passa por aqui em lugar nenhum além do endereço montado
 * no servidor — nunca chega ao navegador.
 */

/** O que o Z-API aceita e o sistema usa. */
export type TipoEnvio = "texto" | "pdf" | "imagem" | "botoes";

export type PedidoDeEnvio = {
  tipo: TipoEnvio;
  /** Telefone do destinatário, em qualquer formatação. */
  para: string;
  /**
   * O `chat_lid` da conversa ("253386293268636@lid"), só para a triagem. Vale apenas para TEXTO e só quando `para`
   * não é celular: o Z-API aceita o lid no campo `phone` (developer.z-api.io/en/tips/lid). Celular tem a vez.
   */
  paraLid?: string;
  /** Corpo da mensagem (texto) ou legenda (pdf). */
  texto?: string;
  /** URL pública do PDF, ou data URI. Só para tipo "pdf". */
  documento?: string;
  /** Nome do arquivo que o cliente vê. Só para tipo "pdf". */
  nomeArquivo?: string;
  /** Botões de resposta rápida (até 3). Só para tipo "botoes"; o texto é o corpo da mensagem. */
  botoes?: Botao[];
  /**
   * Quem citar com "@" (cobrança de orçamento no grupo, 12/11/2026). Só vale para texto em
   * destino de GRUPO: vira o campo `mentioned` do send-text do Z-API (documentação pública,
   * "mention-participant": só dígitos, com o 55). Destino de pessoa ignora a lista.
   */
  mencionar?: string[];
  /**
   * Atraso de digitação, em segundos (triagem de boas-vindas, 13/11/2026). Só vale para texto. Vira
   * `delayTyping` e `delayMessage` do send-text do Z-API, que aceitam de 1 a 15; fora disso (ou
   * ausente) o corpo continua exatamente { phone, message }, como o dos avisos de pedido.
   */
  atrasoS?: number;
};

/** O atraso que o Z-API aceita: inteiro de 1 a 15. Qualquer outro valor é ignorado. */
export function atrasoValidoDoZapi(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const n = Math.round(v);
  return n >= 1 && n <= 15 ? n : null;
}

/**
 * O telefone como o Z-API quer: com o código do país.
 *
 * `chaveWhatsApp` TIRA o 55 — ela existe para reconhecer a mesma pessoa entre
 * cliente, lead e conversa, e para isso o 55 atrapalha. O Z-API quer o
 * contrário: 5596991112233. Trocar os dois faz toda mensagem falhar com
 * "número inválido", e é o tipo de erro que só aparece em produção.
 */
export function telefoneParaZapi(valor: string | null | undefined): string | null {
  // O "+" é a pessoa dizendo "este é de fora": vale ANTES do formato brasileiro. Antes de 26/11/2026 o formato brasileiro
  // era conferido primeiro, e "+33 9 12 34 56 78" (linha 09 da França) saía para 5533912345678, um número brasileiro de
  // verdade (DDD 33), e "+597 712 3456" (Suriname) para 5559977123456.
  const explicito = numeroEstrangeiro(valor);
  if (explicito) return explicito;
  const chave = chaveWhatsApp(valor);
  if (ehCelularBrasileiro(chave)) return `55${chave}`;
  // Conversa que chegou pelo webhook: só dígitos, com o código do país e sem o "+".
  return numeroRecebidoDeFora(valor);
}

function celularBrDoZapi(valor: string | null | undefined): boolean {
  return numeroEstrangeiro(valor) === null && ehCelularBrasileiro(chaveWhatsApp(valor));
}

/** O lid no formato gravado ("253386293268636@lid"), ou nulo. É o único jeito de o Z-API receber um lid no `phone`. */
export function lidParaZapi(valor: string | null | undefined): string | null {
  const t = (valor ?? "").trim();
  return /^\d{6,20}@lid$/.test(t) ? t : null;
}

/**
 * Os números do `mentioned`: só dígitos, 12 ou 13 (55 + DDD + número), sem repetir, na ordem
 * recebida. Qualquer outra coisa cai.
 */
export function numerosParaMencionar(lista: readonly unknown[] | null | undefined): string[] {
  const vistos = new Set<string>();
  for (const n of lista ?? []) {
    if (typeof n !== "string") continue;
    const s = n.trim();
    if (/^\d{12,13}$/.test(s)) vistos.add(s);
  }
  return [...vistos];
}

/**
 * Grupo do WhatsApp, como o Z-API endereça: "120363…-group". É o destino do aviso no grupo de
 * trabalho da equipe. Não é telefone: `telefoneParaZapi` recusa (18 dígitos e o sufixo).
 */
export function ehGrupoZapi(valor: string | null | undefined): boolean {
  return /^\d{10,}-group$/.test((valor ?? "").trim());
}

export type EnderecoZapi = {
  url: string;
  corpo: Record<string, unknown>;
};

/**
 * Monta o endereço e o corpo da chamada.
 *
 * Devolve `null` quando o pedido não dá para enviar — destino inválido, texto
 * vazio, PDF sem documento. Recusar aqui é melhor que descobrir pelo 400 do
 * Z-API, que gasta uma tentativa e volta com mensagem em inglês.
 */
export function montarEnvio(
  pedido: PedidoDeEnvio,
  credenciais: { instanceId: string; token: string },
): EnderecoZapi | { erro: string } {
  // Com `paraLid` (só a triagem) e o telefone da conversa fora do padrão de celular brasileiro, vai para o lid, igual à
  // conferência (`destinoDaTriagem`): número de fora ou fixo guardado junto de um lid NÃO recebe a mensagem da triagem.
  const lid = pedido.tipo === "texto" && !ehGrupoZapi(pedido.para) && !celularBrDoZapi(pedido.para) ? lidParaZapi(pedido.paraLid) : null;
  const phone = lid ?? (ehGrupoZapi(pedido.para) ? pedido.para.trim() : telefoneParaZapi(pedido.para));
  if (!phone) {
    return { erro: `"${pedido.para ?? ""}" não é um celular que recebe WhatsApp` };
  }
  if (!credenciais.instanceId || !credenciais.token) {
    return { erro: "instância ou token do Z-API não configurados no servidor" };
  }

  const base = `https://api.z-api.io/instances/${credenciais.instanceId}/token/${credenciais.token}`;

  if (pedido.tipo === "texto") {
    const message = (pedido.texto ?? "").trim();
    if (!message) return { erro: "mensagem sem texto" };
    // Menção só em grupo: para pessoa o corpo continua { phone, message }.
    const mentioned = ehGrupoZapi(pedido.para) ? numerosParaMencionar(pedido.mencionar) : [];
    if (mentioned.length > 0) return { url: `${base}/send-text`, corpo: { phone, message, mentioned } };
    const atraso = ehGrupoZapi(pedido.para) ? null : atrasoValidoDoZapi(pedido.atrasoS);
    if (atraso !== null) {
      return { url: `${base}/send-text`, corpo: { phone, message, delayTyping: atraso, delayMessage: atraso } };
    }
    return { url: `${base}/send-text`, corpo: { phone, message } };
  }

  if (pedido.tipo === "botoes") {
    return montarBotoes({ para: pedido.para, texto: pedido.texto ?? "", botoes: pedido.botoes ?? [] }, credenciais);
  }

  if (pedido.tipo === "imagem") {
    const image = (pedido.documento ?? "").trim();
    if (!image) return { erro: "envio de imagem sem o arquivo" };
    return {
      url: `${base}/send-image`,
      corpo: { phone, image, caption: (pedido.texto ?? "").trim() || undefined },
    };
  }

  const document = (pedido.documento ?? "").trim();
  if (!document) return { erro: "envio de PDF sem o arquivo" };
  return {
    url: `${base}/send-document/pdf`,
    corpo: {
      phone,
      document,
      fileName: (pedido.nomeArquivo ?? "documento.pdf").trim() || "documento.pdf",
      caption: (pedido.texto ?? "").trim() || undefined,
    },
  };
}

/**
 * O Z-API respondeu o quê?
 *
 * Sucesso vem com `messageId`. Erro vem com `error` ou `message`, e o HTTP nem
 * sempre é 4xx — por isso a checagem olha o corpo, não só o status.
 */
export function lerRespostaZapi(
  status: number,
  corpo: unknown,
): { ok: true; idExterno: string | null } | { ok: false; erro: string } {
  const c = (corpo ?? {}) as Record<string, unknown>;
  const idExterno =
    typeof c.messageId === "string" ? c.messageId : typeof c.id === "string" ? c.id : null;

  if (status >= 200 && status < 300 && idExterno) return { ok: true, idExterno };

  const erro =
    (typeof c.error === "string" && c.error) ||
    (typeof c.message === "string" && c.message) ||
    (status >= 200 && status < 300 ? "o Z-API respondeu sem messageId" : `HTTP ${status}`);
  return { ok: false, erro };
}

/**
 * Vale a pena tentar de novo?
 *
 * Número inválido e token errado não melhoram com repetição — insistir só
 * gasta a fila e esconde o motivo. Falha de rede e limite de taxa, sim.
 */
export function valeTentarDeNovo(erro: string): boolean {
  const e = erro.toLowerCase();
  if (/inválid|invalid|não é um celular|not exists|does not exist|unauthor|token/.test(e)) {
    return false;
  }
  return true;
}

/**
 * O texto do aviso, com as variáveis trocadas.
 *
 * Os seis modelos de `notificacao_templates` usam `{{cliente}}`,
 * `{{os_numero}}`, `{{os_titulo}}`, `{{prazo}}` e `{{orcamento_numero}}`. Eles
 * já existiam, bem escritos, desde agosto — o que nunca existiu foi quem
 * trocasse as chaves e mandasse.
 *
 * DATA. `{{prazo}}` vem do gatilho como a coluna `date` sai do banco:
 * "2026-10-15". O cliente lê "15/10/2026". A troca é por fatia da string,
 * nunca por `new Date`: o servidor roda em UTC e a data viraria o dia anterior
 * em Macapá.
 *
 * VARIÁVEL VAZIA. Até 06/10/2026 ela virava string vazia e sobrava
 * "Previsão de entrega." — frase que promete e não diz. Agora a FRASE INTEIRA
 * cai quando a variável vazia era o valor de um rótulo ("…: {{prazo}}",
 * "…nº {{orcamento_numero}}"): sem o valor, o rótulo não diz nada. Variável
 * vazia no meio de uma frase ("Boa notícia, {{cliente}}: o pedido…") só é
 * retirada e a frase é limpa — a frase ainda faz sentido sem o nome.
 */
const VARIAVEL = /\{\{\s*([a-z_0-9]+)\s*\}\}/gi;
const DATA_SO_DIA = /^\d{4}-\d{2}-\d{2}$/;
/** Rótulo seguido de variável: "Previsão: {{prazo}}", "orçamento nº {{numero}}". */
const ROTULO_COM_VARIAVEL = /(?::|\bn\.?[º°]|\bnúmero)\s*\{\{\s*([a-z_0-9]+)\s*\}\}/gi;

/** "2026-10-15" → "15/10/2026"; qualquer outro valor passa como texto. */
export function valorLegivel(valor: unknown): string {
  if (valor === null || valor === undefined) return "";
  const s = String(valor);
  if (DATA_SO_DIA.test(s)) return `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
  return s;
}

export function renderizarTemplate(
  corpo: string,
  variaveis: Record<string, unknown> | null | undefined,
): string {
  const v = variaveis ?? {};
  const vazia = (chave: string) => {
    const valor = v[chave];
    return valor === null || valor === undefined || String(valor).trim() === "";
  };

  // Frase por frase: cada trecho termina em . ! ? (ou no fim do texto). O
  // corte é feito no MODELO, antes da troca — um valor com ponto ("R$ 57.6")
  // nunca vira fim de frase.
  const frases = corpo.match(/[^.!?]+[.!?]*\s*/g) ?? [corpo];
  const mantidas = frases.filter((frase) => {
    for (const m of frase.matchAll(ROTULO_COM_VARIAVEL)) if (vazia(m[1])) return false;
    return true;
  });

  const trocado = mantidas
    .join("")
    .replace(VARIAVEL, (_, chave: string) => (vazia(chave) ? "" : valorLegivel(v[chave])));

  return trocado
    // "Previsão de entrega: ." quando o prazo não veio
    .replace(/:\s*\./g, ".")
    // parênteses que ficaram vazios: "pedido 12 ()"
    .replace(/\s*\(\s*\)/g, "")
    // pontuação dobrada depois de um nome que sumiu: "Boa notícia, : o pedido"
    .replace(/([,;:])\s*(?=[,;:.!?])/g, "")
    // vírgula ou ponto e vírgula que ficou abrindo a frase: ", seu pedido"
    .replace(/(^|[.!?]\s+)[,;]\s*/g, "$1")
    // espaço dobrado e espaço antes de pontuação
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([.,!?;:])/g, "$1")
    .trim();
}

/**
 * Botões de resposta.
 *
 * O Bex Lite usa `send-button-list` para a aprovação de arte: o cliente toca
 * em "Aprovar" em vez de abrir um link, digitar e voltar. Numa gráfica isso é
 * a diferença entre aprovar no mesmo dia e esperar três.
 */
export type Botao = { id: string; rotulo: string };

export function montarBotoes(
  pedido: { para: string; texto: string; botoes: Botao[] },
  credenciais: { instanceId: string; token: string },
): EnderecoZapi | { erro: string } {
  const phone = telefoneParaZapi(pedido.para);
  if (!phone) return { erro: `"${pedido.para}" não é um celular que recebe WhatsApp` };
  if (!credenciais.instanceId || !credenciais.token) {
    return { erro: "instância ou token do Z-API não configurados no servidor" };
  }
  const message = (pedido.texto ?? "").trim();
  if (!message) return { erro: "mensagem sem texto" };
  // O Z-API aceita no máximo três botões; mandar mais faz a chamada inteira
  // falhar, então o corte é aqui e não lá.
  const botoes = (pedido.botoes ?? []).slice(0, 3);
  if (botoes.length === 0) return { erro: "nenhum botão informado" };

  return {
    url: `https://api.z-api.io/instances/${credenciais.instanceId}/token/${credenciais.token}/send-button-list`,
    corpo: {
      phone,
      message,
      buttonList: { buttons: botoes.map((b) => ({ id: b.id, label: b.rotulo.slice(0, 20) })) },
    },
  };
}

/**
 * Tira o token do Z-API de um texto de erro. O token mora na URL, e a mensagem do fetch às vezes traz a URL
 * inteira ("Too many redirects…"): nove dessas foram parar em `whatsapp_logs`, que a equipe lê (23/12/2026).
 */
export function semTokenDoZapi<T extends string | null>(texto: T): T {
  return (texto === null ? texto : texto.replace(/\/token\/[^/\s"')]+/gi, "/token/***")) as T;
}

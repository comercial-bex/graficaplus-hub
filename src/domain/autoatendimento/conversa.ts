import { acabamentoCobravel } from "@/domain/orcamentos/cobranca-do-acabamento";
import {
  respostaDefinidaParaIa,
  responder,
  type PerguntaDoProduto,
  type RespostaDoItem,
} from "@/domain/orcamentos/perguntas-do-item";
import {
  respostasDaIa,
  type ItemDaIa,
  type LeituraDoPedido,
} from "@/domain/orcamentos/orcamento-com-ia";
import { medidaNaUnidadeCerta } from "@/domain/encaixe/linha-do-lote";
import { aplicarUnidade, lerMedida, lerQuantidade } from "./medida";
import {
  calcularPrevia,
  ehPorArea,
  type CatalogoDoAutoatendimento,
  type Previa,
  type ProdutoDoAutoatendimento,
} from "./previa";

/**
 * O autoatendimento do WhatsApp (23/12/2026), pedido do dono: o cliente escolhe o produto, diz a medida e sai um
 * orçamento prévio.
 *
 * É um roteiro fixo, sem IA: o cliente responde por número ou por escrito e cada passo entende uma coisa só. Por
 * isso não inventa produto, medida nem preço, e funciona sem saldo de IA.
 *
 * Aqui nada é enviado. O roteiro nunca diz valor nas falas (regra C1, 14/11/2026): o orçamento prévio sai à parte, para
 * a equipe aprovar (Harison, 23/12/2026: orçamento só vai ao cliente com aprovação). Nenhum caminho do WhatsApp de
 * verdade chama este arquivo: quem usa é a tela de ensaio.
 */

export type Passo =
  | "produto"
  | "medida"
  | "unidade"
  | "quantidade"
  | "perguntas"
  | "acabamento"
  | "conferir"
  | "pronto"
  | "equipe";

export type EstadoDaConversa = {
  passo: Passo;
  /** Os produtos que a última lista mostrou, na ordem dos números. */
  opcoes: string[];
  produto_id: string | null;
  largura_m: number | null;
  altura_m: number | null;
  /** Os números sem unidade, à espera de "metros ou centímetros?". */
  numeros: [number, number] | null;
  quantidade: number | null;
  respostas: RespostaDoItem[];
  /** Quantas perguntas do produto já foram feitas. */
  feitas: number;
  acabamentos: string[];
  /** Respostas seguidas que o roteiro não entendeu. */
  erros: number;
  /** Por que passou para a equipe. */
  motivo: string | null;
};

export type Passada = { estado: EstadoDaConversa; falas: string[] };

const VAZIO: EstadoDaConversa = {
  passo: "produto",
  opcoes: [],
  produto_id: null,
  largura_m: null,
  altura_m: null,
  numeros: null,
  quantidade: null,
  respostas: [],
  feitas: 0,
  acabamentos: [],
  erros: 0,
  motivo: null,
};

const MAXIMO_DE_ERROS = 2;

const plano = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const numerada = (opcoes: readonly string[]) => opcoes.map((o, i) => `${i + 1}. ${o}`).join("\n");

/**
 * O checklist foi escrito para quem atende ("A instalação é por nossa conta?"). Para o cliente a frase muda; a resposta
 * gravada continua sendo a do cadastro, que é a que cobra o serviço.
 */
const FALA_PARA_O_CLIENTE: Readonly<Record<string, string>> = {
  "A arte está pronta?": "Você já tem a arte pronta?",
  "Não, precisamos criar": "Não, preciso que vocês criem",
  "A instalação é por nossa conta?":
    "Você quer que a nossa equipe instale? A instalação é cobrada à parte.",
  "Sim, instalamos": "Sim, quero a instalação",
  "Não, o cliente instala": "Não, eu mesmo instalo",
  "A aplicação é por nossa conta?":
    "Você quer que a nossa equipe aplique o adesivo? A aplicação é cobrada à parte.",
  "Sim, aplicamos": "Sim, quero a aplicação",
  "Onde o adesivo vai aplicado?": "Onde o adesivo vai ser aplicado?",
  "Texto da placa": "Qual é o texto da placa?",
  "Texto ou arte da peça": "O que vai escrito ou desenhado na peça?",
  "Texto ou logo a aplicar": "Qual texto ou logo vai na peça?",
};
const falaDe = (t: string) => FALA_PARA_O_CLIENTE[t] ?? t;

/** O que o cliente pode escolher sozinho: produto da casa, liberado e com preço vigente. Serviço avulso é com a equipe. */
export function produtosDoMenu(c: CatalogoDoAutoatendimento): ProdutoDoAutoatendimento[] {
  return c.produtos
    .filter((p) => p.tipo === "produto" && (Number(p.preco) > 0 || p.faixas.length > 0))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** As perguntas que o roteiro faz: as do modo "perguntar" que a casa ainda não respondeu. */
export function perguntasDoRoteiro(p: ProdutoDoAutoatendimento): PerguntaDoProduto[] {
  return (p.checklist ?? [])
    .filter((q) => (q.ia_modo ?? "perguntar") === "perguntar" && respostaDefinidaParaIa(q) === null)
    .sort((a, b) => a.ordem - b.ordem);
}

/** Só o acabamento que a casa sabe cobrar pela medida da peça. */
const acabamentosDe = (p: ProdutoDoAutoatendimento) =>
  (p.acabamentos ?? []).filter((a) => acabamentoCobravel(a) !== null);

/** Escolha por número ou pelo texto da opção; "não" casa com a única opção que começa por não. */
function escolher(texto: string, opcoes: readonly string[]): string | null {
  const t = plano(texto);
  if (/^\d+$/.test(t)) return opcoes[Number(t) - 1] ?? null;
  const exata = opcoes.find((o) => plano(o) === t);
  if (exata) return exata;
  if (t.length < 2) return null;
  const candidatas = opcoes.filter(
    (o) =>
      ` ${plano(o)} `.startsWith(` ${t} `) || (t.length >= 4 && ` ${plano(o)} `.includes(` ${t} `)),
  );
  if (candidatas.length === 1) return candidatas[0];
  const primeira = t.split(" ")[0];
  if (primeira === "sim" || primeira === "nao") {
    const porInicio = opcoes.filter((o) => plano(o).split(" ")[0] === primeira);
    if (porInicio.length === 1) return porInicio[0];
  }
  return null;
}

/** Os produtos que combinam com o que foi escrito: nome ou apelido inteiro dentro da frase vence palavra solta. */
export function acharProdutos(
  texto: string,
  produtos: readonly ProdutoDoAutoatendimento[],
): ProdutoDoAutoatendimento[] {
  const semPlural = (t: string) =>
    t
      .split(" ")
      .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w))
      .join(" ");
  const t = ` ${semPlural(plano(texto))} `;
  let melhor = 0;
  const pontos = produtos.map((p) => {
    let n = 0;
    for (const nome of [p.nome, ...(p.apelidos ?? [])]) {
      const chave = semPlural(plano(nome));
      if (chave && t.includes(` ${chave} `)) n = Math.max(n, chave.split(" ").length);
    }
    melhor = Math.max(melhor, n);
    return n;
  });
  if (melhor > 0) return produtos.filter((_, i) => pontos[i] === melhor);
  const palavras = t
    .trim()
    .split(" ")
    .filter((w) => w.length >= 4);
  return produtos.filter((p) => {
    const nomes = ` ${[p.nome, ...(p.apelidos ?? [])].map((x) => semPlural(plano(x))).join(" ")} `;
    return palavras.some((w) => nomes.includes(` ${w} `));
  });
}

const lista = (
  estado: EstadoDaConversa,
  produtos: readonly ProdutoDoAutoatendimento[],
  abertura: string,
): Passada => ({
  estado: { ...estado, passo: "produto", opcoes: produtos.map((p) => p.id) },
  falas: [
    `${abertura}\n\n${numerada(produtos.map((p) => p.nome))}\n\nResponda com o número. Para falar com uma pessoa, escreva equipe.`,
  ],
});

export function comecar(c: CatalogoDoAutoatendimento): Passada {
  const produtos = produtosDoMenu(c);
  if (produtos.length === 0) return paraEquipe(VAZIO, "nenhum produto liberado");
  return lista(VAZIO, produtos, "Olá! Aqui é a Bex Print. O que você quer fazer?");
}

function paraEquipe(estado: EstadoDaConversa, motivo: string): Passada {
  return {
    estado: { ...estado, passo: "equipe", motivo },
    falas: ["Certo, vou passar para a nossa equipe continuar com você."],
  };
}

function perguntarMedida(p: ProdutoDoAutoatendimento): string {
  const prontos = (p.tamanhos ?? []).map((t) => t.nome);
  const sugestao =
    prontos.length > 0
      ? `\n\nOs tamanhos mais pedidos são:\n${numerada(prontos)}\n\nResponda com o número ou escreva a sua medida.`
      : "";
  return `Qual a medida, largura por altura? Por exemplo: 80 x 120 cm.${sugestao}`;
}

/** Vai para o próximo passo que ainda falta. */
function avancar(estado: EstadoDaConversa, p: ProdutoDoAutoatendimento): Passada {
  const e = { ...estado, erros: 0 };
  if (ehPorArea(p.unidade) && !(e.largura_m && e.altura_m))
    return { estado: { ...e, passo: "medida" }, falas: [perguntarMedida(p)] };
  if (!e.quantidade) return { estado: { ...e, passo: "quantidade" }, falas: ["Quantas peças?"] };
  const pergunta = perguntasDoRoteiro(p)[e.feitas];
  if (pergunta) {
    const comLista = pergunta.respostas.length > 0;
    return {
      estado: { ...e, passo: "perguntas" },
      falas: [
        comLista
          ? `${falaDe(pergunta.pergunta)}\n\n${numerada(pergunta.respostas.map(falaDe))}`
          : `${falaDe(pergunta.pergunta)}\n\nSe ainda não souber, escreva pular.`,
      ],
    };
  }
  const acabamentos = acabamentosDe(p);
  if (acabamentos.length > 0 && estado.passo !== "acabamento") {
    return {
      estado: { ...e, passo: "acabamento" },
      falas: [
        `Quer algum acabamento? É cobrado à parte.\n\n${numerada([...acabamentos, "Nenhum"])}`,
      ],
    };
  }
  return {
    estado: { ...e, passo: "conferir" },
    falas: [`${resumo(e, p)}\n\nEstá certo?\n\n1. Sim\n2. Não, quero corrigir`],
  };
}

function resumo(e: EstadoDaConversa, p: ProdutoDoAutoatendimento): string {
  const linhas = [`Anotei assim:`, `Produto: ${p.nome}`];
  if (e.largura_m && e.altura_m)
    linhas.push(`Medida: ${medidaNaUnidadeCerta(e.largura_m, e.altura_m)}`);
  linhas.push(`Quantidade: ${(e.quantidade ?? 0).toLocaleString("pt-BR")}`);
  for (const q of perguntasDoRoteiro(p)) {
    const r = e.respostas.find((x) => x.pergunta_id === q.id);
    if (r) linhas.push(`${falaDe(q.pergunta)} ${[r.resposta].flat().map(falaDe).join(", ")}`);
  }
  if (e.acabamentos.length > 0) linhas.push(`Acabamento: ${e.acabamentos.join(", ")}`);
  return linhas.join("\n");
}

/** Não entendeu: repete a pergunta com a dica e, na terceira vez, chama a equipe. */
function repetir(estado: EstadoDaConversa, dica: string): Passada {
  const erros = estado.erros + 1;
  if (erros > MAXIMO_DE_ERROS)
    return paraEquipe(estado, "o roteiro não entendeu três respostas seguidas");
  return { estado: { ...estado, erros }, falas: [dica] };
}

/** Cabe na máquina nas duas posições possíveis: a peça pode girar. */
const cabeNaMaquina = (l: number, a: number, maior: { largura: number; altura: number }) =>
  (l <= maior.largura && a <= maior.altura) || (a <= maior.largura && l <= maior.altura);

function guardarMedida(
  estado: EstadoDaConversa,
  p: ProdutoDoAutoatendimento,
  largura: number,
  altura: number,
): Passada {
  const e = { ...estado, largura_m: largura, altura_m: altura, numeros: null };
  if (p.maior_peca && !cabeNaMaquina(largura, altura, p.maior_peca))
    return paraEquipe(e, "peça maior que a máquina");
  return avancar(e, p);
}

function lerPasso(estado: EstadoDaConversa, texto: string, c: CatalogoDoAutoatendimento): Passada {
  if (estado.passo === "produto") {
    const menu = produtosDoMenu(c);
    const mostrados = estado.opcoes.flatMap((id) => menu.find((p) => p.id === id) ?? []);
    const t = texto.trim();
    const achados = /^\d{1,3}$/.test(t)
      ? mostrados.slice(Number(t) - 1, Number(t)).filter(() => Number(t) >= 1)
      : acharProdutos(texto, menu);
    if (achados.length === 0)
      return repetir(
        estado,
        "Não achei esse produto. Responda com o número da lista ou escreva equipe para falar com uma pessoa.",
      );
    if (achados.length > 1)
      return lista({ ...estado, erros: 0 }, achados, "Tenho estas opções. Qual delas?");
    const p = achados[0];
    let e: EstadoDaConversa = { ...VAZIO, produto_id: p.id, respostas: respostasDaIa(p, []) };
    // "banner 80x120": quem já disse a medida não responde de novo.
    const medida = ehPorArea(p.unidade) ? lerMedida(texto) : null;
    if (medida?.ok) {
      e = { ...e, largura_m: medida.largura, altura_m: medida.altura };
      return guardarMedida(e, p, medida.largura, medida.altura);
    }
    return avancar(e, p);
  }

  const p = c.produtos.find((x) => x.id === estado.produto_id);
  if (!p) return comecar(c);

  if (estado.passo === "medida" || estado.passo === "unidade") {
    const t = texto.trim();
    const pronto =
      estado.passo === "medida" && /^\d{1,2}$/.test(t)
        ? (p.tamanhos ?? [])[Number(t) - 1]
        : undefined;
    if (pronto) return guardarMedida(estado, p, pronto.largura, pronto.altura);
    const lida =
      estado.passo === "unidade" && estado.numeros
        ? aplicarUnidade(texto, estado.numeros)
        : lerMedida(texto);
    if (lida.ok) return guardarMedida(estado, p, lida.largura, lida.altura);
    if (lida.motivo === "sem_unidade" && lida.numeros) {
      return {
        estado: { ...estado, passo: "unidade", numeros: lida.numeros },
        falas: ["Essa medida é em metros ou em centímetros?\n\n1. Metros\n2. Centímetros"],
      };
    }
    if (estado.passo === "unidade" && lida.motivo === "nao_entendi")
      return repetir(estado, "Responda 1 para metros ou 2 para centímetros.");
    return repetir(
      { ...estado, passo: "medida", numeros: null },
      lida.motivo === "fora_do_limite"
        ? "Essa medida ficou fora do que fazemos. Pode conferir? Escreva largura por altura, por exemplo 80 x 120 cm."
        : "Não entendi a medida. Escreva largura por altura com a unidade, por exemplo 80 x 120 cm ou 3 x 2 m.",
    );
  }
  if (estado.passo === "quantidade") {
    const n = lerQuantidade(texto);
    return n
      ? avancar({ ...estado, quantidade: n }, p)
      : repetir(estado, "Escreva só o número de peças, por exemplo 10.");
  }
  if (estado.passo === "perguntas") {
    const q = perguntasDoRoteiro(p)[estado.feitas];
    if (!q) return avancar(estado, p);
    const seguinte = { ...estado, feitas: estado.feitas + 1 };
    if (q.respostas.length === 0) {
      const pulou = plano(texto) === "pular";
      return avancar(
        pulou
          ? seguinte
          : { ...seguinte, respostas: responder(estado.respostas, q, texto.trim().slice(0, 300)) },
        p,
      );
    }
    const mostradas = q.respostas.map(falaDe);
    const escolhida =
      q.respostas[mostradas.indexOf(escolher(texto, mostradas) ?? "")] ??
      escolher(texto, q.respostas);
    if (!escolhida)
      return repetir(estado, `Não entendi. Responda com o número:\n\n${numerada(mostradas)}`);
    return avancar(
      {
        ...seguinte,
        respostas: responder(
          estado.respostas,
          q,
          q.tipo_resposta === "multipla" ? [escolhida] : escolhida,
        ),
      },
      p,
    );
  }
  if (estado.passo === "acabamento") {
    const opcoes = [...acabamentosDe(p), "Nenhum"];
    const escolhida = /^(nao|sem|nenhum)\b/.test(plano(texto)) ? "Nenhum" : escolher(texto, opcoes);
    if (!escolhida)
      return repetir(estado, `Não entendi. Responda com o número:\n\n${numerada(opcoes)}`);
    return avancar({ ...estado, acabamentos: escolhida === "Nenhum" ? [] : [escolhida] }, p);
  }
  if (estado.passo === "conferir") {
    const t = plano(texto);
    if (/^(1|sim|s|certo|isso|ok|correto|esta certo)\b/.test(t)) {
      return {
        estado: { ...estado, passo: "pronto", erros: 0 },
        falas: [
          "Pronto! Já montei o seu orçamento prévio. A nossa equipe confere e manda para você por aqui.",
        ],
      };
    }
    if (/^(2|nao|n|corrigir)\b/.test(t))
      return lista(VAZIO, produtosDoMenu(c), "Sem problema, vamos de novo. O que você quer fazer?");
    return repetir(estado, "Responda 1 se está certo ou 2 para corrigir.");
  }
  return { estado, falas: [] };
}

/** Uma mensagem do cliente entra, o próximo passo e as falas saem. Depois de "pronto" e "equipe" o roteiro cala. */
export function responderAoCliente(
  estado: EstadoDaConversa,
  texto: string,
  c: CatalogoDoAutoatendimento,
): Passada {
  if (estado.passo === "pronto" || estado.passo === "equipe") return { estado, falas: [] };
  const t = plano(texto);
  if (/\b(equipe|atendente|humano|falar com (alguem|uma pessoa))\b/.test(t))
    return paraEquipe(estado, "o cliente pediu");
  if (/^(menu|voltar|recomecar|comecar de novo|inicio)$/.test(t)) return comecar(c);
  return lerPasso(estado, texto, c);
}

/** O item que o rascunho grava, quando o pedido já tem produto e quantidade. */
export function itemDaConversa(e: EstadoDaConversa, c: CatalogoDoAutoatendimento): ItemDaIa | null {
  const p = c.produtos.find((x) => x.id === e.produto_id);
  if (!p || !e.quantidade) return null;
  return {
    produto_id: p.id,
    nome: p.nome,
    unidade: p.unidade,
    quantidade: e.quantidade,
    largura_m: e.largura_m,
    altura_m: e.altura_m,
    observacao: null,
    acabamentos: e.acabamentos,
    respostas: e.respostas,
  };
}

export type PedidoPronto = {
  leitura: LeituraDoPedido;
  previa: Previa | null;
  mensagem: string | null;
};

const brl = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\u00a0/g, " ");

/**
 * O pedido fechado: o que vira rascunho e a mensagem de orçamento prévio, que só sai depois de alguém da equipe aprovar.
 * Sem preço vigente não há mensagem.
 */
export function pedidoPronto(
  e: EstadoDaConversa,
  c: CatalogoDoAutoatendimento,
): PedidoPronto | null {
  const item = itemDaConversa(e, c);
  if (e.passo !== "pronto" || !item) return null;
  const previa = calcularPrevia(item, c);
  const partes = previa
    ? [
        "Seu orçamento prévio:",
        `${item.quantidade.toLocaleString("pt-BR")} x ${item.nome}${item.largura_m && item.altura_m ? `, ${medidaNaUnidadeCerta(item.largura_m, item.altura_m)}` : ""}`,
        ...previa.linhas.map((l) => `${l.descricao}: ${brl(l.total)}`),
        `Total: ${brl(previa.total)}`,
        ...(previa.a_confirmar.length > 0
          ? [`Ainda a combinar, fora deste total: ${previa.a_confirmar.join(", ")}.`]
          : []),
      ]
    : null;
  return {
    leitura: {
      titulo: `${item.nome} (autoatendimento)`.slice(0, 80),
      itens: [item],
      perguntas_que_faltam: previa?.a_confirmar.map((x) => `Combinar com o cliente: ${x}`) ?? [],
      sem_produto: [],
    },
    previa,
    mensagem: partes ? partes.join("\n") : null,
  };
}

/**
 * Ler a medida e a quantidade que o cliente escreve no WhatsApp ("80x120", "0,80 por 1,20 m", "2m x 70cm").
 *
 * Sem a unidade, só aceita o que não deixa dúvida: dois inteiros a partir de 10 são centímetros; dois números até 5
 * com vírgula em pelo menos um são metros. "5 x 5" pode ser adesivo de 5 cm ou lona de 5 m: a conversa pergunta. Medida chutada vira
 * orçamento errado.
 */

export type MedidaLida =
  | { ok: true; largura: number; altura: number }
  | {
      ok: false;
      motivo: "nao_entendi" | "sem_unidade" | "fora_do_limite";
      numeros?: [number, number];
    };

const METROS_POR_UNIDADE: Record<string, number> = {
  mm: 0.001,
  milimetro: 0.001,
  milimetros: 0.001,
  cm: 0.01,
  centimetro: 0.01,
  centimetros: 0.01,
  m: 1,
  mt: 1,
  mts: 1,
  metro: 1,
  metros: 1,
};
const UNIDADE = "(mm|milimetros?|cm|centimetros?|mts?|metros?|m)?";
const NUMERO = "(\\d+(?:[.,]\\d+)?)";
const PAR = new RegExp(
  `(?<![\\d.,])${NUMERO}\\s*${UNIDADE}\\s*(?:de\\s+(?:largura|altura)\\s*)?(?:x|×|\\*|por|e)\\s*${NUMERO}\\s*${UNIDADE}(?![a-z\\d])`,
  "g",
);

const MENOR_LADO_M = 0.01;
const MAIOR_LADO_M = 50;

const plano = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const numero = (t: string) => Number(t.replace(",", "."));
const aoMilimetro = (n: number) => Math.round(n * 1000) / 1000;

function conferir(largura: number, altura: number): MedidaLida {
  const l = aoMilimetro(largura);
  const a = aoMilimetro(altura);
  const cabe = (n: number) => n >= MENOR_LADO_M && n <= MAIOR_LADO_M;
  return cabe(l) && cabe(a)
    ? { ok: true, largura: l, altura: a }
    : { ok: false, motivo: "fora_do_limite" };
}

export function lerMedida(texto: string): MedidaLida {
  const pares = [...plano(texto).matchAll(PAR)];
  // Duas medidas na mesma frase são duas peças: melhor perguntar do que ficar com a primeira.
  if (pares.length !== 1) return { ok: false, motivo: "nao_entendi" };
  const [, n1, u1, n2, u2] = pares[0];
  const a = numero(n1);
  const b = numero(n2);
  if (u1 || u2) {
    return conferir(a * METROS_POR_UNIDADE[u1 ?? u2], b * METROS_POR_UNIDADE[u2 ?? u1]);
  }
  const decimal = /[.,]/.test(n1) || /[.,]/.test(n2);
  if (!decimal && a >= 10 && b >= 10) return conferir(a / 100, b / 100);
  if (decimal && a <= 5 && b <= 5) return conferir(a, b);
  return { ok: false, motivo: "sem_unidade", numeros: [a, b] };
}

/** A resposta à pergunta "metros ou centímetros?", com os números que a pessoa já deu. */
export function aplicarUnidade(texto: string, numeros: [number, number]): MedidaLida {
  const t = plano(texto).trim();
  const metros = /^(1|m|mts?|metros?|em metros?)$/.test(t);
  const centimetros = /^(2|cm|centimetros?|em centimetros?)$/.test(t);
  if (!metros && !centimetros) return lerMedida(texto);
  const fator = metros ? 1 : 0.01;
  return conferir(numeros[0] * fator, numeros[1] * fator);
}

const POR_EXTENSO: Record<string, number> = {
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  duzia: 12,
  vinte: 20,
  trinta: 30,
  cinquenta: 50,
  cem: 100,
  duzentos: 200,
  duzentas: 200,
  quinhentos: 500,
  quinhentas: 500,
  mil: 1000,
};

/** Quantas peças: um número só. "10 ou 20" não é resposta, é dúvida. */
export function lerQuantidade(texto: string): number | null {
  const t = plano(texto).replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1");
  if (/\d[.,]\d/.test(t)) return null;
  const achados = t.match(/\d+/g) ?? [];
  if (achados.length > 1) return null;
  if (achados.length === 1) {
    // "2 mil" são 2.000.
    const n = Number(achados[0]) * (/\d\s*mil\b/.test(t) ? 1000 : 1);
    return n >= 1 && n <= 100_000 ? n : null;
  }
  const palavras = t.split(/[^a-z]+/).filter((p) => p in POR_EXTENSO);
  return palavras.length === 1 ? POR_EXTENSO[palavras[0]] : null;
}

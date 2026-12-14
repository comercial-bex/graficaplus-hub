import { nomeSeguro } from "@/domain/portal/envio-de-arquivo";

/** Comprovante de Pix: foto de tela ou PDF do banco. Teto menor que o do portal: é um recibo, não uma arte. */
export const TIPOS_DE_COMPROVANTE = ["application/pdf", "image/png", "image/jpeg", "image/webp", "image/heic"] as const;
export const TAMANHO_MAXIMO_COMPROVANTE_MB = 10;
export const TAMANHO_MAXIMO_COMPROVANTE_BYTES = TAMANHO_MAXIMO_COMPROVANTE_MB * 1024 * 1024;

export function problemaNoComprovante(a: { nome: string; tipo: string; tamanho: number }): string | null {
  if (!a.nome.trim()) return "Escolha o arquivo.";
  if (!(TIPOS_DE_COMPROVANTE as readonly string[]).includes(a.tipo)) return "Mande uma foto (JPG, PNG) ou o PDF do comprovante.";
  if (a.tamanho <= 0) return "O arquivo está vazio.";
  if (a.tamanho > TAMANHO_MAXIMO_COMPROVANTE_BYTES) return `Arquivo maior que ${TAMANHO_MAXIMO_COMPROVANTE_MB} MB.`;
  return null;
}

/** Pasta e nome no bucket `comprovantes`: orcamento/<id>/<ms>-<nome seguro>. */
export function caminhoDoComprovante(orcamentoId: string, nome: string, agora: Date = new Date()): string {
  return `orcamento/${orcamentoId}/${agora.getTime()}-${nomeSeguro(nome)}`;
}

export const FORMATO_DO_CAMINHO_DO_COMPROVANTE = /^orcamento\/[0-9a-f-]{36}\/[0-9]{10,16}-[A-Za-z0-9._-]{1,110}$/;

/** O botão muda de nome quando já há comprovante: um pagamento em Pix e cartão tem dois. */
export function rotuloDeAnexarComprovante(quantos: number): string {
  return quantos > 0 ? "Anexar outro comprovante" : "Anexar comprovante";
}

export type ResultadoDoEnvioDeComprovante = { nome: string; erro: string | null };

/** Um aviso só para o envio em lote: quantos entraram e, se houver, quais ficaram de fora e por quê. */
export function resumoDoEnvioDeComprovantes(resultados: readonly ResultadoDoEnvioDeComprovante[]): {
  tipo: "ok" | "parcial" | "falha";
  texto: string;
} {
  const falhas = resultados.filter((r) => r.erro !== null);
  const anexados = resultados.length - falhas.length;
  const partes: string[] = [];
  if (anexados > 0) partes.push(anexados === 1 ? "1 anexado" : `${anexados} anexados`);
  if (falhas.length > 0) {
    const lista = falhas.map((f) => `${f.nome}: ${f.erro}`).join("; ");
    partes.push(`${falhas.length} ${falhas.length === 1 ? "não foi" : "não foram"}: ${lista}`);
  }
  return {
    tipo: falhas.length === 0 ? "ok" : anexados === 0 ? "falha" : "parcial",
    texto: partes.join(". ") || "Nenhum arquivo escolhido.",
  };
}

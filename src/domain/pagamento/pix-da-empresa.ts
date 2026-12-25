import { formatarDocumento } from "@/domain/documentos";
import {
  normalizarChavePix,
  problemaNaChavePix,
  TIPOS_DE_CHAVE_PIX,
  type TipoDeChavePix,
} from "@/domain/pagamento/pix";

export type PixDaEmpresa = { rotulo: string; chave: string; favorecido: string };

/**
 * A chave Pix cadastrada em Dados da empresa, pronta para o cliente ler (25/12/2026).
 * Sem chave, com chave que não serve ou sem o nome de quem recebe, não sai nada: pagar no lugar errado é pior.
 */
export function pixDaEmpresa(cfg: Record<string, unknown> | null | undefined): PixDaEmpresa | null {
  const tipo = TIPOS_DE_CHAVE_PIX.find((t) => t.valor === cfg?.pix_tipo);
  const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  if (!cfg || !tipo) return null;
  const chave = normalizarChavePix(tipo.valor as TipoDeChavePix, texto(cfg.pix_chave));
  const favorecido = texto(cfg.razao_social) || texto(cfg.nome);
  if (!favorecido || problemaNaChavePix(tipo.valor, chave)) return null;
  return {
    rotulo: tipo.rotulo,
    chave: tipo.valor === "cnpj" || tipo.valor === "cpf" ? formatarDocumento(chave) : chave,
    favorecido,
  };
}

/** O texto que o vendedor cola na conversa. */
export function textoDosDadosDaGrafica(pix: PixDaEmpresa): string {
  return `Pix (${pix.rotulo}): ${pix.chave}\nFavorecido: ${pix.favorecido}`;
}

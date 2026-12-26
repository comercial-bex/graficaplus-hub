/**
 * Confere se um `update` ou `delete` gravou mesmo.
 *
 * Quando a permissão do banco (RLS) barra a linha, o Supabase não devolve erro:
 * devolve zero linhas. Sem conferir, a tela diz "Salvo" para quem não pode
 * gravar, e a pessoa só descobre quando recarrega. Por isso toda gravação
 * direta termina em `.select("id")` e passa por aqui.
 */
export const NADA_GRAVADO =
  "Nada foi gravado: seu perfil não pode fazer esta alteração, ou o registro já não existe. Atualize a página e confira.";

type RespostaDeGravacao = { data: unknown; error: unknown };

/** Devolve o erro da gravação, ou `null` quando pelo menos uma linha mudou. */
export function erroDeGravacao(resposta: RespostaDeGravacao): Error | null {
  // O erro original segue inteiro: é pelo `code` dele que a tradução acerta.
  if (resposta.error) return resposta.error as Error;
  const linhas = Array.isArray(resposta.data) ? resposta.data.length : resposta.data ? 1 : 0;
  return linhas > 0 ? null : new Error(NADA_GRAVADO);
}

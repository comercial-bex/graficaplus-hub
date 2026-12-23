export type ResultadoDaInspecao = "aprovado" | "aprovado_com_ressalva" | "retrabalho" | "reprovado";

/**
 * Por que esta decisão ainda não pode ser registrada; `null` quando pode.
 *
 * Em 23/12/2026 havia 36 inspeções, todas aprovadas, e 13 delas sem nenhum item da lista marcado: a conferência não
 * segurava nada. "Aprovado" pede ao menos um item conferido; quem libera por exceção usa "Aprovado com ressalva" e
 * escreve o motivo. O banco confere de novo (`registrar_inspecao`).
 */
export function motivoParaNaoRegistrar(
  resultado: ResultadoDaInspecao,
  itens: readonly string[],
  marcados: Readonly<Record<string, boolean>>,
  observacao: string,
): string | null {
  const semTexto = observacao.trim().length < 3;
  if (resultado === "aprovado") {
    return itens.length > 0 && !itens.some((i) => marcados[i])
      ? "Marque o que você conferiu na peça. Para liberar sem conferir, use Aprovado com ressalva e escreva o motivo."
      : null;
  }
  if (!semTexto) return null;
  return resultado === "aprovado_com_ressalva"
    ? "Escreva na observação qual é a ressalva."
    : "Descreva o que reprovou para a produção saber o que refazer.";
}

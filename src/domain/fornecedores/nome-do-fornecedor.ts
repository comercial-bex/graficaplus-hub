/**
 * O fornecedor digitado é um do cadastro? A mesma regra do banco
 * (`_fornecedor_do_cadastro`): nome ou razão social iguais, sem ligar para
 * maiúscula e espaço sobrando, e só quando UM fornecedor tem esse nome.
 */
type DoCadastro = { id: string; nome: string; razao_social: string | null };

export const nomeComparavel = (t: string | null | undefined) =>
  (t ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export function fornecedorDoCadastro<T extends DoCadastro>(
  texto: string | null | undefined,
  lista: T[],
): T | null {
  const nome = nomeComparavel(texto);
  if (!nome) return null;
  const achados = lista.filter(
    (f) => nomeComparavel(f.nome) === nome || nomeComparavel(f.razao_social) === nome,
  );
  return achados.length === 1 ? achados[0] : null;
}

type ContaEmAberto = {
  fornecedor_id: string | null;
  fornecedor: string | null;
  valor: number;
  vencimento: string;
};

/**
 * Quanto se deve a este fornecedor. Conta antiga, de antes da ligação, só tem
 * o texto: entra pelo nome, sem precisar alterar o registro.
 */
export function emAbertoComOFornecedor<T extends ContaEmAberto>(
  contas: T[],
  fornecedorId: string,
  lista: DoCadastro[],
): { total: number; contas: T[] } {
  const dele = contas
    .filter(
      (c) => (c.fornecedor_id ?? fornecedorDoCadastro(c.fornecedor, lista)?.id) === fornecedorId,
    )
    .sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  return {
    total: dele.reduce((s, c) => s + Math.round(Number(c.valor) * 100), 0) / 100,
    contas: dele,
  };
}

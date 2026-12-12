/**
 * Transferir carteira: só o que a tela mostra. Quem decide o que é carteira, quem pode receber e quem pode
 * transferir é o banco (`carteira_previa`, `transferir_carteira`, `desfazer_transferencia_de_carteira`).
 */

export const TIPOS_DA_CARTEIRA = [
  { chave: "clientes", rotulo: "Clientes" },
  { chave: "orcamentos", rotulo: "Orçamentos abertos" },
  { chave: "leads", rotulo: "Leads em aberto" },
  { chave: "conversas", rotulo: "Conversas abertas" },
  { chave: "tarefas", rotulo: "Tarefas por fazer" },
] as const;

export type TipoDaCarteira = (typeof TIPOS_DA_CARTEIRA)[number]["chave"];
export type Quantos = Record<TipoDaCarteira, number>;

export type PessoaDaCarteira = Quantos & {
  id: string;
  nome: string;
  bloqueado: boolean;
  ultimo_acesso: string | null;
  pode_receber: boolean;
};

export type ItemDaCarteira = { id: string; nome: string | null; situacao?: string | null };
export type PreviaDaCarteira = Record<TipoDaCarteira, ItemDaCarteira[]> & { assinatura: string };

export type RegistroDeCarteira = {
  id: string;
  acao: string;
  created_at: string;
  detalhes: {
    de_nome?: string | null;
    para_nome?: string | null;
    registro?: string;
    quantos?: Partial<Quantos>;
  } | null;
};

/** Dias sem entrar a partir dos quais a pessoa aparece como parada na lista. É só um aviso, não trava nada. */
export const DIAS_PARA_PARADO = 14;

export function totalDaCarteira(q: Partial<Quantos>): number {
  return TIPOS_DA_CARTEIRA.reduce((soma, t) => soma + Number(q[t.chave] ?? 0), 0);
}

export function situacaoDaPessoa(
  p: Pick<PessoaDaCarteira, "bloqueado" | "ultimo_acesso">,
  agora = new Date(),
): string {
  if (p.bloqueado) return "bloqueado";
  if (!p.ultimo_acesso) return "nunca entrou";
  const dias = Math.floor((agora.getTime() - new Date(p.ultimo_acesso).getTime()) / 86_400_000);
  return dias >= DIAS_PARA_PARADO ? `sem entrar há ${dias} dias` : "";
}

/** "6 clientes, 9 orçamentos abertos". Só o que não é zero. */
export function resumoDaCarteira(q: Partial<Quantos>): string {
  const partes = TIPOS_DA_CARTEIRA.filter((t) => Number(q[t.chave] ?? 0) > 0).map(
    (t) => `${q[t.chave]} ${t.rotulo.toLowerCase()}`,
  );
  return partes.length ? partes.join(", ") : "nada";
}

/** Transferências, da mais nova para a mais antiga, com a marca de já desfeita. */
export function historicoDeTransferencias(registros: RegistroDeCarteira[]) {
  const desfeitas = new Set(
    registros
      .filter((r) => r.acao === "carteira_transferencia_desfeita")
      .map((r) => r.detalhes?.registro),
  );
  return registros
    .filter((r) => r.acao === "carteira_transferida")
    .map((r) => ({ ...r, desfeita: desfeitas.has(r.id) }));
}

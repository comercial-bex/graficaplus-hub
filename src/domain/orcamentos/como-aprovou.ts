/** Por onde o cliente aprovou quando quem registra é a equipe (23/12/2026). A frase fica no histórico do orçamento. */
export const CANAIS_DA_APROVACAO = [
  { valor: "whatsapp", rotulo: "WhatsApp", frase: "por WhatsApp" },
  { valor: "balcao", rotulo: "No balcão", frase: "no balcão" },
  { valor: "telefone", rotulo: "Por telefone", frase: "por telefone" },
  { valor: "email", rotulo: "Por e-mail", frase: "por e-mail" },
] as const;

export type CanalDaAprovacao = (typeof CANAIS_DA_APROVACAO)[number]["valor"];
export type ComoAprovou = { canal: CanalDaAprovacao | null; quem: string };

export const SEM_RESPOSTA: ComoAprovou = { canal: null, quem: "" };

export function fraseDaAprovacao({ canal, quem }: ComoAprovou): string {
  const frase = CANAIS_DA_APROVACAO.find((c) => c.valor === canal)?.frase;
  if (!frase) throw new Error("Diga por onde o cliente aprovou.");
  const detalhe = quem.trim();
  return `Aprovado pela equipe: o cliente confirmou ${frase}.${detalhe ? ` ${detalhe}` : ""}`;
}

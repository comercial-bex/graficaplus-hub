/**
 * O que um trabalho do Flexi com orçamento confirmado faz na OS (22/12/2026): conta o tempo da máquina e informa a
 * metragem que saiu. O material continua saindo por uma porta só, "Baixar estoque" da OS; por isso não há como
 * baixar duas vezes. Quem decide é o banco (`_rip_situacao`, `rip_contar_tempo`); aqui só se traduz.
 */

export type SituacaoDoJob = {
  rip_job_id: string;
  os_id: string | null;
  os_numero: number | null;
  os_encerrada: boolean | null;
  estoque_baixado: boolean | null;
  minutos: number | null;
  motivo: string | null;
};

export type TempoContado =
  | { contado: true; minutos: number; os_numero: number }
  | { contado: false; motivo: string; os_numero?: number };

const MOTIVO: Record<string, string> = {
  sem_orcamento_confirmado: "falta confirmar o orçamento",
  anterior: "trabalho anterior a esta função",
  pai_de_aninhamento: "chapa com vários trabalhos: contam os de dentro",
  nao_concluido: "a impressão não foi concluída",
  sem_os: "o orçamento ainda não virou OS",
  os_encerrada: "a OS já foi encerrada",
  ja_apontado: "alguém já apontou o tempo desta máquina na OS",
  ja_contado: "o tempo já estava contado",
  sem_velocidade: "a máquina está sem velocidade no cadastro",
};

export function motivoEmPalavras(motivo: string): string {
  return MOTIVO[motivo] ?? "não foi possível contar agora";
}

/** O aviso depois de confirmar o orçamento. Nulo = não deu para saber (o vínculo vale do mesmo jeito). */
export function avisoDoTempo(r: TempoContado | null): string {
  if (!r) return "O tempo de máquina não foi contado agora.";
  if (r.contado) return `${r.minutos} min de máquina contados na OS nº ${r.os_numero}.`;
  return `Tempo de máquina não contado: ${motivoEmPalavras(r.motivo)}.`;
}

/** Vale mostrar o botão "Contar tempo"? */
export function podeContarTempo(s: SituacaoDoJob | undefined): boolean {
  return !!s && s.os_id !== null && !s.motivo && s.minutos === null && !s.os_encerrada;
}

export type MedidoNaOs = {
  material_id: string;
  medido: number | string;
  previsto_dos_itens: number | string;
  trabalhos: number;
  completo: boolean;
};

/**
 * A quantidade que a janela de baixa sugere para um material medido no Flexi: troca a parte prevista dos itens
 * impressos pelo que saiu de fato. Nunca passa do previsto, porque a baixa só tira o que está reservado para a OS.
 * Com trabalho ainda faltando (`completo` falso), fica o previsto.
 */
export function sugestaoComMedido(previsto: number, m: MedidoNaOs | undefined): number {
  if (!m || !m.completo) return previsto;
  const comMedido = previsto - Number(m.previsto_dos_itens) + Number(m.medido);
  return Number(Math.min(previsto, Math.max(0, comMedido)).toFixed(4));
}

const n2 = (v: number | string) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 2 });

export function textoDoMedido(m: MedidoNaOs, unidade: string): string {
  const base = `O Flexi mediu ${n2(m.medido)} ${unidade} em ${m.trabalhos} trabalho(s); a previsão desses itens era ${n2(m.previsto_dos_itens)}.`;
  if (!m.completo) return `${base} Ainda faltam cópias, por isso a sugestão é o previsto.`;
  return Number(m.medido) > Number(m.previsto_dos_itens)
    ? `${base} A baixa vai até o previsto; a diferença se acerta no inventário.`
    : base;
}

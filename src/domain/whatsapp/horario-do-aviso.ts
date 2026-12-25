import { relogioLocal } from "@/domain/whatsapp/assistente";

/**
 * Das 20h às 8h (Macapá), o aviso automático de pedido espera.
 *
 * Decisão do dono (25/12/2026): "Segurar das 20h às 8h". O aviso criado à noite
 * continua `pendente` na fila e sai na primeira rodada a partir das 8h. Nada é
 * cancelado por esperar.
 *
 * Só entram aqui os avisos que o sistema decide mandar ao CLIENTE sobre o
 * pedido: orçamento aprovado e etapas da OS. Mensagem escrita pela equipe,
 * resposta em conversa, aviso ao grupo ou à gerência e acesso do parceiro saem
 * na hora, como antes.
 */
export const EVENTOS_QUE_ESPERAM = [
  "orcamento_aprovado",
  "os_em_criacao",
  "os_arte_para_aprovar",
  "os_em_producao",
  "os_em_acabamento",
  "os_pronta_retirada",
  "os_pronta_entrega",
  "os_saiu_entrega",
  "os_concluida",
] as const;

const INICIO_DA_ESPERA_MIN = 20 * 60;
const FIM_DA_ESPERA_MIN = 8 * 60;

/** Estamos entre 20h e 8h em Macapá? Às 20h00 já espera; às 8h00 já sai. */
export function horaDeEsperar(agora: Date): boolean {
  const { minuto } = relogioLocal(agora);
  return minuto >= INICIO_DA_ESPERA_MIN || minuto < FIM_DA_ESPERA_MIN;
}

/** Este aviso fica na fila até as 8h? */
export function avisoEspera(evento: string, agora: Date): boolean {
  return (EVENTOS_QUE_ESPERAM as readonly string[]).includes(evento) && horaDeEsperar(agora);
}

/** Quando o aviso ao cliente sai, para completar "o cliente recebe …". */
export function quandoOAvisoSai(agora: Date): string {
  return horaDeEsperar(agora) ? "às 8h da manhã" : "em até 2 minutos";
}

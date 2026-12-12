/**
 * O que a pessoa pode FAZER, ali mesmo, diante de uma trava do `os_bloqueios_para`.
 *
 * Nasceu da OS 238 (10/12/2026): o diálogo "Finalizar o pedido" mostrava "Atendimento
 * não validado pelo gestor" e não oferecia nenhuma saída; o gestor (Raymison) tinha o
 * papel certo, mas o botão "Validar atendimento" só existia na ficha do Kanban.
 *
 * Só espelha o banco: quem valida é o papel `gestor` (`eh_gestor`, o admin não vale) e
 * quem não é gestor só pode pedir (`pedir_aval_do_gestor`). O banco confere de novo.
 */
export type AcaoDaTrava = "validar_atendimento" | "pedir_validacao_ao_gestor" | null;

export function acaoDaTrava(codigo: string, ehGestor: boolean): AcaoDaTrava {
  if (codigo !== "atendimento_nao_validado") return null;
  return ehGestor ? "validar_atendimento" : "pedir_validacao_ao_gestor";
}

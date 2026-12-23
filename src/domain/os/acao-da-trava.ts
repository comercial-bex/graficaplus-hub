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

/** Onde cada trava se resolve na tela da OS (`/os/$id?ir=...`). */
export const PARTES_DA_OS = ["editar", "itens", "arquivos", "financeiro", "tarefas", "producao", "qualidade"] as const;
export type ParteDaOs = (typeof PARTES_DA_OS)[number];

export function parteDaOs(valor: unknown): ParteDaOs | undefined {
  return PARTES_DA_OS.find((p) => p === valor);
}

export type SaidaDaTrava =
  | { tipo: "parte"; parte: ParteDaOs; rotulo: string }
  | { tipo: "tela"; para: "/materiais" | "/ocorrencias" | "/entregas"; rotulo: string }
  /** Quem está olhando não resolve: diz a quem pedir, em vez de mostrar um botão que o banco recusa. */
  | { tipo: "pedir"; texto: string }
  | null;

/**
 * O caminho de cada trava que não se resolve com um botão ali mesmo (23/12/2026). Vale para as travas de avançar
 * (`os_bloqueios_para`) e para as de concluir (`fechar_os`), que antes só apareciam num aviso que sumia.
 */
export function saidaDaTrava(
  codigo: string,
  pode: { verFinanceiro: boolean; editar: boolean; trocarResponsavel: boolean; atender: boolean },
): SaidaDaTrava {
  // Preço e margem são do atendimento e do gestor: quem só cria ou produz não recebe botão que não é dele.
  if (!pode.atender && (codigo === "margem_baixa" || codigo === "desconto_alto")) {
    return { tipo: "pedir", texto: "O atendimento resolve com o gestor." };
  }
  switch (codigo) {
    case "sem_responsavel":
      return pode.editar && pode.trocarResponsavel
        ? { tipo: "parte", parte: "editar", rotulo: "Definir o responsável" }
        : { tipo: "pedir", texto: "Peça ao gestor para definir o responsável." };
    case "sem_arquivo_final":
      return { tipo: "parte", parte: "arquivos", rotulo: "Ir para os arquivos" };
    case "sem_pagamento":
    case "pagamentos_pendentes":
      return pode.verFinanceiro
        ? { tipo: "parte", parte: "financeiro", rotulo: "Registrar o pagamento" }
        : { tipo: "pedir", texto: "Peça ao financeiro para registrar o pagamento." };
    case "sem_custo_previsto":
      return pode.verFinanceiro
        ? { tipo: "parte", parte: "financeiro", rotulo: "Lançar o custo" }
        : { tipo: "pedir", texto: "Peça ao financeiro para lançar o custo." };
    case "margem_baixa":
    case "desconto_alto":
      return { tipo: "parte", parte: "itens", rotulo: "Revisar o preço" };
    case "tarefas_obrigatorias":
      return { tipo: "parte", parte: "tarefas", rotulo: "Ver as tarefas" };
    case "qualidade_reprovada_ou_retrabalho":
      return { tipo: "parte", parte: "qualidade", rotulo: "Ir para a conferência" };
    case "apontamento_aberto":
      return { tipo: "parte", parte: "producao", rotulo: "Encerrar a máquina" };
    case "material_insuficiente":
      return { tipo: "tela", para: "/materiais", rotulo: "Ver o estoque" };
    case "ocorrencias_tratadas":
      return { tipo: "tela", para: "/ocorrencias", rotulo: "Ver as ocorrências" };
    case "logistica_concluida":
      return { tipo: "tela", para: "/entregas", rotulo: "Registrar a entrega" };
    default:
      return null;
  }
}

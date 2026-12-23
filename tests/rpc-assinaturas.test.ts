import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * O CONTRATO com as funções do banco.
 *
 * Terceira vez que a mesma armadilha morde neste projeto: a tela chama uma RPC
 * com nomes de parâmetro que a função não tem, o PostgREST responde
 * "Could not find the function ... in the schema cache", e o botão simplesmente
 * não funciona. Não é erro de compilação — `supabase.rpc as any` apaga o tipo —
 * e não é erro de banco, porque a chamada nunca chega lá.
 *
 * Casos reais:
 *   avancar_os_status  o Kanban mandava p_os_id/p_novo_status (corrigido antes)
 *   avancar_os_status  a tela da OS ainda mandava p_os_id/p_novo_status/
 *                      p_justificativa — trocar status pela tela da OS falhava
 *                      SEMPRE, e ninguém notou porque o Kanban funcionava
 *   fechar_os          `os_id` sem prefixo, ao contrário de quase todas
 *
 * A tabela abaixo foi lida do Postgres em 10/09/2026 com
 * `pg_get_function_identity_arguments`. Mudou a assinatura de alguma função?
 * Atualize aqui NA MESMA migração — o teste então aponta quais chamadas
 * ficaram para trás.
 *
 * A regra é uma só: TRÊS funções não usam o prefixo `p_`. Todas as outras usam.
 */
const ASSINATURAS: Record<string, string[]> = {
  abrir_aprovacao: ["p_token"],
  // Autoatendimento e aprovação interna (20261223202000).
  aprovar_orcamento_internamente: ["p_orcamento_id"],
  autoatendimento_config_salvar: ["p_estado", "p_numeros"],
  autoatendimento_cobre: ["p_conversa_id"],
  autoatendimento_gravar: ["p_conversa_id", "p_mensagem_id", "p_versao", "p_estado", "p_falas", "p_fim"],
  // Pesquisa do pós-venda (20261222183000).
  pesquisa_enviar: ["p_usuario", "p_pesquisa_id", "p_origem"],
  pesquisa_publica_ler: ["p_token"],
  pesquisa_publica_responder: ["p_token", "p_nota", "p_comentario"],
  // Transferir carteira (migração *_carteira).
  carteira_pessoas: [],
  carteira_previa: ["p_de"],
  transferir_carteira: ["p_de", "p_para", "p_assinatura"],
  desfazer_transferencia_de_carteira: ["p_registro"],
  // Proposta docs/proposta-credito-de-entrada-e-atendente.sql (ainda não aplicada).
  parceiro_dar_credito_de_entrada: ["p_ids"],
  parceiros_atribuir_atendente_padrao: ["p_ids"],
  ajustar_estoque_material: ["p_material_id", "p_quantidade_contada", "p_motivo"],
  anexar_comprovante_parcela: ["p_conta_id", "p_comprovante_url"],
  aplicar_custo_hora_sugerido: ["p_maquina_id"],
  avancar_os_status: ["os_id", "novo_status"], // sem p_
  avisar_manualmente: ["p_id", "p_observacao"],
  // Comissão, manutenção e extrato (migrações 20261222170000 a 20261222172000, ainda não aplicadas).
  comissoes_gerar_contas: ["p_ids", "p_vencimento"],
  conciliar_extrato_com_contas_pagas: ["p_aplicar"],
  manutencao_salvar: [
    "p_id", "p_maquina_id", "p_tipo", "p_titulo", "p_inicio", "p_fim", "p_custo_previsto", "p_remarcar",
  ],
  manutencao_iniciar: ["p_id"],
  manutencao_cancelar: ["p_id"],
  manutencao_concluir: ["p_id", "p_valor", "p_fornecedor", "p_vencimento", "p_gerar_conta"],
  manutencao_lancar_gasto: ["p_id", "p_valor", "p_fornecedor", "p_vencimento", "p_gerar_conta"],
  // Conferência do comprovante do orçamento (migração *_comprovantes).
  comprovantes_para_conferir: ["p_orcamento_id"],
  conferir_comprovante_do_orcamento: ["p_id", "p_conferido"],
  baixar_estoque_os: ["p_os_id", "p_consumos"],
  // Fase 2A (20261116210000): ganhou a conta de origem da saída.
  baixar_parcela_compromisso: [
    "p_conta_id", "p_data_pagamento", "p_comprovante_url", "p_forma_pagamento", "p_lancar_caixa",
    "p_conta_bancaria_id",
  ],
  breakdown_3d: ["p_inicio", "p_fim"],
  // Contas de consumo (20261116220000).
  lancar_fatura_consumo: [
    "p_unidade_id", "p_competencia", "p_vencimento", "p_valor", "p_consumo", "p_bandeira_taxas",
    "p_iluminacao_publica", "p_numero_nf",
  ],
  corrigir_dados_fatura_consumo: [
    "p_conta_pagar_id", "p_consumo", "p_bandeira_taxas", "p_iluminacao_publica", "p_numero_nf",
  ],
  buscar_usuario_para_portal: ["p_busca"],
  cancelar_aviso: ["p_id", "p_motivo"],
  cancelar_avisos_orfaos: [],
  concluir_tarefa_os: ["p_tarefa_id", "p_concluir"],
  confirmar_pagamento_registrado: ["p_pagamento_id", "p_data", "p_referencia_externa"],
  converter_lead_em_cliente: ["p_lead_id", "p_dados", "p_criar_orcamento"],
  converter_orcamento_3d_em_os: ["p_orcamento_3d_id"],
  converter_orcamento_em_os: ["p_orcamento_id", "p_opcoes"],
  criar_link_aprovacao: ["p_arquivo_id", "p_dias"],
  custo_hora_sugerido: ["p_maquina_id"],
  custo_real_por_peca: ["p_os_id"],
  delete_filamento_3d: ["p_material_id"],
  delete_impressora_3d: ["p_maquina_id"],
  estornar_pagamento: ["p_pagamento_id", "p_motivo"],
  // Correções com botão e efeitos do Flexi (20261222190000 e 20261222192000).
  estornar_baixa_estoque_os: ["p_movimentacao_origem_id", "p_motivo"],
  forcar_transicao_os: ["p_os_id", "p_novo_status", "p_motivo"],
  conciliar_transacao: ["p_transacao_id", "p_caixa_movimento_id"],
  flexi_medido_da_os: ["p_os_id"],
  flexi_situacao_dos_jobs: ["p_ids"],
  // Só o servidor chama (src/lib/api/flexi-vinculos.functions.ts).
  rip_contar_tempo: ["p_usuario", "p_rip_job_id"],
  fechar_os: ["os_id"], // sem p_
  finalizar_apontamento: ["p_apontamento_id", "p_quantidade", "p_observacoes"],
  funil_comercial: ["p_inicio", "p_fim"],
  gerar_parcelas_compromisso: ["p_compromisso_id", "p_ate"],
  identificacao_legal_os: ["p_os_id"],
  // Migração 20261029600000: o aviso de item sem produto e sem custo, antes de o cliente pagar.
  itens_que_impedem_a_os: ["p_orcamento_id"],
  importar_extrato: ["p_conta_id", "p_linhas"],
  iniciar_apontamento: ["p_os_id", "p_maquina_id", "p_etapa"],
  marcar_lead_perdido: ["p_lead_id", "p_motivo"],
  materiais_faltantes_os: ["p_os_id"],
  os_bloqueios_do_quadro: [],
  os_bloqueios_para: ["os_id", "novo_status"], // sem p_
  // Migração 20261114190000 (atendimento validado, operador e saldo devedor), ensaiada
  // no Postgres em 14/11/2026. Chamadas pela ficha do quadro e pelo quadro
  // (src/components/kanban/aval-do-gestor.tsx).
  validar_atendimento: ["p_os_id", "p_designer_id", "p_motivo"],
  pedir_aval_do_gestor: ["p_os_id", "p_assunto"],
  autorizar_saldo_devedor: ["p_os_id", "p_motivo"],
  // Migração 20261222110000 (entrega com saldo devedor), ensaiada em Postgres local.
  situacao_do_saldo_da_os: ["p_os_id"],
  liberacoes_de_saldo_pendentes: [],
  pedir_liberacao_de_saldo: ["p_os_id", "p_motivo"],
  decidir_liberacao_de_saldo: ["p_id", "p_aprovar", "p_justificativa"],
  mandar_para_fila_de_producao: ["p_os_id", "p_operador_id"],
  definir_operador_da_os: ["p_os_id", "p_operador_id"],
  equipe_da_producao: [],
  // Migração 20261115140000: o operador põe a OS na fila de uma máquina (ficha do quadro).
  definir_maquina_da_os: ["p_os_id", "p_maquina_id"],
  // Migração 20260916120000 (clube de parceiros), conferidas no Postgres em 16/09/2026.
  parceiro_ajustar_credito: ["p_parceiro_id", "p_valor", "p_descricao"],
  parceiro_catalogo: [],
  parceiro_conquistas_pendentes: [],
  parceiro_criar: ["p_cliente_id", "p_responsavel_id", "p_nivel_fixo_id"],
  parceiro_simular_niveis: ["p_descontos"],
  parceiro_entregar_conquista: ["p_conquista_id", "p_observacao"],
  parceiro_enviar_pedido: ["p_orcamento_id", "p_usar_credito"],
  parceiro_marcar_oferta_vista: ["p_oferta_id"],
  parceiro_painel: [],
  parceiro_salvar_marca: ["p_dados"],
  parceiro_vincular_usuario: ["p_parceiro_id", "p_usuario_id"],
  // Migração 20261103300000 (convite curto): cadastro de três campos e o primeiro acesso.
  parceiro_cadastrar_rapido: ["p_codigo", "p_usuario_id", "p_nome", "p_telefone", "p_email", "p_senha", "p_origem"],
  parceiro_completar_cadastro: ["p_dados"],
  parceiros_contador_periodo: ["p_inicio", "p_fim"],
  parceiros_resumo: [],
  // Migração 20261122600000: reabre o chamado do parceiro fechado sem nenhuma mensagem da equipe (cartão Atendimento dos parceiros).
  parceiro_reabrir_chamado: ["p_parceiro"],
  // Migração 20261122700000: o painel de créditos dos parceiros (saldo e livro), só leitura.
  parceiros_creditos_painel: [],
  previsoes_desatualizadas: [],
  produtividade_3d: ["p_inicio", "p_fim"],
  quitar_parcelas_ate: ["p_compromisso_id", "p_ate"],
  recalcular_previsao_custos: ["p_os_id"],
  receber_item_compra: ["p_item_id", "p_quantidade", "p_custo_unitario", "p_nota"],
  registrar_decisao_aprovacao: ["p_token", "p_decisao", "p_comentario"],
  registrar_entrada_material: [
    "p_material_id", "p_quantidade", "p_custo_unitario", "p_fornecedor",
    "p_nota", "p_validade", "p_localizacao", "p_observacao",
  ],
  registrar_inspecao: [
    "p_os_id", "p_resultado", "p_respostas", "p_fotos", "p_observacao", "p_os_item_id", "p_checklist_id",
  ],
  reservar_materiais_os: ["p_os_id"],
  saldo_contas_bancarias: [],
  situacao_qualidade_os: ["p_os_id"],
  sugerir_compra_da_os: ["p_os_id"],
  vincular_usuario_ao_portal: ["p_usuario_id", "p_cliente_id"],
  // Migração 20260911120000 (entrada do WhatsApp), conferidas no Postgres.
  // `whatsapp_configurar_instancia` ganhou p_trocar_segredo (default false) na
  // migração 20261007150000 — a assinatura antiga de 4 parâmetros foi apagada.
  whatsapp_configurar_instancia: [
    "p_zapi_instance_id", "p_nome", "p_numero", "p_webhook_secret_hash", "p_trocar_segredo",
  ],
  whatsapp_registrar_mensagem: [
    "p_instancia_id", "p_zapi_message_id", "p_telefone", "p_direcao", "p_tipo",
    "p_texto", "p_legenda", "p_media_url", "p_nome_contato", "p_payload", "p_momento",
    // 20261007150000: quem mandou — 'humano' (padrão), 'automacao' (aviso do
    // sistema na saída; modelo de empresa na entrada).
    "p_origem",
  ],
  whatsapp_registrar_status: ["p_instancia_id", "p_ids", "p_status", "p_momento"],
  // NÃO muda com a migração 20261113100000: continuam os 12 parâmetros (a origem do contato entra por
  // p_payload plano, sem parâmetro novo, para não criar sobrecarga e quebrar o PostgREST).
  // Migração 20261113100000 (origem do contato): a tela de origem chama as cinco origem_* com a sessão de
  // quem clicou (configuracoes.manage dentro de cada uma); a normalização é pura; marcar o tipo na caixa
  // só o servidor chama (src/lib/api/whatsapp-tipo-do-contato.functions.ts).
  bex_normalizar_texto: ["p_texto"],
  origem_salvar_conjunto: [
    "p_conjunto_id", "p_nome", "p_tipo", "p_campanha_id", "p_campanha_nome", "p_produto_padrao", "p_ativo",
  ],
  origem_vincular_anuncio: ["p_anuncio_id", "p_conjunto_id"],
  origem_salvar_anuncio: ["p_anuncio_id", "p_nome_interno", "p_produto", "p_ativo"],
  // Migração 20261113120000: ganhou p_tipo (padrão parceiro); a assinatura de 2 parâmetros foi apagada.
  origem_salvar_palavra: ["p_palavra", "p_ativo", "p_tipo"],
  origem_remover_palavra: ["p_palavra"],
  whatsapp_definir_tipo_do_contato: ["p_conversa_id", "p_usuario", "p_tipo"],
  // Migração 20261007150000 (WhatsApp, onda 1): o cartão de medidas do Monitor
  // (sem parâmetros) e a varredura das automações, que o consumidor do envio
  // chama a cada rodada (antes, só a função process-automations chamava).
  whatsapp_medidas_de_entrada: [],
  criar_eventos_automacoes_recorrentes: [],
  // Migração 20261001110000 ("Começar" acende a máquina), conferidas no Postgres
  // em 01/10/2026. As quatro com prefixo p_ — ao contrário de `avancar_os_status`,
  // que elas chamam por dentro.
  comecar_na_maquina: ["p_os_id", "p_maquina_id"],
  mandar_para_acabamento: ["p_os_id", "p_quantidade"],
  maquinas_para_comecar: ["p_os_id"],
  terminar_na_maquina: ["p_os_id", "p_quantidade"],
  // Migração 20261001150000: fecha UMA máquina da OS. Função nova, e não um
  // terceiro parâmetro na de cima — a sobrecarga deixaria a chamada ambígua.
  terminar_so_esta_maquina: ["p_os_id", "p_maquina_id", "p_quantidade"],
  // Migração 20261001110000 (seção 11): a retirada no balcão, para a equipe —
  // `avancar_os_status(os,'concluido')` exigia os.close e o operador não
  // conseguia registrar que o cliente levou a peça.
  cliente_retirou: ["p_os_id"],
  // Migração 20261001130000 (TV da Oficina: pareamento e painel), conferidas
  // no Postgres em 02/10/2026. As de dentro do servidor são chamadas pelo
  // supabaseAdmin em src/lib/api/tv-*.server.ts; as outras, pela tela /telas.
  tv_aprovar_pareamento: ["p_codigo", "p_nome"],
  tv_conferir_dispositivo: ["p_token_hash"],
  tv_criar_pareamento: ["p_codigo", "p_retirada_hash"],
  tv_criar_pareamento_da_origem: ["p_codigo", "p_retirada_hash", "p_origem_hash"],
  tv_limpar_pedidos: [],
  tv_listar_dispositivos: [],
  tv_painel_maquinas: [],
  tv_retirar_pareamento: ["p_pareamento_id", "p_retirada_hash", "p_token_hash"],
  tv_revogar_dispositivo: ["p_id"],
  // Migração 20261005213700 (entrar com PIN), conferidas no Postgres em
  // 05/10/2026: o PIN se define em /telas; as outras duas, só o servidor.
  tv_definir_pin: ["p_pin"],
  tv_entrar_com_pin: ["p_pin", "p_token_hash", "p_origem_hash"],
  tv_estado_do_pin: [],
  // Páginas que faltavam (02/10/2026), conferidas no Postgres no mesmo dia.
  // Arte: comentário que grava, e a aprovação interna que a tela agora usa.
  comentar_arte: ["p_arquivo_id", "p_comentario"],
  registrar_aprovacao_interna: [
    "p_os_id", "p_arquivo_id", "p_decisao", "p_canal", "p_cliente_contato_id", "p_observacao",
  ],
  // WhatsApp: a caixa de entrada real.
  whatsapp_responder: ["p_conversa_id", "p_texto"],
  whatsapp_vincular_cliente: ["p_conversa_id", "p_cliente_id"],
  // Caixa v2 e v3 (Lovable, 07/10/2026; drizzle/migrations/0001 e 0002),
  // conferidas no Postgres em 07/10/2026 com pg_get_function_identity_arguments.
  // As que escrevem só o servidor chama (supabaseAdmin), em
  // src/lib/api/whatsapp-caixa.functions.ts e whatsapp-assistente.server.ts.
  whatsapp_assumir: ["p_conversa_id", "p_usuario"],
  // p_aviso (frase ao cliente na transferência): migração 20261014150000.
  whatsapp_transferir: ["p_conversa_id", "p_usuario", "p_para", "p_aviso"],
  whatsapp_mudar_status: ["p_conversa_id", "p_usuario", "p_status"],
  whatsapp_resolver: ["p_conversa_id", "p_usuario", "p_motivo", "p_nota"],
  whatsapp_nota: ["p_conversa_id", "p_usuario", "p_texto"],
  whatsapp_vincular_orcamento: ["p_conversa_id", "p_usuario", "p_orcamento_id"],
  whatsapp_vincular_os: ["p_conversa_id", "p_usuario", "p_os_id"],
  whatsapp_responder_arquivo: [
    "p_conversa_id", "p_usuario", "p_tipo", "p_storage_path", "p_nome_arquivo", "p_legenda",
  ],
  whatsapp_reprocessar_sistema: [],
  whatsapp_transferir_fila: ["p_conversa_id", "p_usuario", "p_fila", "p_motivo", "p_aviso"],
  // Foto do contato (14/10/2026): só o servidor (whatsapp-fotos.server.ts).
  whatsapp_conversa_do_telefone: ["p_instancia_id", "p_telefone"],
  whatsapp_fotos_pendentes: ["p_limite"],
  whatsapp_devolver_ia: ["p_conversa_id", "p_usuario"],
  whatsapp_marcar_lida: ["p_conversa_id", "p_usuario"],
  whatsapp_definir_filas_usuario: ["p_admin", "p_usuario_alvo", "p_filas"],
  whatsapp_salvar_configuracoes: ["p_usuario", "p_config"],
  whatsapp_ia_classificar: ["p_conversa_id", "p_intencao", "p_fila"],
  whatsapp_ia_enviar: ["p_conversa_id", "p_texto", "p_payload"],
  whatsapp_ia_transferir: ["p_conversa_id", "p_motivo"],
  // Triagem de boas-vindas (migrações 20261113130000, 20261113131000 e 20261113132000, aplicadas), lidas do banco vivo
  // em 13/11/2026 com pg_get_function_identity_arguments. Só service_role executa: o webhook, o despachante e as
  // funções de servidor de src/lib/api/whatsapp-triagem.server.ts e whatsapp-triagem.functions.ts chamam.
  triagem_ler_ou_abrir: ["p_conversa_id", "p_mensagem_id", "p_contexto"],
  triagem_aplicar: ["p_triagem_id", "p_versao", "p_resultado"],
  triagem_dono_da_conversa: ["p_conversa_id"],
  triagem_varrer: [],
  triagem_desligar: ["p_motivo", "p_usuario"],
  triagem_config_salvar: ["p_usuario", "p_config"],
  triagem_passo_salvar: ["p_usuario", "p_codigo", "p_ramo", "p_texto", "p_variantes", "p_repeticao", "p_ativo"],
  triagem_resposta_salvar: ["p_usuario", "p_passo", "p_intencao", "p_frase", "p_casamento", "p_ativo"],
  _triagem_degrau_permite: ["p_conversa", "p_modo"],
  _triagem_humano_na_conversa: ["p_conversa"],
  _triagem_cancelar_pendentes: ["p_conversa"],
  // Migração 20261115100000 (C3, o agente que escolhe respostas aprovadas): só service_role executa.
  // src/lib/api/agente-escolhe.server.ts chama.
  agente_contexto: ["p_conversa_id", "p_mensagem_id"],
  agente_registrar: ["p_conversa_id", "p_mensagem_id", "p_decisao"],
  agente_evento: ["p_conversa_id", "p_mensagem_id", "p_tipo", "p_detalhe"],
  agente_conferir_envio: ["p_conversa_id", "p_resposta_id", "p_versao"],
  agente_config_salvar: ["p_usuario", "p_config"],
  agente_desligar: ["p_motivo", "p_usuario"],
  agente_varrer: [],
  agente_resumo: ["p_dias"],
  whatsapp_dentro_do_horario: ["p_momento"],
  whatsapp_horario_salvar: ["p_usuario", "p_dia", "p_abre", "p_fecha", "p_ativo"],
  whatsapp_feriado_salvar: ["p_usuario", "p_data", "p_nome", "p_fechado", "p_abre", "p_fecha", "p_remover"],
  whatsapp_equipe: [],
  whatsapp_minhas_filas: [],
  whatsapp_contagem_por_fila: [],
  whatsapp_nao_lidas: [],
  // Compras com vários itens.
  cancelar_pedido_compra: ["p_pedido_id", "p_motivo"],
  // 20261222160000: ganhou a conta a pagar da compra.
  receber_pedido_compra: ["p_pedido_id", "p_itens", "p_nota", "p_conta"],
  materiais_abaixo_do_minimo: [],
  brindes_da_os: ["p_os_id"],
  comprar_falta_da_os: ["p_os_id"],
  salvar_pedido_compra: [
    "p_pedido_id", "p_fornecedor", "p_itens", "p_previsao_entrega", "p_observacoes", "p_enviar",
  ],
  // Portal do cliente (logado e por link).
  portal_conferir_comprovante: ["p_id", "p_situacao", "p_nota"],
  portal_decidir_arte: ["p_arquivo_id", "p_decisao", "p_comentario"],
  portal_enviar_mensagem: ["p_cliente_id", "p_os_id", "p_tipo", "p_mensagem"],
  portal_gerar_link: ["p_cliente_id", "p_dias"],
  portal_link_abrir: ["p_token_hash"],
  portal_link_abrir_envio: ["p_token_hash", "p_os_id", "p_tipo"],
  portal_link_decidir_arte: ["p_token_hash", "p_arquivo_id", "p_decisao", "p_comentario"],
  portal_link_enviar_mensagem: ["p_token_hash", "p_os_id", "p_tipo", "p_mensagem"],
  portal_link_objeto: ["p_token_hash", "p_tipo", "p_id"],
  portal_link_registrar_envio: [
    "p_token_hash", "p_os_id", "p_tipo", "p_caminho", "p_nome", "p_mensagem",
  ],
  portal_links_do_cliente: ["p_cliente_id"],
  portal_meu_objeto: ["p_tipo", "p_id"],
  portal_meu_painel: ["p_cliente_id"],
  portal_registrar_envio: ["p_cliente_id", "p_os_id", "p_tipo", "p_caminho", "p_nome", "p_mensagem"],
  portal_revogar_link: ["p_link_id"],
  // Migração 20261005220000 (link do cliente do orçamento), conferida no
  // Postgres em 05/10/2026. Chamada pela função de servidor
  // gerarLinkPublicoOrcamento, com a sessão de quem clicou.
  orcamento_link_publico: ["p_orcamento_id"],
  // Migração 20261006230000 (desconto no orçamento), ensaiada no Postgres em
  // 06/10/2026. Chamadas pelo quadro Desconto (desconto-do-orcamento.tsx).
  desconto_do_orcamento: ["p_orcamento_id", "p_modo", "p_valor"],
  definir_desconto_do_orcamento: ["p_orcamento_id", "p_modo", "p_valor"],
  // Migração 20261005200000 (catálogos de fornecedores), conferidas no Postgres
  // em 05/10/2026. `catalogo_link_abrir` é só da rota de servidor (service_role).
  catalogo_adicionar_ao_orcamento: [
    "p_item_id", "p_modalidade", "p_quantidade", "p_orcamento_id", "p_cliente_id", "p_titulo",
  ],
  catalogo_apontar_foto: ["p_item_id", "p_foto_id"],
  catalogo_gerar_link: ["p_catalogo_id", "p_itens", "p_titulo", "p_cliente_id", "p_dias"],
  catalogo_importar: ["p_catalogo_id", "p_plano"],
  catalogo_link_abrir: ["p_token_hash"],
  catalogo_links: ["p_catalogo_id"],
  catalogo_precos: ["p_catalogo_id"],
  catalogo_previa_regras: ["p_catalogo_id", "p_regras"],
  catalogo_registrar_fotos: ["p_catalogo_id", "p_fotos", "p_substituir"],
  catalogo_resolver_duvida: ["p_item_id", "p_unidade_preco", "p_nota"],
  catalogo_resumo: [],
  catalogo_revogar_link: ["p_link_id"],
  catalogo_salvar_regras: ["p_catalogo_id", "p_regras"],
  // Migração 20261006230000 (catálogo como loja: carrinho e pedido de cotação).
  // `catalogo_link_pedir_cotacao` é só da rota de servidor (service_role).
  catalogo_cotacao_atender: ["p_id", "p_atendida"],
  catalogo_cotacoes: [],
  catalogo_gerar_orcamento: ["p_itens", "p_cliente_id", "p_titulo"],
  catalogo_link_pedir_cotacao: ["p_token_hash", "p_nome", "p_telefone", "p_itens", "p_origem_hash"],
  // Migração 20261006200000 (permissões por pessoa), ensaiada no Postgres em
  // 06/10/2026. Chamadas por src/lib/api/permissoes-por-pessoa.ts.
  minhas_permissoes: [],
  permissoes_da_pessoa: ["p_usuario_id"],
  definir_excecao_permissao: ["p_usuario_id", "p_permissao", "p_concede", "p_expira_em", "p_motivo"],
  remover_excecao_permissao: ["p_usuario_id", "p_permissao", "p_motivo"],
  permissoes_uso_no_banco: [],
  // Migração 20261015140000 (reembolso), ensaiada no Postgres em 15/10/2026.
  // Chamadas por src/components/reembolsos/* e src/routes/_authenticated/meus-reembolsos.tsx.
  reembolso_semaforo: ["p_os_id", "p_valor", "p_ignorar"],
  reembolso_pedir: [
    "p_valor", "p_descricao", "p_data_compra", "p_categoria", "p_destino", "p_comprovante_path",
    "p_os_id", "p_os_item_id", "p_fornecedor",
  ],
  reembolso_decidir: ["p_id", "p_aprovar", "p_motivo"],
  reembolso_cancelar: ["p_id"],
  // Migração 20261021120000 (meta de vendas, Ouro e Diamante), ensaiada no
  // Postgres em 21/10/2026. Chamadas por src/components/metas/* e
  // src/components/financeiro/metas-panel.tsx. `equipe_para_venda` já existia.
  minha_meta: [],
  meta_painel: ["p_mes"],
  meta_comemorada: ["p_nivel"],
  meta_definir: ["p_usuario_id", "p_mes", "p_meta", "p_pct_ouro", "p_pct_diamante", "p_diamante_em_pct"],
  meta_fechar_mes: ["p_mes"],
  // Migração 20261015150000: o nome de quem é da equipe (src/lib/api/equipe.ts).
  nomes_da_equipe: ["p_ids"],
  // Migração 20261020120000: a conversa do WhatsApp a partir do cadastro do cliente
  // (abrirConversaDoCliente, só service_role). Exige whatsapp.reply de p_usuario.
  whatsapp_conversa_do_cliente: ["p_cliente_id", "p_usuario"],
  // Migração 20261112110000 (cobrança de orçamento no grupo): só o servidor chama
  // (whatsapp-cobranca.server.ts e salvarCobrancaDeOrcamento em whatsapp-caixa.functions.ts).
  whatsapp_cobranca_pendencias: ["p_desde"],
  whatsapp_cobranca_equipe: [],
  whatsapp_cobranca_registrar: ["p_modo", "p_itens", "p_texto", "p_mencionar", "p_agrupada"],
  whatsapp_cobranca_salvar: ["p_usuario", "p_config"],
  whatsapp_cobranca_rodada_gravar: ["p_ok", "p_parada", "p_erro"],
  // Migração 20261112130000 (chat_lid): só o webhook chama.
  whatsapp_conversa_do_lid: ["p_instancia_id", "p_chat_lid"],
  whatsapp_aprender_lid: ["p_conversa_id", "p_chat_lid"],
  // Migração 20261112100000 (PDF ao cliente): só o servidor chama (documento-whatsapp.functions.ts).
  registrar_envio_documento: [
    "p_usuario", "p_tipo", "p_referencia_id", "p_canal", "p_documento_id", "p_mensagem_id", "p_conversa_id",
  ],
  confirmar_envio_documento: ["p_usuario", "p_envio_id"],
  arquivo_do_pdf_gerado: ["p_caminho"],
};

/** Funções com muitos parâmetros opcionais que a tela monta dinamicamente. */
const SEM_CONFERENCIA = new Set(["salvar_orcamento_3d", "upsert_filamento_3d", "upsert_impressora_3d"]);

function arquivosFonte(dir: string, acc: string[] = []): string[] {
  for (const nome of readdirSync(dir)) {
    if (nome === "node_modules") continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) arquivosFonte(caminho, acc);
    else if (/\.(ts|tsx)$/.test(nome) && !caminho.includes("types.ts")) acc.push(caminho);
  }
  return acc;
}

type Chamada = { arquivo: string; rpc: string; params: string[] };

/**
 * Acha `.rpc("nome", { ... })` e extrai as chaves do objeto.
 *
 * Duas armadilhas que este extrator já caiu e agora evita:
 *
 * 1. TERNÁRIO VIRANDO CHAVE. Em
 *    `p_comentario: decisao === "ajuste" ? comentario : null`
 *    o `? comentario :` parece par chave-valor se o regex aceitar espaço antes
 *    do nome. A chamada estava CERTA e o teste acusou. Uma trava que aponta o
 *    inocente é pior que trava nenhuma — ninguém confia nela depois. Agora a
 *    chave só conta quando vem logo após `{` ou `,`.
 *
 * 2. OBJETO ANINHADO. `{ p_dados: { nome } }` faria o bloco terminar no `}` de
 *    dentro e metade das chaves sumiria. Quando há aninhamento o extrator
 *    DESISTE dessa chamada em vez de julgar com informação parcial.
 */
export function extrairParams(bloco: string): string[] | null {
  if (bloco.includes("{")) return null; // aninhado: não dá para ler com regex
  return [...bloco.matchAll(/[,{]?\s*(?:^|(?<=[,{]))\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g)].map(
    (k) => k[1],
  );
}

function chamadasRpc(): Chamada[] {
  const achadas: Chamada[] = [];
  for (const arquivo of arquivosFonte("src")) {
    const texto = readFileSync(arquivo, "utf8");
    const re = /\.rpc\s*(?:as any\s*\))?\s*\(\s*["'`]([a-z0-9_]+)["'`]\s*,\s*\{([^}]*)\}/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(texto))) {
      const params = extrairParams(m[2]);
      if (params === null) continue;
      achadas.push({ arquivo: arquivo.replace(/\\/g, "/"), rpc: m[1], params });
    }
  }
  return achadas;
}

describe("o extrator não acusa inocente", () => {
  it("ternário no valor não vira chave", () => {
    // O caso real: aprovar.$token.tsx foi acusado de mandar `comentario`
    // quando manda `p_comentario`. A chamada estava certa; o extrator errou.
    expect(
      extrairParams(`
      p_token: token,
      p_decisao: decisao,
      p_comentario: decisao === "ajuste" ? comentario : null,
    `),
    ).toEqual(["p_token", "p_decisao", "p_comentario"]);
  });

  it("objeto aninhado faz desistir em vez de julgar pela metade", () => {
    expect(extrairParams(" p_lead_id: id, p_dados: { nome ")).toBeNull();
  });

  it("lê chaves em uma linha só", () => {
    expect(extrairParams(" os_id: osId, novo_status: novo ")).toEqual(["os_id", "novo_status"]);
  });
});

describe("toda chamada de RPC usa os nomes de parâmetro que a função tem", () => {
  const chamadas = chamadasRpc();

  it("encontra as chamadas do projeto — o teste não pode passar por não achar nada", () => {
    // Uma trava que não inspeciona nada passa sempre, e é pior que trava
    // nenhuma: dá a sensação de estar protegido.
    expect(chamadas.length).toBeGreaterThan(8);
  });

  it("nenhuma chamada inventa parâmetro", () => {
    const erros: string[] = [];
    for (const c of chamadas) {
      if (SEM_CONFERENCIA.has(c.rpc)) continue;
      const esperados = ASSINATURAS[c.rpc];
      if (!esperados) continue; // função fora da tabela: outro teste cuida
      const inventados = c.params.filter((p) => !esperados.includes(p));
      if (inventados.length > 0) {
        erros.push(
          `${c.arquivo}: ${c.rpc}(${inventados.join(", ")}) — a função aceita: ${esperados.join(", ") || "nenhum parâmetro"}`,
        );
      }
    }
    expect(
      erros,
      `Estas chamadas usam nomes que a função não tem. O PostgREST responde "Could not find the function" e o botão não funciona:\n  ${erros.join("\n  ")}`,
    ).toEqual([]);
  });

  it("as três funções sem prefixo p_ continuam sendo exatamente essas", () => {
    // Se alguém padronizar as assinaturas no banco, este teste avisa que a
    // tabela e as chamadas precisam mudar junto.
    const semPrefixo = Object.entries(ASSINATURAS)
      .filter(([, ps]) => ps.length > 0 && ps.every((p) => !p.startsWith("p_")))
      .map(([nome]) => nome)
      .sort();
    expect(semPrefixo).toEqual(["avancar_os_status", "fechar_os", "os_bloqueios_para"]);
  });

  it("o painel do impressor chama as funções de máquina — e não só o status", () => {
    // Era o defeito: "Começar" chamava só `avancar_os_status`, nenhum
    // apontamento abria e a TV da Oficina não tinha o que acender. Se alguém
    // tirar estas chamadas do painel, a parede volta a nascer SEM REGISTRO.
    const doPainel = chamadas
      .filter((c) => c.arquivo.includes("src/components/painel/"))
      .map((c) => c.rpc);
    for (const rpc of [
      "maquinas_para_comecar",
      "comecar_na_maquina",
      "mandar_para_acabamento",
      "terminar_so_esta_maquina",
      // Sem ela o botão "Cliente retirou" volta para `avancar_os_status`, que
      // o operador não pode chamar para 'concluido'.
      "cliente_retirou",
    ]) {
      expect(doPainel, `o painel deixou de chamar ${rpc}`).toContain(rpc);
    }
    // A ficha da OS abria apontamento sem mudar o status. Sem etapa escolhida,
    // ela entra pela mesma porta do painel.
    const daFicha = chamadas
      .filter((c) => c.arquivo.endsWith("src/components/os/apontamento-card.tsx"))
      .map((c) => c.rpc);
    expect(daFicha, "a ficha deixou de chamar comecar_na_maquina").toContain("comecar_na_maquina");
  });

  it("a tela da OS e o Kanban chamam avancar_os_status do mesmo jeito", () => {
    const chamadasStatus = chamadas.filter((c) => c.rpc === "avancar_os_status");
    expect(chamadasStatus.length).toBeGreaterThanOrEqual(2);
    for (const c of chamadasStatus) {
      expect(c.params.sort(), `${c.arquivo} destoa`).toEqual(["novo_status", "os_id"]);
    }
  });
});

describe("a triagem chama as funções do banco pelos nomes que elas têm", () => {
  const chamadas = chamadasRpc();
  const doBanco = ["triagem_ler_ou_abrir", "triagem_aplicar", "triagem_dono_da_conversa", "triagem_varrer", "triagem_desligar",
    "triagem_config_salvar", "triagem_passo_salvar", "triagem_resposta_salvar", "_triagem_degrau_permite",
    "_triagem_humano_na_conversa", "_triagem_cancelar_pendentes", "whatsapp_dentro_do_horario", "whatsapp_horario_salvar",
    "whatsapp_feriado_salvar"];

  it("o teste enxerga as chamadas da triagem — não pode passar por não achar nada", () => {
    const achadas = new Set(chamadas.map((c) => c.rpc));
    for (const nome of doBanco) expect(achadas.has(nome), `nenhuma chamada a ${nome} foi encontrada em src`).toBe(true);
  });

  it("e as chamadas só usam parâmetros da assinatura", () => {
    for (const c of chamadas.filter((x) => doBanco.includes(x.rpc))) {
      const esperados = ASSINATURAS[c.rpc];
      expect(esperados, c.rpc).toBeDefined();
      expect(c.params.filter((p) => !esperados.includes(p)), `${c.arquivo}: ${c.rpc}`).toEqual([]);
    }
  });
});

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      acabamentos: {
        Row: {
          ativo: boolean
          base: string
          created_at: string
          id: string
          maquina_id: string | null
          material_id: string | null
          material_qtd: number
          minutos_mao_de_obra: number
          minutos_maquina: number
          nome: string
          observacao: string | null
          preco_parceiro: number | null
          preco_venda: number | null
          processo: string
          produto_servico_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          base: string
          created_at?: string
          id?: string
          maquina_id?: string | null
          material_id?: string | null
          material_qtd?: number
          minutos_mao_de_obra?: number
          minutos_maquina?: number
          nome: string
          observacao?: string | null
          preco_parceiro?: number | null
          preco_venda?: number | null
          processo: string
          produto_servico_id?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          base?: string
          created_at?: string
          id?: string
          maquina_id?: string | null
          material_id?: string | null
          material_qtd?: number
          minutos_mao_de_obra?: number
          minutos_maquina?: number
          nome?: string
          observacao?: string | null
          preco_parceiro?: number | null
          preco_venda?: number | null
          processo?: string
          produto_servico_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "acabamentos_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "acabamentos_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "acabamentos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "acabamentos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "acabamentos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acabamentos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      agente_base_respostas: {
        Row: {
          aprovada_em: string | null
          aprovada_por: string | null
          atualizado_em: string
          atualizado_por: string | null
          contagem_ocorrencias: number
          criado_em: string
          criado_por: string | null
          familia: string | null
          frases_gatilho: string[]
          id: string
          origem: string
          pergunta: string
          produto_id: string | null
          ramos: Database["public"]["Enums"]["triagem_ramo"][]
          resposta: string
          status: Database["public"]["Enums"]["agente_resposta_status"]
          tema: string
          texto_aprovado: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          contagem_ocorrencias?: number
          criado_em?: string
          criado_por?: string | null
          familia?: string | null
          frases_gatilho?: string[]
          id?: string
          origem?: string
          pergunta: string
          produto_id?: string | null
          ramos?: Database["public"]["Enums"]["triagem_ramo"][]
          resposta: string
          status?: Database["public"]["Enums"]["agente_resposta_status"]
          tema: string
          texto_aprovado?: string | null
          versao?: number
        }
        Update: {
          aprovada_em?: string | null
          aprovada_por?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          contagem_ocorrencias?: number
          criado_em?: string
          criado_por?: string | null
          familia?: string | null
          frases_gatilho?: string[]
          id?: string
          origem?: string
          pergunta?: string
          produto_id?: string | null
          ramos?: Database["public"]["Enums"]["triagem_ramo"][]
          resposta?: string
          status?: Database["public"]["Enums"]["agente_resposta_status"]
          tema?: string
          texto_aprovado?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "agente_base_respostas_aprovada_por_fkey"
            columns: ["aprovada_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "agente_base_respostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "agente_base_respostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      agente_base_respostas_historico: {
        Row: {
          em: string
          evento: string
          familia: string | null
          frases_gatilho: string[]
          id: string
          por: string | null
          produto_id: string | null
          ramos: Database["public"]["Enums"]["triagem_ramo"][]
          resposta: string
          resposta_id: string
          status: Database["public"]["Enums"]["agente_resposta_status"]
          versao: number
        }
        ComputedFields: never
        Insert: {
          em?: string
          evento: string
          familia?: string | null
          frases_gatilho: string[]
          id?: string
          por?: string | null
          produto_id?: string | null
          ramos: Database["public"]["Enums"]["triagem_ramo"][]
          resposta: string
          resposta_id: string
          status: Database["public"]["Enums"]["agente_resposta_status"]
          versao: number
        }
        Update: {
          em?: string
          evento?: string
          familia?: string | null
          frases_gatilho?: string[]
          id?: string
          por?: string | null
          produto_id?: string | null
          ramos?: Database["public"]["Enums"]["triagem_ramo"][]
          resposta?: string
          resposta_id?: string
          status?: Database["public"]["Enums"]["agente_resposta_status"]
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "agente_base_respostas_historico_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "agente_base_respostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_base_respostas_historico_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "agente_metricas_respostas"
            referencedColumns: ["resposta_id"]
          },
        ]
      }
      agente_config: {
        Row: {
          atraso_max_s: number
          atraso_min_s: number
          atualizado_em: string
          atualizado_por: string | null
          avisar_grupo: boolean
          desligada_em: string | null
          desligada_por: string | null
          estado: Database["public"]["Enums"]["triagem_estado"]
          freio_erros_hora: number
          freio_falhas_envio: number
          id: boolean
          max_mensagens: number
          max_por_dia: number
          max_por_hora: number
          numeros_teste: string[]
          percentual: number
          retencao_eventos_dias: number
          vale_a_partir_de: string | null
        }
        ComputedFields: never
        Insert: {
          atraso_max_s?: number
          atraso_min_s?: number
          atualizado_em?: string
          atualizado_por?: string | null
          avisar_grupo?: boolean
          desligada_em?: string | null
          desligada_por?: string | null
          estado?: Database["public"]["Enums"]["triagem_estado"]
          freio_erros_hora?: number
          freio_falhas_envio?: number
          id?: boolean
          max_mensagens?: number
          max_por_dia?: number
          max_por_hora?: number
          numeros_teste?: string[]
          percentual?: number
          retencao_eventos_dias?: number
          vale_a_partir_de?: string | null
        }
        Update: {
          atraso_max_s?: number
          atraso_min_s?: number
          atualizado_em?: string
          atualizado_por?: string | null
          avisar_grupo?: boolean
          desligada_em?: string | null
          desligada_por?: string | null
          estado?: Database["public"]["Enums"]["triagem_estado"]
          freio_erros_hora?: number
          freio_falhas_envio?: number
          id?: boolean
          max_mensagens?: number
          max_por_dia?: number
          max_por_hora?: number
          numeros_teste?: string[]
          percentual?: number
          retencao_eventos_dias?: number
          vale_a_partir_de?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agente_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      agente_eventos: {
        Row: {
          acao: string | null
          codigo: string | null
          conversa_id: string | null
          criado_em: string
          detalhe: NonNullable<Json>
          id: string
          mensagem_id: string | null
          motivo: string | null
          ramo: string | null
          resposta_id: string | null
          saida_id: string | null
          sensivel: boolean
          tipo: string
          versao: number | null
        }
        ComputedFields: never
        Insert: {
          acao?: string | null
          codigo?: string | null
          conversa_id?: string | null
          criado_em?: string
          detalhe?: NonNullable<Json>
          id?: string
          mensagem_id?: string | null
          motivo?: string | null
          ramo?: string | null
          resposta_id?: string | null
          saida_id?: string | null
          sensivel?: boolean
          tipo: string
          versao?: number | null
        }
        Update: {
          acao?: string | null
          codigo?: string | null
          conversa_id?: string | null
          criado_em?: string
          detalhe?: NonNullable<Json>
          id?: string
          mensagem_id?: string | null
          motivo?: string | null
          ramo?: string | null
          resposta_id?: string | null
          saida_id?: string | null
          sensivel?: boolean
          tipo?: string
          versao?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agente_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "agente_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "agente_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_eventos_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "agente_base_respostas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agente_eventos_resposta_id_fkey"
            columns: ["resposta_id"]
            isOneToOne: false
            referencedRelation: "agente_metricas_respostas"
            referencedColumns: ["resposta_id"]
          },
        ]
      }
      alertas_integridade: {
        Row: {
          avisado_em: string | null
          chave: string
          confirmado_em: string | null
          detalhes: NonNullable<Json>
          em_resumo: boolean
          estado_hash: string
          fila_id: string | null
          id: string
          orcamento_id: string | null
          primeiro_visto_em: string
          produto_id: string | null
          reenvios: number
          resolvido_em: string | null
          status: string
          texto: string
          tipo: string
          ultimo_erro: string | null
          ultimo_visto_em: string
          urgente: boolean
        }
        ComputedFields: never
        Insert: {
          avisado_em?: string | null
          chave: string
          confirmado_em?: string | null
          detalhes?: NonNullable<Json>
          em_resumo?: boolean
          estado_hash: string
          fila_id?: string | null
          id?: string
          orcamento_id?: string | null
          primeiro_visto_em?: string
          produto_id?: string | null
          reenvios?: number
          resolvido_em?: string | null
          status?: string
          texto: string
          tipo: string
          ultimo_erro?: string | null
          ultimo_visto_em?: string
          urgente?: boolean
        }
        Update: {
          avisado_em?: string | null
          chave?: string
          confirmado_em?: string | null
          detalhes?: NonNullable<Json>
          em_resumo?: boolean
          estado_hash?: string
          fila_id?: string | null
          id?: string
          orcamento_id?: string | null
          primeiro_visto_em?: string
          produto_id?: string | null
          reenvios?: number
          resolvido_em?: string | null
          status?: string
          texto?: string
          tipo?: string
          ultimo_erro?: string | null
          ultimo_visto_em?: string
          urgente?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "alertas_integridade_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "notificacoes_fila"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "vw_avisos_pendentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "alertas_integridade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "alertas_integridade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_integridade_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      anuncios_origem: {
        Row: {
          anuncio_id: string
          ativo: boolean
          conjunto_definido_por: string
          conjunto_id: string | null
          corpo_criativo: string | null
          created_at: string
          meta_sincronizado_em: string | null
          meta_situacao: string | null
          nome_interno: string | null
          primeira_vez: string | null
          produto: string | null
          titulo_criativo: string | null
          total_contatos: number
          ultima_vez: string | null
          ultimo_link: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anuncio_id: string
          ativo?: boolean
          conjunto_definido_por?: string
          conjunto_id?: string | null
          corpo_criativo?: string | null
          created_at?: string
          meta_sincronizado_em?: string | null
          meta_situacao?: string | null
          nome_interno?: string | null
          primeira_vez?: string | null
          produto?: string | null
          titulo_criativo?: string | null
          total_contatos?: number
          ultima_vez?: string | null
          ultimo_link?: string | null
          updated_at?: string
        }
        Update: {
          anuncio_id?: string
          ativo?: boolean
          conjunto_definido_por?: string
          conjunto_id?: string | null
          corpo_criativo?: string | null
          created_at?: string
          meta_sincronizado_em?: string | null
          meta_situacao?: string | null
          nome_interno?: string | null
          primeira_vez?: string | null
          produto?: string | null
          titulo_criativo?: string | null
          total_contatos?: number
          ultima_vez?: string | null
          ultimo_link?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "anuncios_origem_conjunto_id_fkey"
            columns: ["conjunto_id"]
            isOneToOne: false
            referencedRelation: "conjuntos_anuncio"
            referencedColumns: ["conjunto_id"]
          },
        ]
      }
      api_acoes: {
        Row: {
          acao: string
          argumentos: NonNullable<Json>
          confirmado: boolean
          created_at: string
          id: string
          resultado: Json | null
          token_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          argumentos?: NonNullable<Json>
          confirmado?: boolean
          created_at?: string
          id?: string
          resultado?: Json | null
          token_id: string
          user_id: string
        }
        Update: {
          acao?: string
          argumentos?: NonNullable<Json>
          confirmado?: boolean
          created_at?: string
          id?: string
          resultado?: Json | null
          token_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_acoes_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "api_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      api_tokens: {
        Row: {
          criado_em: string
          escopo: string
          expira_em: string
          hash: string
          id: string
          nome: string
          prefixo: string
          revogado_em: string | null
          ultimo_uso_em: string | null
          user_id: string
          usos: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          escopo?: string
          expira_em: string
          hash: string
          id?: string
          nome: string
          prefixo: string
          revogado_em?: string | null
          ultimo_uso_em?: string | null
          user_id: string
          usos?: number
        }
        Update: {
          criado_em?: string
          escopo?: string
          expira_em?: string
          hash?: string
          id?: string
          nome?: string
          prefixo?: string
          revogado_em?: string | null
          ultimo_uso_em?: string | null
          user_id?: string
          usos?: number
        }
        Relationships: []
      }
      apontamentos_producao: {
        Row: {
          agenda_id: string | null
          created_at: string
          etapa: string
          finalizado_em: string | null
          id: string
          iniciado_em: string
          maquina_id: string | null
          observacoes: string | null
          operador_id: string | null
          os_id: string | null
          quantidade: number
          setor: string | null
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          created_at?: string
          etapa: string
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          maquina_id?: string | null
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          quantidade?: number
          setor?: string | null
        }
        Update: {
          agenda_id?: string | null
          created_at?: string
          etapa?: string
          finalizado_em?: string | null
          id?: string
          iniciado_em?: string
          maquina_id?: string | null
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          quantidade?: number
          setor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apontamentos_producao_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "agenda_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "maquinas_agenda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "apontamentos_producao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "apontamentos_producao_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      aprovacoes: {
        Row: {
          aprovado: boolean
          arquivo_id: string | null
          canal: Database["public"]["Enums"]["canal_aprovacao"]
          cliente_contato_id: string | null
          created_at: string
          id: string
          observacao: string | null
          orcamento_id: string | null
          os_id: string | null
          tipo: Database["public"]["Enums"]["tipo_aprovacao"]
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          aprovado: boolean
          arquivo_id?: string | null
          canal?: Database["public"]["Enums"]["canal_aprovacao"]
          cliente_contato_id?: string | null
          created_at?: string
          id?: string
          observacao?: string | null
          orcamento_id?: string | null
          os_id?: string | null
          tipo: Database["public"]["Enums"]["tipo_aprovacao"]
          usuario_id?: string | null
        }
        Update: {
          aprovado?: boolean
          arquivo_id?: string | null
          canal?: Database["public"]["Enums"]["canal_aprovacao"]
          cliente_contato_id?: string | null
          created_at?: string
          id?: string
          observacao?: string | null
          orcamento_id?: string | null
          os_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_aprovacao"]
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aprovacoes_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_cliente_contato_id_fkey"
            columns: ["cliente_contato_id"]
            isOneToOne: false
            referencedRelation: "cliente_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "aprovacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "aprovacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      arquivo_aprovacoes: {
        Row: {
          arquivo_id: string
          canal: string
          cliente_id: string | null
          comentario: string | null
          created_at: string
          decisao: string
          id: string
          referencias: NonNullable<Json>
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_id: string
          canal?: string
          cliente_id?: string | null
          comentario?: string | null
          created_at?: string
          decisao: string
          id?: string
          referencias?: NonNullable<Json>
          usuario_id?: string | null
        }
        Update: {
          arquivo_id?: string
          canal?: string
          cliente_id?: string | null
          comentario?: string | null
          created_at?: string
          decisao?: string
          id?: string
          referencias?: NonNullable<Json>
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "arquivo_aprovacoes_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_aprovacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_aprovacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "arquivo_aprovacoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      arquivo_comentarios: {
        Row: {
          arquivo_id: string
          autor_id: string | null
          autor_nome: string | null
          comentario: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          arquivo_id: string
          autor_id?: string | null
          autor_nome?: string | null
          comentario: string
          created_at?: string
          id?: string
        }
        Update: {
          arquivo_id?: string
          autor_id?: string | null
          autor_nome?: string | null
          comentario?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "arquivo_comentarios_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_comentarios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      arquivo_tokens_externos: {
        Row: {
          arquivo_id: string | null
          created_at: string
          created_by: string | null
          escopo: NonNullable<Json>
          expira_em: string
          id: string
          os_id: string | null
          revogado_em: string | null
          token_hash: string
          usado_em: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_id?: string | null
          created_at?: string
          created_by?: string | null
          escopo?: NonNullable<Json>
          expira_em: string
          id?: string
          os_id?: string | null
          revogado_em?: string | null
          token_hash: string
          usado_em?: string | null
        }
        Update: {
          arquivo_id?: string | null
          created_at?: string
          created_by?: string | null
          escopo?: NonNullable<Json>
          expira_em?: string
          id?: string
          os_id?: string | null
          revogado_em?: string | null
          token_hash?: string
          usado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "arquivo_tokens_externos_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivo_tokens_externos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      arquivos: {
        Row: {
          aprovado_por: string | null
          arquivo_substituido_id: string | null
          ativo: boolean
          bucket: string | null
          caminho: string
          cliente_id: string | null
          conversa_id: string | null
          created_at: string
          created_by: string | null
          data_aprovacao: string | null
          enviado_por: string | null
          final: boolean
          final_producao: boolean
          hash: string | null
          id: string
          mime: string | null
          mime_type: string | null
          nome: string
          observacao: string | null
          os_id: string | null
          os_item_id: string | null
          status: Database["public"]["Enums"]["status_arquivo"]
          substituido_por: string | null
          tamanho: number | null
          tamanho_bytes: number | null
          tarefa_id: string | null
          tipo: Database["public"]["Enums"]["tipo_arquivo"]
          url: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          aprovado_por?: string | null
          arquivo_substituido_id?: string | null
          ativo?: boolean
          bucket?: string | null
          caminho: string
          cliente_id?: string | null
          conversa_id?: string | null
          created_at?: string
          created_by?: string | null
          data_aprovacao?: string | null
          enviado_por?: string | null
          final?: boolean
          final_producao?: boolean
          hash?: string | null
          id?: string
          mime?: string | null
          mime_type?: string | null
          nome: string
          observacao?: string | null
          os_id?: string | null
          os_item_id?: string | null
          status?: Database["public"]["Enums"]["status_arquivo"]
          substituido_por?: string | null
          tamanho?: number | null
          tamanho_bytes?: number | null
          tarefa_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_arquivo"]
          url?: string | null
          versao?: number
        }
        Update: {
          aprovado_por?: string | null
          arquivo_substituido_id?: string | null
          ativo?: boolean
          bucket?: string | null
          caminho?: string
          cliente_id?: string | null
          conversa_id?: string | null
          created_at?: string
          created_by?: string | null
          data_aprovacao?: string | null
          enviado_por?: string | null
          final?: boolean
          final_producao?: boolean
          hash?: string | null
          id?: string
          mime?: string | null
          mime_type?: string | null
          nome?: string
          observacao?: string | null
          os_id?: string | null
          os_item_id?: string | null
          status?: Database["public"]["Enums"]["status_arquivo"]
          substituido_por?: string | null
          tamanho?: number | null
          tamanho_bytes?: number | null
          tarefa_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_arquivo"]
          url?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "arquivos_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_arquivo_substituido_id_fkey"
            columns: ["arquivo_substituido_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "arquivos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "arquivos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "arquivos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "arquivos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_substituido_por_fkey"
            columns: ["substituido_por"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "arquivos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      atendente_ensaios: {
        Row: {
          acao: string
          avaliacao: string | null
          confianca: number | null
          conversa_id: string
          created_at: string
          criado_por: string | null
          id: string
          itens: NonNullable<Json>
          mensagem_cliente: string
          motivo: string | null
          observacao: string | null
          ordem: number
          resposta_equipe: string | null
          resposta_ia: string
          tipo_mensagem: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          avaliacao?: string | null
          confianca?: number | null
          conversa_id: string
          created_at?: string
          criado_por?: string | null
          id?: string
          itens?: NonNullable<Json>
          mensagem_cliente: string
          motivo?: string | null
          observacao?: string | null
          ordem: number
          resposta_equipe?: string | null
          resposta_ia: string
          tipo_mensagem?: string
          valor?: number | null
        }
        Update: {
          acao?: string
          avaliacao?: string | null
          confianca?: number | null
          conversa_id?: string
          created_at?: string
          criado_por?: string | null
          id?: string
          itens?: NonNullable<Json>
          mensagem_cliente?: string
          motivo?: string | null
          observacao?: string | null
          ordem?: number
          resposta_equipe?: string | null
          resposta_ia?: string
          tipo_mensagem?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "atendente_ensaios_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "atendente_ensaios_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "atendente_ensaios_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      automacao_execucoes: {
        Row: {
          automacao_id: string
          contexto: NonNullable<Json>
          created_at: string
          dedupe_key: string
          entidade: string
          entidade_id: string | null
          erro: string | null
          gatilho: Database["public"]["Enums"]["automacao_gatilho"]
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          resposta: Json | null
          scheduled_at: string
          status: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          automacao_id: string
          contexto?: NonNullable<Json>
          created_at?: string
          dedupe_key: string
          entidade: string
          entidade_id?: string | null
          erro?: string | null
          gatilho: Database["public"]["Enums"]["automacao_gatilho"]
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          resposta?: Json | null
          scheduled_at?: string
          status?: string
          tentativas?: number
        }
        Update: {
          automacao_id?: string
          contexto?: NonNullable<Json>
          created_at?: string
          dedupe_key?: string
          entidade?: string
          entidade_id?: string | null
          erro?: string | null
          gatilho?: Database["public"]["Enums"]["automacao_gatilho"]
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          resposta?: Json | null
          scheduled_at?: string
          status?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "automacao_execucoes_automacao_id_fkey"
            columns: ["automacao_id"]
            isOneToOne: false
            referencedRelation: "automacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      automacoes: {
        Row: {
          acao: string
          ativo: boolean
          condicao: NonNullable<Json>
          cooldown_segundos: number
          created_at: string
          created_by: string | null
          delay_segundos: number
          descricao: string | null
          gatilho: string
          id: string
          nome: string
          payload: NonNullable<Json>
          ultima_execucao: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acao?: string
          ativo?: boolean
          condicao?: NonNullable<Json>
          cooldown_segundos?: number
          created_at?: string
          created_by?: string | null
          delay_segundos?: number
          descricao?: string | null
          gatilho: string
          id?: string
          nome: string
          payload?: NonNullable<Json>
          ultima_execucao?: string | null
          updated_at?: string
        }
        Update: {
          acao?: string
          ativo?: boolean
          condicao?: NonNullable<Json>
          cooldown_segundos?: number
          created_at?: string
          created_by?: string | null
          delay_segundos?: number
          descricao?: string | null
          gatilho?: string
          id?: string
          nome?: string
          payload?: NonNullable<Json>
          ultima_execucao?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "automacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      banco_transacoes: {
        Row: {
          caixa_movimento_id: string | null
          conciliado: boolean
          conta_id: string
          created_at: string
          created_by: string | null
          data: string
          descricao: string
          documento: string | null
          fitid: string | null
          hash_dedup: string | null
          id: string
          origem: string
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          caixa_movimento_id?: string | null
          conciliado?: boolean
          conta_id: string
          created_at?: string
          created_by?: string | null
          data: string
          descricao?: string
          documento?: string | null
          fitid?: string | null
          hash_dedup?: string | null
          id?: string
          origem?: string
          tipo?: string
          valor: number
        }
        Update: {
          caixa_movimento_id?: string | null
          conciliado?: boolean
          conta_id?: string
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string
          documento?: string | null
          fitid?: string | null
          hash_dedup?: string | null
          id?: string
          origem?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "banco_transacoes_caixa_movimento_id_fkey"
            columns: ["caixa_movimento_id"]
            isOneToOne: false
            referencedRelation: "caixa_movimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_transacoes_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banco_transacoes_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "vw_saldo_conta"
            referencedColumns: ["conta_id"]
          },
          {
            foreignKeyName: "banco_transacoes_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "vw_saldo_contas"
            referencedColumns: ["conta_id"]
          },
        ]
      }
      caixa_movimentos: {
        Row: {
          categoria: string | null
          conta_id: string | null
          conta_pagar_id: string | null
          created_at: string
          created_by: string | null
          data: string
          descricao: string
          id: string
          observacoes: string | null
          origem: string
          os_id: string | null
          pagamento_id: string | null
          realizado: boolean
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria?: string | null
          conta_id?: string | null
          conta_pagar_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          descricao: string
          id?: string
          observacoes?: string | null
          origem?: string
          os_id?: string | null
          pagamento_id?: string | null
          realizado?: boolean
          tipo?: string
          valor?: number
        }
        Update: {
          categoria?: string | null
          conta_id?: string | null
          conta_pagar_id?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string
          id?: string
          observacoes?: string | null
          origem?: string
          os_id?: string | null
          pagamento_id?: string | null
          realizado?: boolean
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "caixa_movimentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "vw_saldo_conta"
            referencedColumns: ["conta_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "vw_saldo_contas"
            referencedColumns: ["conta_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "caixa_movimentos_pagamento_id_fkey"
            columns: ["pagamento_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_cotacoes: {
        Row: {
          atendido_em: string | null
          atendido_por: string | null
          catalogo_id: string
          criado_em: string
          id: string
          itens: NonNullable<Json>
          link_id: string
          nome: string
          origem_hash: string | null
          telefone: string
        }
        ComputedFields: never
        Insert: {
          atendido_em?: string | null
          atendido_por?: string | null
          catalogo_id: string
          criado_em?: string
          id?: string
          itens: NonNullable<Json>
          link_id: string
          nome: string
          origem_hash?: string | null
          telefone: string
        }
        Update: {
          atendido_em?: string | null
          atendido_por?: string | null
          catalogo_id?: string
          criado_em?: string
          id?: string
          itens?: NonNullable<Json>
          link_id?: string
          nome?: string
          origem_hash?: string | null
          telefone?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_cotacoes_atendido_por_fkey"
            columns: ["atendido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_cotacoes_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_cotacoes_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "catalogo_links"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_link_itens: {
        Row: {
          item_id: string
          link_id: string
          ordem: number
        }
        ComputedFields: never
        Insert: {
          item_id: string
          link_id: string
          ordem?: number
        }
        Update: {
          item_id?: string
          link_id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_link_itens_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_link_itens_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "catalogo_links"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_links: {
        Row: {
          acessos: number
          catalogo_id: string
          cliente_id: string | null
          criado_em: string
          criado_por: string | null
          expira_em: string
          id: string
          revogado_em: string | null
          revogado_por: string | null
          titulo: string
          token_hash: string
          ultimo_acesso_em: string | null
        }
        ComputedFields: never
        Insert: {
          acessos?: number
          catalogo_id: string
          cliente_id?: string | null
          criado_em?: string
          criado_por?: string | null
          expira_em: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          titulo: string
          token_hash: string
          ultimo_acesso_em?: string | null
        }
        Update: {
          acessos?: number
          catalogo_id?: string
          cliente_id?: string | null
          criado_em?: string
          criado_por?: string | null
          expira_em?: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          titulo?: string
          token_hash?: string
          ultimo_acesso_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_links_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_links_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_links_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "catalogo_links_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_links_revogado_por_fkey"
            columns: ["revogado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogo_modelos: {
        Row: {
          created_at: string
          familia: string
          id: string
          nome: string
          produto_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          familia: string
          id?: string
          nome: string
          produto_id?: string | null
        }
        Update: {
          created_at?: string
          familia?: string
          id?: string
          nome?: string
          produto_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalogo_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "catalogo_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "catalogo_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogo_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_itens_modelo: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          modelo_id: string
          obrigatorio: boolean
          ordem: number
          titulo: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          modelo_id: string
          obrigatorio?: boolean
          ordem?: number
          titulo: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          modelo_id?: string
          obrigatorio?: boolean
          ordem?: number
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_itens_modelo_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "checklist_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_modelos: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          produto_id: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          produto_id?: string | null
          tipo?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          produto_id?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "checklist_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "checklist_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_modelos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_respostas: {
        Row: {
          checklist_id: string
          created_at: string
          id: string
          item_modelo_id: string | null
          observacao: string | null
          respondido_em: string | null
          respondido_por: string | null
          valor: boolean
        }
        ComputedFields: never
        Insert: {
          checklist_id: string
          created_at?: string
          id?: string
          item_modelo_id?: string | null
          observacao?: string | null
          respondido_em?: string | null
          respondido_por?: string | null
          valor?: boolean
        }
        Update: {
          checklist_id?: string
          created_at?: string
          id?: string
          item_modelo_id?: string | null
          observacao?: string | null
          respondido_em?: string | null
          respondido_por?: string | null
          valor?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "checklist_respostas_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "checklists_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_respostas_item_modelo_id_fkey"
            columns: ["item_modelo_id"]
            isOneToOne: false
            referencedRelation: "checklist_itens_modelo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_respostas_respondido_por_fkey"
            columns: ["respondido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      checklists_os: {
        Row: {
          concluido_em: string | null
          created_at: string
          id: string
          modelo_id: string | null
          os_id: string
          responsavel_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concluido_em?: string | null
          created_at?: string
          id?: string
          modelo_id?: string | null
          os_id: string
          responsavel_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          concluido_em?: string | null
          created_at?: string
          id?: string
          modelo_id?: string | null
          os_id?: string
          responsavel_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklists_os_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "checklist_modelos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "checklists_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "checklists_os_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      cliente_contatos: {
        Row: {
          cargo: string | null
          cliente_id: string
          created_at: string
          email: string | null
          id: string
          nome: string
          principal: boolean
          telefone: string | null
        }
        ComputedFields: never
        Insert: {
          cargo?: string | null
          cliente_id: string
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          principal?: boolean
          telefone?: string | null
        }
        Update: {
          cargo?: string | null
          cliente_id?: string
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          principal?: boolean
          telefone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cliente_contatos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_contatos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      cliente_notas: {
        Row: {
          autor_id: string
          cliente_id: string
          created_at: string
          id: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string
          cliente_id: string
          created_at?: string
          id?: string
          texto: string
        }
        Update: {
          autor_id?: string
          cliente_id?: string
          created_at?: string
          id?: string
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "cliente_notas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cliente_notas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      clientes: {
        Row: {
          ativo: boolean
          bairro: string | null
          cep: string | null
          cidade: string | null
          cpf_cnpj: string | null
          created_at: string
          created_by: string | null
          documento: string | null
          documento_normalizado: string | null
          email: string | null
          email_boleto: string | null
          email_nota_fiscal: string | null
          endereco: string | null
          estado: string | null
          id: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          interno: boolean
          logo_url: string | null
          nome: string
          nome_fantasia: string | null
          observacoes: string | null
          origem: string | null
          pais: string
          possui_inscricao_estadual: string
          razao_social: string | null
          revendedor: boolean
          site: string | null
          status: string
          telefone: string | null
          telefone_2: string | null
          telefone_3: string | null
          telefone_normalizado: string | null
          tipo: Database["public"]["Enums"]["tipo_cliente"]
          tipo_cliente: Database["public"]["Enums"]["tipo_cliente"]
          ultima_interacao: string | null
          updated_at: string
          vendedor_id: string | null
          whatsapp_principal: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          created_by?: string | null
          documento?: string | null
          documento_normalizado?: never
          email?: string | null
          email_boleto?: string | null
          email_nota_fiscal?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          interno?: boolean
          logo_url?: string | null
          nome: string
          nome_fantasia?: string | null
          observacoes?: string | null
          origem?: string | null
          pais?: string
          possui_inscricao_estadual?: string
          razao_social?: string | null
          revendedor?: boolean
          site?: string | null
          status?: string
          telefone?: string | null
          telefone_2?: string | null
          telefone_3?: string | null
          telefone_normalizado?: never
          tipo?: Database["public"]["Enums"]["tipo_cliente"]
          tipo_cliente?: Database["public"]["Enums"]["tipo_cliente"]
          ultima_interacao?: string | null
          updated_at?: string
          vendedor_id?: string | null
          whatsapp_principal?: string | null
        }
        Update: {
          ativo?: boolean
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cpf_cnpj?: string | null
          created_at?: string
          created_by?: string | null
          documento?: string | null
          documento_normalizado?: never
          email?: string | null
          email_boleto?: string | null
          email_nota_fiscal?: string | null
          endereco?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          interno?: boolean
          logo_url?: string | null
          nome?: string
          nome_fantasia?: string | null
          observacoes?: string | null
          origem?: string | null
          pais?: string
          possui_inscricao_estadual?: string
          razao_social?: string | null
          revendedor?: boolean
          site?: string | null
          status?: string
          telefone?: string | null
          telefone_2?: string | null
          telefone_3?: string | null
          telefone_normalizado?: never
          tipo?: Database["public"]["Enums"]["tipo_cliente"]
          tipo_cliente?: Database["public"]["Enums"]["tipo_cliente"]
          ultima_interacao?: string | null
          updated_at?: string
          vendedor_id?: string | null
          whatsapp_principal?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clientes_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissao_regras: {
        Row: {
          ativa: boolean
          observacao: string | null
          pct: number
          updated_at: string
          updated_by: string | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          observacao?: string | null
          pct?: number
          updated_at?: string
          updated_by?: string | null
          usuario_id: string
        }
        Update: {
          ativa?: boolean
          observacao?: string | null
          pct?: number
          updated_at?: string
          updated_by?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comissao_regras_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          base: number
          conta_pagar_id: string | null
          created_at: string
          id: string
          observacao: string | null
          os_id: string
          pago_em: string | null
          pago_por: string | null
          pct: number
          status: string
          usuario_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          base: number
          conta_pagar_id?: string | null
          created_at?: string
          id?: string
          observacao?: string | null
          os_id: string
          pago_em?: string | null
          pago_por?: string | null
          pct: number
          status?: string
          usuario_id: string
          valor: number
        }
        Update: {
          base?: number
          conta_pagar_id?: string | null
          created_at?: string
          id?: string
          observacao?: string | null
          os_id?: string
          pago_em?: string | null
          pago_por?: string | null
          pct?: number
          status?: string
          usuario_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "comissoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "comissoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_fornecedor: {
        Row: {
          codigo_cliente: string | null
          comprador_cnpj: string | null
          comprador_nome: string
          condicao_pagamento: string | null
          created_at: string
          created_by: string | null
          data_operacao: string
          desconto: number
          devolve_compra_id: string | null
          documento: string
          fonte: string | null
          forma_pagamento: string | null
          fornecedor_id: string
          id: string
          observacoes: string | null
          pago: boolean
          retirada_conferida_em: string | null
          retirada_conferida_por: string | null
          retirada_obs: string | null
          tipo: string
          total: number
          total_bruto: number
        }
        ComputedFields: never
        Insert: {
          codigo_cliente?: string | null
          comprador_cnpj?: string | null
          comprador_nome: string
          condicao_pagamento?: string | null
          created_at?: string
          created_by?: string | null
          data_operacao: string
          desconto?: number
          devolve_compra_id?: string | null
          documento: string
          fonte?: string | null
          forma_pagamento?: string | null
          fornecedor_id: string
          id?: string
          observacoes?: string | null
          pago?: boolean
          retirada_conferida_em?: string | null
          retirada_conferida_por?: string | null
          retirada_obs?: string | null
          tipo: string
          total: number
          total_bruto: number
        }
        Update: {
          codigo_cliente?: string | null
          comprador_cnpj?: string | null
          comprador_nome?: string
          condicao_pagamento?: string | null
          created_at?: string
          created_by?: string | null
          data_operacao?: string
          desconto?: number
          devolve_compra_id?: string | null
          documento?: string
          fonte?: string | null
          forma_pagamento?: string | null
          fornecedor_id?: string
          id?: string
          observacoes?: string | null
          pago?: boolean
          retirada_conferida_em?: string | null
          retirada_conferida_por?: string | null
          retirada_obs?: string | null
          tipo?: string
          total?: number
          total_bruto?: number
        }
        Relationships: [
          {
            foreignKeyName: "compras_fornecedor_devolve_compra_id_fkey"
            columns: ["devolve_compra_id"]
            isOneToOne: false
            referencedRelation: "compras_fornecedor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_retirada_conferida_por_fkey"
            columns: ["retirada_conferida_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      compras_fornecedor_itens: {
        Row: {
          codigo: string | null
          compra_id: string
          created_at: string
          desconto_pct: number | null
          descricao: string
          finalidade: string
          id: string
          material_id: string | null
          ordem: number
          preco_lista: number | null
          preco_unitario: number
          quantidade: number
          rende_do_material: number | null
          total: number
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          compra_id: string
          created_at?: string
          desconto_pct?: number | null
          descricao: string
          finalidade: string
          id?: string
          material_id?: string | null
          ordem?: number
          preco_lista?: number | null
          preco_unitario: number
          quantidade: number
          rende_do_material?: number | null
          total: number
          unidade?: string | null
        }
        Update: {
          codigo?: string | null
          compra_id?: string
          created_at?: string
          desconto_pct?: number | null
          descricao?: string
          finalidade?: string
          id?: string
          material_id?: string | null
          ordem?: number
          preco_lista?: number | null
          preco_unitario?: number
          quantidade?: number
          rende_do_material?: number | null
          total?: number
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compras_fornecedor_itens_compra_id_fkey"
            columns: ["compra_id"]
            isOneToOne: false
            referencedRelation: "compras_fornecedor"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compras_fornecedor_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      compromissos_financeiros: {
        Row: {
          ativo: boolean
          categoria: string | null
          created_at: string
          created_by: string | null
          credor: string
          credor_documento: string | null
          cronograma_confirmado: boolean
          descricao: string
          documento_url: string | null
          encerrado_em: string | null
          financeira: string | null
          id: string
          maquina_id: string | null
          numero_contrato: string | null
          observacoes: string | null
          periodicidade: string
          portal_url: string | null
          primeira_parcela: string
          tipo: string
          total_parcelas: number | null
          updated_at: string
          valor_entrada: number
          valor_parcela: number
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          created_by?: string | null
          credor: string
          credor_documento?: string | null
          cronograma_confirmado?: boolean
          descricao: string
          documento_url?: string | null
          encerrado_em?: string | null
          financeira?: string | null
          id?: string
          maquina_id?: string | null
          numero_contrato?: string | null
          observacoes?: string | null
          periodicidade?: string
          portal_url?: string | null
          primeira_parcela: string
          tipo?: string
          total_parcelas?: number | null
          updated_at?: string
          valor_entrada?: number
          valor_parcela: number
          valor_total?: never
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          created_by?: string | null
          credor?: string
          credor_documento?: string | null
          cronograma_confirmado?: boolean
          descricao?: string
          documento_url?: string | null
          encerrado_em?: string | null
          financeira?: string | null
          id?: string
          maquina_id?: string | null
          numero_contrato?: string | null
          observacoes?: string | null
          periodicidade?: string
          portal_url?: string | null
          primeira_parcela?: string
          tipo?: string
          total_parcelas?: number | null
          updated_at?: string
          valor_entrada?: number
          valor_parcela?: number
          valor_total?: never
        }
        Relationships: [
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      config_precificacao_3d: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          custo_admin_padrao: number
          energia_adicional_bandeira: number | null
          energia_cofins_pct: number | null
          energia_consumo_kwh: number | null
          energia_distribuidora: string | null
          energia_icms_pct: number | null
          energia_pis_pct: number | null
          energia_referencia: string | null
          energia_tarifa_com_tributos: number | null
          energia_tarifa_sem_tributos: number | null
          energia_total_fatura: number | null
          id: boolean
          markup_atacado_padrao: number
          markup_padrao: number
          mo_custo_hora_padrao: number
          mo_encargos_pct: number
          mo_horas_mensais: number
          mo_salario_mensal: number | null
          observacao: string | null
          pct_acabamento_padrao: number
          pct_falha_padrao: number
          tarifa_kwh_padrao: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          custo_admin_padrao?: number
          energia_adicional_bandeira?: number | null
          energia_cofins_pct?: number | null
          energia_consumo_kwh?: number | null
          energia_distribuidora?: string | null
          energia_icms_pct?: number | null
          energia_pis_pct?: number | null
          energia_referencia?: string | null
          energia_tarifa_com_tributos?: number | null
          energia_tarifa_sem_tributos?: number | null
          energia_total_fatura?: number | null
          id?: boolean
          markup_atacado_padrao?: number
          markup_padrao?: number
          mo_custo_hora_padrao?: number
          mo_encargos_pct?: number
          mo_horas_mensais?: number
          mo_salario_mensal?: number | null
          observacao?: string | null
          pct_acabamento_padrao?: number
          pct_falha_padrao?: number
          tarifa_kwh_padrao?: number
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          custo_admin_padrao?: number
          energia_adicional_bandeira?: number | null
          energia_cofins_pct?: number | null
          energia_consumo_kwh?: number | null
          energia_distribuidora?: string | null
          energia_icms_pct?: number | null
          energia_pis_pct?: number | null
          energia_referencia?: string | null
          energia_tarifa_com_tributos?: number | null
          energia_tarifa_sem_tributos?: number | null
          energia_total_fatura?: number | null
          id?: boolean
          markup_atacado_padrao?: number
          markup_padrao?: number
          mo_custo_hora_padrao?: number
          mo_encargos_pct?: number
          mo_horas_mensais?: number
          mo_salario_mensal?: number | null
          observacao?: string | null
          pct_acabamento_padrao?: number
          pct_falha_padrao?: number
          tarifa_kwh_padrao?: number
        }
        Relationships: [
          {
            foreignKeyName: "config_precificacao_3d_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      conjuntos_anuncio: {
        Row: {
          ativo: boolean
          campanha_id: string | null
          campanha_nome: string | null
          conjunto_id: string
          created_at: string
          meta_sincronizado_em: string | null
          nome: string
          produto_padrao: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          campanha_id?: string | null
          campanha_nome?: string | null
          conjunto_id: string
          created_at?: string
          meta_sincronizado_em?: string | null
          nome: string
          produto_padrao?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          campanha_id?: string | null
          campanha_nome?: string | null
          conjunto_id?: string
          created_at?: string
          meta_sincronizado_em?: string | null
          nome?: string
          produto_padrao?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      contas_bancarias: {
        Row: {
          agencia: string | null
          ativo: boolean
          banco: string | null
          conta: string | null
          created_at: string
          extrato_conferido_ate: string | null
          id: string
          nome: string
          saldo_inicial: number
          saldo_inicial_data: string
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agencia?: string | null
          ativo?: boolean
          banco?: string | null
          conta?: string | null
          created_at?: string
          extrato_conferido_ate?: string | null
          id?: string
          nome: string
          saldo_inicial?: number
          saldo_inicial_data?: string
          tipo?: string
          updated_at?: string
        }
        Update: {
          agencia?: string | null
          ativo?: boolean
          banco?: string | null
          conta?: string | null
          created_at?: string
          extrato_conferido_ate?: string | null
          id?: string
          nome?: string
          saldo_inicial?: number
          saldo_inicial_data?: string
          tipo?: string
          updated_at?: string
        }
        Relationships: []
      }
      contas_pagar: {
        Row: {
          categoria: string
          compromisso_id: string | null
          comprovante_url: string | null
          created_at: string
          created_by: string | null
          data_pagamento: string | null
          descricao: string
          forma_pagamento: string | null
          fornecedor: string | null
          id: string
          material_id: string | null
          nosso_numero: string | null
          observacoes: string | null
          os_id: string | null
          parcela_numero: number | null
          periodicidade: string | null
          recorrente: boolean
          status: Database["public"]["Enums"]["status_conta_pagar"]
          updated_at: string
          valor: number
          vencimento: string
        }
        ComputedFields: never
        Insert: {
          categoria?: string
          compromisso_id?: string | null
          comprovante_url?: string | null
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          descricao: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          material_id?: string | null
          nosso_numero?: string | null
          observacoes?: string | null
          os_id?: string | null
          parcela_numero?: number | null
          periodicidade?: string | null
          recorrente?: boolean
          status?: Database["public"]["Enums"]["status_conta_pagar"]
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Update: {
          categoria?: string
          compromisso_id?: string | null
          comprovante_url?: string | null
          created_at?: string
          created_by?: string | null
          data_pagamento?: string | null
          descricao?: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          material_id?: string | null
          nosso_numero?: string | null
          observacoes?: string | null
          os_id?: string | null
          parcela_numero?: number | null
          periodicidade?: string | null
          recorrente?: boolean
          status?: Database["public"]["Enums"]["status_conta_pagar"]
          updated_at?: string
          valor?: number
          vencimento?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_compromisso_id_fkey"
            columns: ["compromisso_id"]
            isOneToOne: false
            referencedRelation: "compromissos_financeiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_compromisso_id_fkey"
            columns: ["compromisso_id"]
            isOneToOne: false
            referencedRelation: "vw_compromissos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_compromisso_id_fkey"
            columns: ["compromisso_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["compromisso_id"]
          },
          {
            foreignKeyName: "contas_pagar_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_pagar_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      contas_pagar_anexos: {
        Row: {
          caminho: string
          conta_pagar_id: string
          enviado_em: string
          enviado_por: string | null
          enviado_por_nome: string | null
          id: string
          mime: string
          nome_arquivo: string
          tamanho_bytes: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          conta_pagar_id: string
          enviado_em?: string
          enviado_por?: string | null
          enviado_por_nome?: string | null
          id?: string
          mime: string
          nome_arquivo: string
          tamanho_bytes: number
          tipo: string
        }
        Update: {
          caminho?: string
          conta_pagar_id?: string
          enviado_em?: string
          enviado_por?: string | null
          enviado_por_nome?: string | null
          id?: string
          mime?: string
          nome_arquivo?: string
          tamanho_bytes?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "contas_pagar_anexos_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
        ]
      }
      contas_pagar_historico: {
        Row: {
          conta_pagar_id: string
          data_pagamento: string | null
          detalhes: NonNullable<Json>
          evento: string
          id: string
          motivo: string | null
          ocorrido_em: string
          usuario_id: string | null
          usuario_nome: string | null
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          conta_pagar_id: string
          data_pagamento?: string | null
          detalhes?: NonNullable<Json>
          evento: string
          id?: string
          motivo?: string | null
          ocorrido_em?: string
          usuario_id?: string | null
          usuario_nome?: string | null
          valor?: number | null
        }
        Update: {
          conta_pagar_id?: string
          data_pagamento?: string | null
          detalhes?: NonNullable<Json>
          evento?: string
          id?: string
          motivo?: string | null
          ocorrido_em?: string
          usuario_id?: string | null
          usuario_nome?: string | null
          valor?: number | null
        }
        Relationships: []
      }
      contas_receber: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          orcamento_id: string | null
          os_id: string | null
          status: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          orcamento_id?: string | null
          os_id?: string | null
          status?: string
          valor_total: number
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          orcamento_id?: string | null
          os_id?: string | null
          status?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "contas_receber_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "contas_receber_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      correcoes_de_extrato: {
        Row: {
          acao: string
          antes: Json | null
          criado_em: string
          depois: Json | null
          id: number
          lote: string
          motivo: string
          registro_id: string
          tabela: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          criado_em?: string
          depois?: Json | null
          id?: never
          lote: string
          motivo: string
          registro_id: string
          tabela: string
        }
        Update: {
          acao?: string
          antes?: Json | null
          criado_em?: string
          depois?: Json | null
          id?: never
          lote?: string
          motivo?: string
          registro_id?: string
          tabela?: string
        }
        Relationships: []
      }
      custo_em_texto_guardado: {
        Row: {
          atualizado_em_original: string | null
          coluna: string
          guardado_em: string
          id: string
          lote: string
          novo_json: Json | null
          novo_texto: string | null
          original_json: Json | null
          original_texto: string | null
          registro_id: string
          rotulo: string | null
          tabela: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em_original?: string | null
          coluna: string
          guardado_em?: string
          id?: string
          lote: string
          novo_json?: Json | null
          novo_texto?: string | null
          original_json?: Json | null
          original_texto?: string | null
          registro_id: string
          rotulo?: string | null
          tabela: string
        }
        Update: {
          atualizado_em_original?: string | null
          coluna?: string
          guardado_em?: string
          id?: string
          lote?: string
          novo_json?: Json | null
          novo_texto?: string | null
          original_json?: Json | null
          original_texto?: string | null
          registro_id?: string
          rotulo?: string | null
          tabela?: string
        }
        Relationships: []
      }
      custos_mao_de_obra: {
        Row: {
          ativo: boolean
          created_at: string
          custo_hora: number
          encargos_pct: number
          funcao: string
          horas_mensais: number | null
          id: string
          observacoes: string | null
          salario_mensal: number | null
          setor: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          custo_hora?: number
          encargos_pct?: number
          funcao: string
          horas_mensais?: number | null
          id?: string
          observacoes?: string | null
          salario_mensal?: number | null
          setor?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          custo_hora?: number
          encargos_pct?: number
          funcao?: string
          horas_mensais?: number | null
          id?: string
          observacoes?: string | null
          salario_mensal?: number | null
          setor?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      custos_operacionais_os: {
        Row: {
          categoria: string
          created_at: string
          data: string
          id: string
          origem: string
          os_id: string
          os_item_id: string | null
          quantidade: number
          tarefa_id: string | null
          total: number | null
          usuario_id: string | null
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          data?: string
          id?: string
          origem: string
          os_id: string
          os_item_id?: string | null
          quantidade?: number
          tarefa_id?: string | null
          total?: never
          usuario_id?: string | null
          valor_unitario?: number
        }
        Update: {
          categoria?: string
          created_at?: string
          data?: string
          id?: string
          origem?: string
          os_id?: string
          os_item_id?: string | null
          quantidade?: number
          tarefa_id?: string | null
          total?: never
          usuario_id?: string | null
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custos_operacionais_os_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      custos_tabela: {
        Row: {
          ativo: boolean
          atualizado_por: string | null
          categoria: string
          codigo: string
          confirmado_em: string | null
          confirmado_por: string | null
          created_at: string
          descricao: string
          id: string
          observacao: string | null
          unidade: string
          updated_at: string
          valor: number | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_por?: string | null
          categoria?: string
          codigo: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          descricao: string
          id?: string
          observacao?: string | null
          unidade?: string
          updated_at?: string
          valor?: number | null
        }
        Update: {
          ativo?: boolean
          atualizado_por?: string | null
          categoria?: string
          codigo?: string
          confirmado_em?: string | null
          confirmado_por?: string | null
          created_at?: string
          descricao?: string
          id?: string
          observacao?: string | null
          unidade?: string
          updated_at?: string
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "custos_tabela_confirmado_por_fkey"
            columns: ["confirmado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      custos_tabela_historico: {
        Row: {
          alterado_por: string | null
          codigo: string
          created_at: string
          custo_id: string
          id: string
          valor_anterior: number | null
          valor_novo: number | null
        }
        ComputedFields: never
        Insert: {
          alterado_por?: string | null
          codigo: string
          created_at?: string
          custo_id: string
          id?: string
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Update: {
          alterado_por?: string | null
          codigo?: string
          created_at?: string
          custo_id?: string
          id?: string
          valor_anterior?: number | null
          valor_novo?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "custos_tabela_historico_custo_id_fkey"
            columns: ["custo_id"]
            isOneToOne: false
            referencedRelation: "custos_tabela"
            referencedColumns: ["id"]
          },
        ]
      }
      decisoes_pendentes: {
        Row: {
          chave: string
          criada_em: string
          detalhe: string
          resolvida_em: string | null
          resolvida_por: string | null
          resposta: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          criada_em?: string
          detalhe: string
          resolvida_em?: string | null
          resolvida_por?: string | null
          resposta?: string | null
          titulo: string
        }
        Update: {
          chave?: string
          criada_em?: string
          detalhe?: string
          resolvida_em?: string | null
          resolvida_por?: string | null
          resposta?: string | null
          titulo?: string
        }
        Relationships: []
      }
      documentos_enviados: {
        Row: {
          canal: string
          conversa_id: string | null
          documento_id: string | null
          enviado_em: string
          enviado_por: string | null
          id: string
          mensagem_id: string | null
          referencia_id: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          canal: string
          conversa_id?: string | null
          documento_id?: string | null
          enviado_em?: string
          enviado_por?: string | null
          id?: string
          mensagem_id?: string | null
          referencia_id: string
          tipo: string
        }
        Update: {
          canal?: string
          conversa_id?: string | null
          documento_id?: string | null
          enviado_em?: string
          enviado_por?: string | null
          id?: string
          mensagem_id?: string | null
          referencia_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentos_enviados_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "documentos_enviados_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "documentos_enviados_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_enviados_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos_gerados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_enviados_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_enviados_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos_gerados: {
        Row: {
          caminho: string
          created_at: string
          gerado_por: string | null
          id: string
          numero: number | null
          referencia_id: string
          tamanho_bytes: number | null
          tipo: string
          variante: string
        }
        ComputedFields: never
        Insert: {
          caminho: string
          created_at?: string
          gerado_por?: string | null
          id?: string
          numero?: number | null
          referencia_id: string
          tamanho_bytes?: number | null
          tipo: string
          variante?: string
        }
        Update: {
          caminho?: string
          created_at?: string
          gerado_por?: string | null
          id?: string
          numero?: number | null
          referencia_id?: string
          tamanho_bytes?: number | null
          tipo?: string
          variante?: string
        }
        Relationships: []
      }
      empresa_config: {
        Row: {
          atualizado_por: string | null
          bairro: string | null
          cep: string | null
          cidade: string | null
          cnpj: string | null
          condicoes_gerais: string | null
          cor_primaria: string | null
          email: string | null
          endereco: string | null
          estado: string | null
          id: boolean
          inscricao_estadual: string | null
          logo_path: string | null
          nome: string
          pix_chave: string | null
          pix_tipo: string | null
          razao_social: string | null
          site: string | null
          slogan: string | null
          telefones: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atualizado_por?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          condicoes_gerais?: string | null
          cor_primaria?: string | null
          email?: string | null
          endereco?: string | null
          estado?: string | null
          id?: boolean
          inscricao_estadual?: string | null
          logo_path?: string | null
          nome?: string
          pix_chave?: string | null
          pix_tipo?: string | null
          razao_social?: string | null
          site?: string | null
          slogan?: string | null
          telefones?: string | null
          updated_at?: string
        }
        Update: {
          atualizado_por?: string | null
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          cnpj?: string | null
          condicoes_gerais?: string | null
          cor_primaria?: string | null
          email?: string | null
          endereco?: string | null
          estado?: string | null
          id?: boolean
          inscricao_estadual?: string | null
          logo_path?: string | null
          nome?: string
          pix_chave?: string | null
          pix_tipo?: string | null
          razao_social?: string | null
          site?: string | null
          slogan?: string | null
          telefones?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      entregas_instalacoes: {
        Row: {
          assinatura: NonNullable<Json>
          checklist: NonNullable<Json>
          comprovante: NonNullable<Json>
          created_at: string
          data_agendada: string | null
          data_realizada: string | null
          endereco: string | null
          fotos: NonNullable<Json>
          id: string
          instalador_id: string | null
          janela_fim: string | null
          janela_inicio: string | null
          observacoes: string | null
          ocorrencia: string | null
          os_id: string
          os_item_id: string | null
          responsavel_id: string | null
          rota: NonNullable<Json>
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          assinatura?: NonNullable<Json>
          checklist?: NonNullable<Json>
          comprovante?: NonNullable<Json>
          created_at?: string
          data_agendada?: string | null
          data_realizada?: string | null
          endereco?: string | null
          fotos?: NonNullable<Json>
          id?: string
          instalador_id?: string | null
          janela_fim?: string | null
          janela_inicio?: string | null
          observacoes?: string | null
          ocorrencia?: string | null
          os_id: string
          os_item_id?: string | null
          responsavel_id?: string | null
          rota?: NonNullable<Json>
          status?: string
          tipo?: string
        }
        Update: {
          assinatura?: NonNullable<Json>
          checklist?: NonNullable<Json>
          comprovante?: NonNullable<Json>
          created_at?: string
          data_agendada?: string | null
          data_realizada?: string | null
          endereco?: string | null
          fotos?: NonNullable<Json>
          id?: string
          instalador_id?: string | null
          janela_fim?: string | null
          janela_inicio?: string | null
          observacoes?: string | null
          ocorrencia?: string | null
          os_id?: string
          os_item_id?: string | null
          responsavel_id?: string | null
          rota?: NonNullable<Json>
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "entregas_instalacoes_instalador_id_fkey"
            columns: ["instalador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entregas_instalacoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_inventarios: {
        Row: {
          created_at: string
          id: string
          lote_id: string | null
          material_id: string
          motivo: string
          quantidade_anterior: number
          quantidade_nova: number
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lote_id?: string | null
          material_id: string
          motivo: string
          quantidade_anterior: number
          quantidade_nova: number
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lote_id?: string | null
          material_id?: string
          motivo?: string
          quantidade_anterior?: number
          quantidade_nova?: number
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_inventarios_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "material_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_inventarios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_inventarios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_inventarios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_inventarios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "estoque_inventarios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      estoque_reservas: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          liberada_em: string | null
          liberada_motivo: string | null
          lote_id: string | null
          material_id: string
          os_id: string
          os_item_id: string | null
          quantidade: number
          quantidade_baixada: number
          status: string
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          liberada_em?: string | null
          liberada_motivo?: string | null
          lote_id?: string | null
          material_id: string
          os_id: string
          os_item_id?: string | null
          quantidade: number
          quantidade_baixada?: number
          status?: string
          tarefa_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          liberada_em?: string | null
          liberada_motivo?: string | null
          lote_id?: string | null
          material_id?: string
          os_id?: string
          os_item_id?: string | null
          quantidade?: number
          quantidade_baixada?: number
          status?: string
          tarefa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "estoque_reservas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "material_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "estoque_reservas_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      eventos_negocio: {
        Row: {
          cliente_id: string | null
          created_at: string
          dados_anteriores: Json | null
          dados_posteriores: Json | null
          descricao: string | null
          entidade: string
          entidade_id: string
          id: string
          origem: string
          os_id: string | null
          tipo: string
          titulo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_posteriores?: Json | null
          descricao?: string | null
          entidade: string
          entidade_id: string
          id?: string
          origem?: string
          os_id?: string | null
          tipo: string
          titulo: string
          usuario_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          dados_anteriores?: Json | null
          dados_posteriores?: Json | null
          descricao?: string | null
          entidade?: string
          entidade_id?: string
          id?: string
          origem?: string
          os_id?: string | null
          tipo?: string
          titulo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eventos_negocio_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      faturas_consumo: {
        Row: {
          bandeira_taxas: number | null
          competencia: string
          consumo: number | null
          conta_pagar_id: string
          corrigida_em: string | null
          corrigida_por: string | null
          iluminacao_publica: number | null
          lancada_em: string
          lancada_por: string | null
          numero_nf: string | null
          unidade_id: string
        }
        ComputedFields: never
        Insert: {
          bandeira_taxas?: number | null
          competencia: string
          consumo?: number | null
          conta_pagar_id: string
          corrigida_em?: string | null
          corrigida_por?: string | null
          iluminacao_publica?: number | null
          lancada_em?: string
          lancada_por?: string | null
          numero_nf?: string | null
          unidade_id: string
        }
        Update: {
          bandeira_taxas?: number | null
          competencia?: string
          consumo?: number | null
          conta_pagar_id?: string
          corrigida_em?: string | null
          corrigida_por?: string | null
          iluminacao_publica?: number | null
          lancada_em?: string
          lancada_por?: string | null
          numero_nf?: string | null
          unidade_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "faturas_consumo_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: true
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "faturas_consumo_unidade_id_fkey"
            columns: ["unidade_id"]
            isOneToOne: false
            referencedRelation: "unidades_consumo"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_catalogos: {
        Row: {
          arquivo_fotos: string | null
          arquivo_origem: string | null
          ativo: boolean
          created_at: string
          criado_por: string | null
          edicao: string | null
          fornecedor_id: string
          id: string
          importado_em: string | null
          sincronizado_em: string | null
          titulo: string
          updated_at: string
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_fotos?: string | null
          arquivo_origem?: string | null
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          edicao?: string | null
          fornecedor_id: string
          id?: string
          importado_em?: string | null
          sincronizado_em?: string | null
          titulo: string
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          arquivo_fotos?: string | null
          arquivo_origem?: string | null
          ativo?: boolean
          created_at?: string
          criado_por?: string | null
          edicao?: string | null
          fornecedor_id?: string
          id?: string
          importado_em?: string | null
          sincronizado_em?: string | null
          titulo?: string
          updated_at?: string
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_catalogos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_catalogos_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_fotos: {
        Row: {
          altura: number | null
          bytes: number | null
          caminho: string
          catalogo_id: string
          codigo_fornecedor: string | null
          created_at: string
          criado_por: string | null
          id: string
          largura: number | null
          legenda: string | null
          origem: string
          pagina: number | null
        }
        ComputedFields: never
        Insert: {
          altura?: number | null
          bytes?: number | null
          caminho: string
          catalogo_id: string
          codigo_fornecedor?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          largura?: number | null
          legenda?: string | null
          origem?: string
          pagina?: number | null
        }
        Update: {
          altura?: number | null
          bytes?: number | null
          caminho?: string
          catalogo_id?: string
          codigo_fornecedor?: string | null
          created_at?: string
          criado_por?: string | null
          id?: string
          largura?: number | null
          legenda?: string | null
          origem?: string
          pagina?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_fotos_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_fotos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_importacoes: {
        Row: {
          arquivo: string | null
          catalogo_id: string
          desceram: number
          edicao: string | null
          feito_em: string
          feito_por: string | null
          id: string
          iguais: number
          notas: NonNullable<Json>
          novos: number
          outras_mudancas: number
          sairam: number
          subiram: number
          tipo: string
          voltaram: number
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          catalogo_id: string
          desceram?: number
          edicao?: string | null
          feito_em?: string
          feito_por?: string | null
          id?: string
          iguais?: number
          notas?: NonNullable<Json>
          novos?: number
          outras_mudancas?: number
          sairam?: number
          subiram?: number
          tipo: string
          voltaram?: number
        }
        Update: {
          arquivo?: string | null
          catalogo_id?: string
          desceram?: number
          edicao?: string | null
          feito_em?: string
          feito_por?: string | null
          id?: string
          iguais?: number
          notas?: NonNullable<Json>
          novos?: number
          outras_mudancas?: number
          sairam?: number
          subiram?: number
          tipo?: string
          voltaram?: number
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_importacoes_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_importacoes_feito_por_fkey"
            columns: ["feito_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_item_custos: {
        Row: {
          adicional_por_cor: number | null
          atualizado_em: string
          custo: number
          edicao: string | null
          item_id: string
          modalidade: string
        }
        ComputedFields: never
        Insert: {
          adicional_por_cor?: number | null
          atualizado_em?: string
          custo: number
          edicao?: string | null
          item_id: string
          modalidade: string
        }
        Update: {
          adicional_por_cor?: number | null
          atualizado_em?: string
          custo?: number
          edicao?: string | null
          item_id?: string
          modalidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_item_custos_modalidade_fk"
            columns: ["item_id", "modalidade"]
            isOneToOne: true
            referencedRelation: "fornecedor_item_modalidades"
            referencedColumns: ["item_id", "modalidade"]
          },
        ]
      }
      fornecedor_item_custos_historico: {
        Row: {
          alterado_em: string
          alterado_por: string | null
          custo_anterior: number | null
          custo_novo: number | null
          edicao: string | null
          id: number
          importacao_id: string | null
          item_id: string
          modalidade: string
        }
        ComputedFields: never
        Insert: {
          alterado_em?: string
          alterado_por?: string | null
          custo_anterior?: number | null
          custo_novo?: number | null
          edicao?: string | null
          id?: never
          importacao_id?: string | null
          item_id: string
          modalidade: string
        }
        Update: {
          alterado_em?: string
          alterado_por?: string | null
          custo_anterior?: number | null
          custo_novo?: number | null
          edicao?: string | null
          id?: never
          importacao_id?: string | null
          item_id?: string
          modalidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_item_custos_historico_alterado_por_fkey"
            columns: ["alterado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_item_custos_historico_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_importacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_item_custos_historico_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_item_modalidades: {
        Row: {
          faixa: string | null
          faixa_max: number | null
          item_id: string
          modalidade: string
          multiplo: number | null
          posicao: number
          quantidade_minima: number | null
          rotulo_inferido: boolean
        }
        ComputedFields: never
        Insert: {
          faixa?: string | null
          faixa_max?: number | null
          item_id: string
          modalidade: string
          multiplo?: number | null
          posicao?: number
          quantidade_minima?: number | null
          rotulo_inferido?: boolean
        }
        Update: {
          faixa?: string | null
          faixa_max?: number | null
          item_id?: string
          modalidade?: string
          multiplo?: number | null
          posicao?: number
          quantidade_minima?: number | null
          rotulo_inferido?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_item_modalidades_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_itens"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_itens: {
        Row: {
          catalogo_id: string
          codigo_bex: string
          codigo_fornecedor: string
          created_at: string
          descricao: string
          dimensoes: string | null
          duvida: string | null
          e_embalagem: boolean
          em_duvida: boolean
          embalagem: string | null
          especificacao: string | null
          fora_desde: string | null
          foto_conferir: boolean
          foto_id: string | null
          id: string
          linha: number | null
          multiplo: number | null
          nome: string
          observacao: string | null
          ordem: number
          pagina: number | null
          quantidade_minima: number | null
          quantidade_minima_gravada: number | null
          secao_id: string | null
          situacao: string
          tem_foto: boolean | null
          unidade_preco: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          catalogo_id: string
          codigo_bex?: string
          codigo_fornecedor: string
          created_at?: string
          descricao: string
          dimensoes?: string | null
          duvida?: string | null
          e_embalagem?: boolean
          em_duvida?: boolean
          embalagem?: string | null
          especificacao?: string | null
          fora_desde?: string | null
          foto_conferir?: boolean
          foto_id?: string | null
          id?: string
          linha?: number | null
          multiplo?: number | null
          nome: string
          observacao?: string | null
          ordem?: number
          pagina?: number | null
          quantidade_minima?: number | null
          quantidade_minima_gravada?: number | null
          secao_id?: string | null
          situacao?: string
          tem_foto?: never
          unidade_preco?: string
          updated_at?: string
        }
        Update: {
          catalogo_id?: string
          codigo_bex?: string
          codigo_fornecedor?: string
          created_at?: string
          descricao?: string
          dimensoes?: string | null
          duvida?: string | null
          e_embalagem?: boolean
          em_duvida?: boolean
          embalagem?: string | null
          especificacao?: string | null
          fora_desde?: string | null
          foto_conferir?: boolean
          foto_id?: string | null
          id?: string
          linha?: number | null
          multiplo?: number | null
          nome?: string
          observacao?: string | null
          ordem?: number
          pagina?: number | null
          quantidade_minima?: number | null
          quantidade_minima_gravada?: number | null
          secao_id?: string | null
          situacao?: string
          tem_foto?: never
          unidade_preco?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_itens_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_itens_foto_fk"
            columns: ["foto_id", "catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_fotos"
            referencedColumns: ["id", "catalogo_id"]
          },
          {
            foreignKeyName: "fornecedor_itens_secao_fk"
            columns: ["secao_id", "catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_secoes"
            referencedColumns: ["id", "catalogo_id"]
          },
        ]
      }
      fornecedor_regras_venda: {
        Row: {
          arredondamento: number | null
          atualizado_em: string
          atualizado_por: string | null
          catalogo_id: string
          frete_por_peca: number | null
          id: string
          item_id: string | null
          margem_pct: number | null
          precos_fixos: Json | null
          secao_id: string | null
        }
        ComputedFields: never
        Insert: {
          arredondamento?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          catalogo_id: string
          frete_por_peca?: number | null
          id?: string
          item_id?: string | null
          margem_pct?: number | null
          precos_fixos?: Json | null
          secao_id?: string | null
        }
        Update: {
          arredondamento?: number | null
          atualizado_em?: string
          atualizado_por?: string | null
          catalogo_id?: string
          frete_por_peca?: number | null
          id?: string
          item_id?: string | null
          margem_pct?: number | null
          precos_fixos?: Json | null
          secao_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_regras_item_fk"
            columns: ["item_id", "catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_itens"
            referencedColumns: ["id", "catalogo_id"]
          },
          {
            foreignKeyName: "fornecedor_regras_secao_fk"
            columns: ["secao_id", "catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_secoes"
            referencedColumns: ["id", "catalogo_id"]
          },
          {
            foreignKeyName: "fornecedor_regras_venda_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fornecedor_regras_venda_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedor_secoes: {
        Row: {
          catalogo_id: string
          categoria: string | null
          created_at: string
          especificacao: string | null
          id: string
          ordem: number
          pagina_final: number | null
          pagina_inicial: number | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          catalogo_id: string
          categoria?: string | null
          created_at?: string
          especificacao?: string | null
          id?: string
          ordem: number
          pagina_final?: number | null
          pagina_inicial?: number | null
          titulo: string
          updated_at?: string
        }
        Update: {
          catalogo_id?: string
          categoria?: string | null
          created_at?: string
          especificacao?: string | null
          id?: string
          ordem?: number
          pagina_final?: number | null
          pagina_inicial?: number | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedor_secoes_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "fornecedor_catalogos"
            referencedColumns: ["id"]
          },
        ]
      }
      fornecedores: {
        Row: {
          ativo: boolean
          categorias: string[]
          cnpj: string | null
          created_at: string
          criado_por: string | null
          email: string | null
          endereco: string | null
          id: string
          nome: string
          observacoes: string | null
          razao_social: string | null
          site: string | null
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categorias?: string[]
          cnpj?: string | null
          created_at?: string
          criado_por?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          razao_social?: string | null
          site?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categorias?: string[]
          cnpj?: string | null
          created_at?: string
          criado_por?: string | null
          email?: string | null
          endereco?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          razao_social?: string | null
          site?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fornecedores_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      item_os_custos: {
        Row: {
          custo_unitario: number
          item_os_id: string
          updated_at: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          custo_unitario?: number
          item_os_id: string
          updated_at?: string
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          custo_unitario?: number
          item_os_id?: string
          updated_at?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_os_custos_item_os_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: true
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_os_custos_item_os_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: true
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_os_custos_item_os_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: true
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "item_os_custos_item_os_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: true
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_os: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string
          custo_unitario: number
          custos_previstos: NonNullable<Json>
          descricao: string
          especificacoes: NonNullable<Json>
          id: string
          largura: number | null
          margem_prevista: number | null
          orcamento_item_id: string | null
          ordem: number
          os_id: string
          parametros: NonNullable<Json>
          planejamento: NonNullable<Json>
          precisa_entrega: boolean
          precisa_instalacao: boolean
          preco_m2: number | null
          preco_snapshot: number | null
          produto_id: string | null
          produto_snapshot: NonNullable<Json>
          quantidade: number
          requer_qualidade: boolean
          unidade: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: never
          area_minima?: number | null
          area_total?: never
          area_unitaria?: never
          arquivo_id?: string | null
          created_at?: string
          custo_unitario?: number
          custos_previstos?: NonNullable<Json>
          descricao: string
          especificacoes?: NonNullable<Json>
          id?: string
          largura?: number | null
          margem_prevista?: number | null
          orcamento_item_id?: string | null
          ordem?: number
          os_id: string
          parametros?: NonNullable<Json>
          planejamento?: NonNullable<Json>
          precisa_entrega?: boolean
          precisa_instalacao?: boolean
          preco_m2?: number | null
          preco_snapshot?: number | null
          produto_id?: string | null
          produto_snapshot?: NonNullable<Json>
          quantidade?: number
          requer_qualidade?: boolean
          unidade?: string
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: never
          area_minima?: number | null
          area_total?: never
          area_unitaria?: never
          arquivo_id?: string | null
          created_at?: string
          custo_unitario?: number
          custos_previstos?: NonNullable<Json>
          descricao?: string
          especificacoes?: NonNullable<Json>
          id?: string
          largura?: number | null
          margem_prevista?: number | null
          orcamento_item_id?: string | null
          ordem?: number
          os_id?: string
          parametros?: NonNullable<Json>
          planejamento?: NonNullable<Json>
          precisa_entrega?: boolean
          precisa_instalacao?: boolean
          preco_m2?: number | null
          preco_snapshot?: number | null
          produto_id?: string | null
          produto_snapshot?: NonNullable<Json>
          quantidade?: number
          requer_qualidade?: boolean
          unidade?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "itens_os_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          campanha: string | null
          cliente_id: string | null
          conversa_id: string | null
          convertido_em: string | null
          created_at: string
          created_by: string | null
          documento: string | null
          email: string | null
          empresa: string | null
          etapa: string
          id: string
          interesse: string | null
          motivo_perda: string | null
          nome: string
          observacoes: string | null
          origem: string
          proxima_acao: string | null
          proxima_acao_em: string | null
          responsavel_id: string | null
          status: string
          telefone: string | null
          telefone_normalizado: string | null
          telefone_original: string | null
          temporario: boolean
          tipo: string | null
          tipo_definido_em: string | null
          tipo_origem: string | null
          updated_at: string
          valor_potencial: number | null
        }
        ComputedFields: never
        Insert: {
          campanha?: string | null
          cliente_id?: string | null
          conversa_id?: string | null
          convertido_em?: string | null
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          empresa?: string | null
          etapa?: string
          id?: string
          interesse?: string | null
          motivo_perda?: string | null
          nome: string
          observacoes?: string | null
          origem?: string
          proxima_acao?: string | null
          proxima_acao_em?: string | null
          responsavel_id?: string | null
          status?: string
          telefone?: string | null
          telefone_normalizado?: never
          telefone_original?: string | null
          temporario?: boolean
          tipo?: string | null
          tipo_definido_em?: string | null
          tipo_origem?: string | null
          updated_at?: string
          valor_potencial?: number | null
        }
        Update: {
          campanha?: string | null
          cliente_id?: string | null
          conversa_id?: string | null
          convertido_em?: string | null
          created_at?: string
          created_by?: string | null
          documento?: string | null
          email?: string | null
          empresa?: string | null
          etapa?: string
          id?: string
          interesse?: string | null
          motivo_perda?: string | null
          nome?: string
          observacoes?: string | null
          origem?: string
          proxima_acao?: string | null
          proxima_acao_em?: string | null
          responsavel_id?: string | null
          status?: string
          telefone?: string | null
          telefone_normalizado?: never
          telefone_original?: string | null
          temporario?: boolean
          tipo?: string | null
          tipo_definido_em?: string | null
          tipo_origem?: string | null
          updated_at?: string
          valor_potencial?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "leads_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "leads_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "leads_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      logs_auditoria: {
        Row: {
          acao: string
          created_at: string
          detalhes: Json | null
          entidade: string
          entidade_id: string | null
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          created_at?: string
          detalhes?: Json | null
          entidade: string
          entidade_id?: string | null
          id?: string
          usuario_id?: string | null
        }
        Update: {
          acao?: string
          created_at?: string
          detalhes?: Json | null
          entidade?: string
          entidade_id?: string | null
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "logs_auditoria_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      manutencoes: {
        Row: {
          abertura: string
          conta_pagar_id: string | null
          created_at: string
          created_by: string | null
          custo: number
          custo_previsto: number
          custo_real: number
          data_conclusao: string | null
          data_inicio: string | null
          data_programada: string | null
          descricao: string | null
          fim_previsto: string | null
          fim_real: string | null
          horas_paradas: number
          horimetro: number | null
          id: string
          inicio_previsto: string | null
          inicio_real: string | null
          maquina_id: string
          motivo: string | null
          observacoes: string | null
          pecas: NonNullable<Json>
          recorrencia: NonNullable<Json>
          responsavel_id: string | null
          status: string
          tecnico_id: string | null
          tipo: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          abertura?: string
          conta_pagar_id?: string | null
          created_at?: string
          created_by?: string | null
          custo?: number
          custo_previsto?: number
          custo_real?: number
          data_conclusao?: string | null
          data_inicio?: string | null
          data_programada?: string | null
          descricao?: string | null
          fim_previsto?: string | null
          fim_real?: string | null
          horas_paradas?: number
          horimetro?: number | null
          id?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          maquina_id: string
          motivo?: string | null
          observacoes?: string | null
          pecas?: NonNullable<Json>
          recorrencia?: NonNullable<Json>
          responsavel_id?: string | null
          status?: string
          tecnico_id?: string | null
          tipo?: string
          titulo: string
          updated_at?: string
        }
        Update: {
          abertura?: string
          conta_pagar_id?: string | null
          created_at?: string
          created_by?: string | null
          custo?: number
          custo_previsto?: number
          custo_real?: number
          data_conclusao?: string | null
          data_inicio?: string | null
          data_programada?: string | null
          descricao?: string | null
          fim_previsto?: string | null
          fim_real?: string | null
          horas_paradas?: number
          horimetro?: number | null
          id?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          maquina_id?: string
          motivo?: string | null
          observacoes?: string | null
          pecas?: NonNullable<Json>
          recorrencia?: NonNullable<Json>
          responsavel_id?: string | null
          status?: string
          tecnico_id?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manutencoes_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "manutencoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manutencoes_tecnico_id_fkey"
            columns: ["tecnico_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      maquina_compatibilidades: {
        Row: {
          ativo: boolean
          maquina_id: string
          minutos_limpeza: number
          minutos_setup: number
          produto_id: string
          tipo_operacao: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          maquina_id: string
          minutos_limpeza?: number
          minutos_setup?: number
          produto_id: string
          tipo_operacao: string
        }
        Update: {
          ativo?: boolean
          maquina_id?: string
          minutos_limpeza?: number
          minutos_setup?: number
          produto_id?: string
          tipo_operacao?: string
        }
        Relationships: [
          {
            foreignKeyName: "maquina_compatibilidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquina_compatibilidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas: {
        Row: {
          alimentacao: string | null
          ativa: boolean
          avanco_m: number
          base_cobranca: string
          comprimento_util_m: number | null
          created_at: string
          custo_hora: number
          data_aquisicao: string | null
          disponibilidade_pct: number
          especificacoes: NonNullable<Json>
          especificacoes_comerciais: NonNullable<Json>
          fabricante: string | null
          forma_aquisicao: string
          horas_produtivas_mensais: number | null
          id: string
          imagem_url: string | null
          largura_util_m: number | null
          margem_lateral_m: number
          modelo: string | null
          nome: string
          numero_serie: string | null
          potencia_kw: number
          setor: string | null
          setup_min: number
          tempo_minimo_min: number
          tipo: string | null
          updated_at: string
          valor_aquisicao: number | null
          valor_residual: number | null
          velocidade_calculo_m2_h: number | null
          velocidade_calculo_texto: string | null
          velocidade_m2_h: number
          velocidade_mm_s: number | null
          vida_util_horas: number | null
        }
        ComputedFields: never
        Insert: {
          alimentacao?: string | null
          ativa?: boolean
          avanco_m?: number
          base_cobranca?: string
          comprimento_util_m?: number | null
          created_at?: string
          custo_hora?: number
          data_aquisicao?: string | null
          disponibilidade_pct?: number
          especificacoes?: NonNullable<Json>
          especificacoes_comerciais?: NonNullable<Json>
          fabricante?: string | null
          forma_aquisicao?: string
          horas_produtivas_mensais?: number | null
          id?: string
          imagem_url?: string | null
          largura_util_m?: number | null
          margem_lateral_m?: number
          modelo?: string | null
          nome: string
          numero_serie?: string | null
          potencia_kw?: number
          setor?: string | null
          setup_min?: number
          tempo_minimo_min?: number
          tipo?: string | null
          updated_at?: string
          valor_aquisicao?: number | null
          valor_residual?: number | null
          velocidade_calculo_m2_h?: number | null
          velocidade_calculo_texto?: string | null
          velocidade_m2_h?: number
          velocidade_mm_s?: number | null
          vida_util_horas?: number | null
        }
        Update: {
          alimentacao?: string | null
          ativa?: boolean
          avanco_m?: number
          base_cobranca?: string
          comprimento_util_m?: number | null
          created_at?: string
          custo_hora?: number
          data_aquisicao?: string | null
          disponibilidade_pct?: number
          especificacoes?: NonNullable<Json>
          especificacoes_comerciais?: NonNullable<Json>
          fabricante?: string | null
          forma_aquisicao?: string
          horas_produtivas_mensais?: number | null
          id?: string
          imagem_url?: string | null
          largura_util_m?: number | null
          margem_lateral_m?: number
          modelo?: string | null
          nome?: string
          numero_serie?: string | null
          potencia_kw?: number
          setor?: string | null
          setup_min?: number
          tempo_minimo_min?: number
          tipo?: string | null
          updated_at?: string
          valor_aquisicao?: number | null
          valor_residual?: number | null
          velocidade_calculo_m2_h?: number | null
          velocidade_calculo_texto?: string | null
          velocidade_m2_h?: number
          velocidade_mm_s?: number | null
          vida_util_horas?: number | null
        }
        Relationships: []
      }
      maquinas_3d_config: {
        Row: {
          acessorios_capitalizados: number
          ativa: boolean
          bico_padrao: string | null
          capacidade_x: number | null
          capacidade_y: number | null
          capacidade_z: number | null
          consumiveis_json: NonNullable<Json>
          consumiveis_por_hora: number
          created_at: string
          custo_aquisicao: number
          custo_hora_calculado: number
          custo_hora_manual: number | null
          custo_hora_manual_at: string | null
          custo_hora_manual_usuario_id: string | null
          fabricante: string | null
          frete_aquisicao: number
          horas_acumuladas: number
          horas_produtivas_mensais: number
          infraestrutura_por_hora: number
          instalacao: number
          manutencao_por_hora: number
          maquina_id: string
          metodo_custo_hora: string
          modelo: string | null
          motivo_custo_manual: string | null
          placa_padrao: string | null
          possui_ams: boolean
          potencia_aquecimento_w: number
          potencia_media_w: number
          potencia_standby_w: number
          quantidade_slots: number
          serial: string | null
          tecnologia: string
          updated_at: string
          valor_residual: number
          vida_util_horas: number
        }
        ComputedFields: never
        Insert: {
          acessorios_capitalizados?: number
          ativa?: boolean
          bico_padrao?: string | null
          capacidade_x?: number | null
          capacidade_y?: number | null
          capacidade_z?: number | null
          consumiveis_json?: NonNullable<Json>
          consumiveis_por_hora?: number
          created_at?: string
          custo_aquisicao?: number
          custo_hora_calculado?: number
          custo_hora_manual?: number | null
          custo_hora_manual_at?: string | null
          custo_hora_manual_usuario_id?: string | null
          fabricante?: string | null
          frete_aquisicao?: number
          horas_acumuladas?: number
          horas_produtivas_mensais?: number
          infraestrutura_por_hora?: number
          instalacao?: number
          manutencao_por_hora?: number
          maquina_id: string
          metodo_custo_hora?: string
          modelo?: string | null
          motivo_custo_manual?: string | null
          placa_padrao?: string | null
          possui_ams?: boolean
          potencia_aquecimento_w?: number
          potencia_media_w?: number
          potencia_standby_w?: number
          quantidade_slots?: number
          serial?: string | null
          tecnologia?: string
          updated_at?: string
          valor_residual?: number
          vida_util_horas?: number
        }
        Update: {
          acessorios_capitalizados?: number
          ativa?: boolean
          bico_padrao?: string | null
          capacidade_x?: number | null
          capacidade_y?: number | null
          capacidade_z?: number | null
          consumiveis_json?: NonNullable<Json>
          consumiveis_por_hora?: number
          created_at?: string
          custo_aquisicao?: number
          custo_hora_calculado?: number
          custo_hora_manual?: number | null
          custo_hora_manual_at?: string | null
          custo_hora_manual_usuario_id?: string | null
          fabricante?: string | null
          frete_aquisicao?: number
          horas_acumuladas?: number
          horas_produtivas_mensais?: number
          infraestrutura_por_hora?: number
          instalacao?: number
          manutencao_por_hora?: number
          maquina_id?: string
          metodo_custo_hora?: string
          modelo?: string | null
          motivo_custo_manual?: string | null
          placa_padrao?: string | null
          possui_ams?: boolean
          potencia_aquecimento_w?: number
          potencia_media_w?: number
          potencia_standby_w?: number
          quantidade_slots?: number
          serial?: string | null
          tecnologia?: string
          updated_at?: string
          valor_residual?: number
          vida_util_horas?: number
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_3d_config_custo_hora_manual_usuario_id_fkey"
            columns: ["custo_hora_manual_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas_agenda: {
        Row: {
          created_at: string
          created_by: string | null
          fim: string
          fim_previsto: string | null
          fim_real: string | null
          id: string
          inicio: string
          inicio_previsto: string | null
          inicio_real: string | null
          manutencao_id: string | null
          maquina_id: string
          minutos_previstos: number
          minutos_reais: number
          observacoes: string | null
          operador_id: string | null
          origem: string
          os_id: string | null
          os_item_id: string | null
          prioridade: number
          status: string
          tarefa_id: string | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          fim: string
          fim_previsto?: string | null
          fim_real?: string | null
          id?: string
          inicio: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          manutencao_id?: string | null
          maquina_id: string
          minutos_previstos?: number
          minutos_reais?: number
          observacoes?: string | null
          operador_id?: string | null
          origem?: string
          os_id?: string | null
          os_item_id?: string | null
          prioridade?: number
          status?: string
          tarefa_id?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          fim?: string
          fim_previsto?: string | null
          fim_real?: string | null
          id?: string
          inicio?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          manutencao_id?: string | null
          maquina_id?: string
          minutos_previstos?: number
          minutos_reais?: number
          observacoes?: string | null
          operador_id?: string | null
          origem?: string
          os_id?: string | null
          os_item_id?: string | null
          prioridade?: number
          status?: string
          tarefa_id?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_agenda_manutencao_id_fkey"
            columns: ["manutencao_id"]
            isOneToOne: true
            referencedRelation: "manutencoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas_contrato: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          condicao_comercial: string | null
          creditos: number | null
          entrada_forma: string | null
          entrada_valor: number | null
          maquina_id: string
          numero_contrato: string | null
          numero_negociacao: string | null
          observacoes: string | null
          parcelas: number | null
          tipo_venda: string | null
          ultima_conexao: string | null
          valor_parcela: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          condicao_comercial?: string | null
          creditos?: number | null
          entrada_forma?: string | null
          entrada_valor?: number | null
          maquina_id: string
          numero_contrato?: string | null
          numero_negociacao?: string | null
          observacoes?: string | null
          parcelas?: number | null
          tipo_venda?: string | null
          ultima_conexao?: string | null
          valor_parcela?: number | null
          valor_total?: number | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          condicao_comercial?: string | null
          creditos?: number | null
          entrada_forma?: string | null
          entrada_valor?: number | null
          maquina_id?: string
          numero_contrato?: string | null
          numero_negociacao?: string | null
          observacoes?: string | null
          parcelas?: number | null
          tipo_venda?: string | null
          ultima_conexao?: string | null
          valor_parcela?: number | null
          valor_total?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_contrato_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_contrato_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_contrato_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_contrato_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_contrato_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_contrato_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas_modos_impressao: {
        Row: {
          created_at: string
          id: string
          maquina_id: string
          nome: string
          observacao: string | null
          ordem: number
          padrao: boolean
          passadas: number | null
          velocidade_m2_h: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          maquina_id: string
          nome: string
          observacao?: string | null
          ordem?: number
          padrao?: boolean
          passadas?: number | null
          velocidade_m2_h: number
        }
        Update: {
          created_at?: string
          id?: string
          maquina_id?: string
          nome?: string
          observacao?: string | null
          ordem?: number
          padrao?: boolean
          passadas?: number | null
          velocidade_m2_h?: number
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_modos_impressao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_modos_impressao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_modos_impressao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_modos_impressao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_modos_impressao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas_velocidades: {
        Row: {
          created_at: string
          espessura_mm: number
          fonte: string | null
          id: string
          maquina_id: string
          material: string
          motivo: string | null
          observacao: string | null
          operacao: string
          velocidade_mm_s: number
          vetado: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          espessura_mm?: number
          fonte?: string | null
          id?: string
          maquina_id: string
          material: string
          motivo?: string | null
          observacao?: string | null
          operacao?: string
          velocidade_mm_s: number
          vetado?: boolean
        }
        Update: {
          created_at?: string
          espessura_mm?: number
          fonte?: string | null
          id?: string
          maquina_id?: string
          material?: string
          motivo?: string | null
          observacao?: string | null
          operacao?: string
          velocidade_mm_s?: number
          vetado?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_velocidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_velocidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_velocidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_velocidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_velocidades_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      materiais: {
        Row: {
          caracteristicas: string | null
          comprimento_bobina_m: number | null
          comprimento_chapa_m: number | null
          comprimento_util_m: number | null
          created_at: string
          custo_medio: number | null
          custo_unitario: number | null
          espessura_mm: number | null
          estoque: number
          estoque_maximo: number | null
          estoque_minimo: number
          formato: string | null
          fornecedor: string | null
          id: string
          largura_bobina_m: number | null
          largura_chapa_m: number | null
          largura_util_m: number | null
          localizacao: string | null
          nome: string
          status: string
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caracteristicas?: string | null
          comprimento_bobina_m?: number | null
          comprimento_chapa_m?: number | null
          comprimento_util_m?: number | null
          created_at?: string
          custo_medio?: number | null
          custo_unitario?: number | null
          espessura_mm?: number | null
          estoque?: number
          estoque_maximo?: number | null
          estoque_minimo?: number
          formato?: string | null
          fornecedor?: string | null
          id?: string
          largura_bobina_m?: number | null
          largura_chapa_m?: number | null
          largura_util_m?: number | null
          localizacao?: string | null
          nome: string
          status?: string
          unidade?: string
          updated_at?: string
        }
        Update: {
          caracteristicas?: string | null
          comprimento_bobina_m?: number | null
          comprimento_chapa_m?: number | null
          comprimento_util_m?: number | null
          created_at?: string
          custo_medio?: number | null
          custo_unitario?: number | null
          espessura_mm?: number | null
          estoque?: number
          estoque_maximo?: number | null
          estoque_minimo?: number
          formato?: string | null
          fornecedor?: string | null
          id?: string
          largura_bobina_m?: number | null
          largura_chapa_m?: number | null
          largura_util_m?: number | null
          localizacao?: string | null
          nome?: string
          status?: string
          unidade?: string
          updated_at?: string
        }
        Relationships: []
      }
      materiais_3d_filamento: {
        Row: {
          armazenamento: string | null
          codigo: string | null
          cor: string | null
          created_at: string
          custo_compra: number
          custo_por_grama_calculado: number | null
          densidade: number | null
          descontos: number
          diametro: number
          exige_secagem: boolean
          fator_aproveitamento: number
          frete_rateado: number
          linha: string | null
          marca: string | null
          material_id: string
          outros_custos: number
          peso_liquido: number
          peso_nominal: number | null
          potencia_secador: number | null
          tara_carretel: number
          temperatura_secagem: number | null
          tempo_secagem: number | null
          tipo: string
          tributos_aquisicao: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          armazenamento?: string | null
          codigo?: string | null
          cor?: string | null
          created_at?: string
          custo_compra?: number
          custo_por_grama_calculado?: never
          densidade?: number | null
          descontos?: number
          diametro?: number
          exige_secagem?: boolean
          fator_aproveitamento?: number
          frete_rateado?: number
          linha?: string | null
          marca?: string | null
          material_id: string
          outros_custos?: number
          peso_liquido?: number
          peso_nominal?: number | null
          potencia_secador?: number | null
          tara_carretel?: number
          temperatura_secagem?: number | null
          tempo_secagem?: number | null
          tipo: string
          tributos_aquisicao?: number
          updated_at?: string
        }
        Update: {
          armazenamento?: string | null
          codigo?: string | null
          cor?: string | null
          created_at?: string
          custo_compra?: number
          custo_por_grama_calculado?: never
          densidade?: number | null
          descontos?: number
          diametro?: number
          exige_secagem?: boolean
          fator_aproveitamento?: number
          frete_rateado?: number
          linha?: string | null
          marca?: string | null
          material_id?: string
          outros_custos?: number
          peso_liquido?: number
          peso_nominal?: number | null
          potencia_secador?: number | null
          tara_carretel?: number
          temperatura_secagem?: number | null
          tempo_secagem?: number | null
          tipo?: string
          tributos_aquisicao?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      material_custos: {
        Row: {
          custo_unitario: number | null
          material_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          custo_unitario?: number | null
          material_id: string
          updated_at?: string
        }
        Update: {
          custo_unitario?: number | null
          material_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "material_custos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_custos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_custos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_custos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      material_lotes: {
        Row: {
          codigo: string | null
          created_at: string
          custo_por_grama_snapshot: number | null
          custo_total: number | null
          custo_unitario_snapshot: number
          fornecedor: string | null
          id: string
          localizacao: string | null
          material_id: string
          observacao: string | null
          peso_inicial: number | null
          quantidade: number
          quantidade_reservada: number
          saldo_estimado: number | null
          saldo_medido: number | null
          slot_ams: number | null
          status: string
          tara: number | null
          unidade: string
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          created_at?: string
          custo_por_grama_snapshot?: number | null
          custo_total?: number | null
          custo_unitario_snapshot?: number
          fornecedor?: string | null
          id?: string
          localizacao?: string | null
          material_id: string
          observacao?: string | null
          peso_inicial?: number | null
          quantidade?: number
          quantidade_reservada?: number
          saldo_estimado?: number | null
          saldo_medido?: number | null
          slot_ams?: number | null
          status?: string
          tara?: number | null
          unidade?: string
          validade?: string | null
        }
        Update: {
          codigo?: string | null
          created_at?: string
          custo_por_grama_snapshot?: number | null
          custo_total?: number | null
          custo_unitario_snapshot?: number
          fornecedor?: string | null
          id?: string
          localizacao?: string | null
          material_id?: string
          observacao?: string | null
          peso_inicial?: number | null
          quantidade?: number
          quantidade_reservada?: number
          saldo_estimado?: number | null
          saldo_medido?: number | null
          slot_ams?: number | null
          status?: string
          tara?: number | null
          unidade?: string
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "material_lotes_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_lotes_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_lotes_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "material_lotes_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      metas_vendas: {
        Row: {
          comemorado_nivel: string
          diamante_em_pct: number
          fechada_em: string | null
          id: string
          mes: string
          meta: number
          nivel_fechado: string | null
          pago_fechado: number | null
          pct_diamante: number
          pct_fechado: number | null
          pct_ouro: number
          updated_at: string
          updated_by: string | null
          usuario_id: string
          tg_meta_montar: Json | null
        }
        ComputedFields: "tg_meta_montar"
        Insert: {
          comemorado_nivel?: string
          diamante_em_pct?: number
          fechada_em?: string | null
          id?: string
          mes: string
          meta: number
          nivel_fechado?: string | null
          pago_fechado?: number | null
          pct_diamante?: number
          pct_fechado?: number | null
          pct_ouro?: number
          updated_at?: string
          updated_by?: string | null
          usuario_id: string
        }
        Update: {
          comemorado_nivel?: string
          diamante_em_pct?: number
          fechada_em?: string | null
          id?: string
          mes?: string
          meta?: number
          nivel_fechado?: string | null
          pago_fechado?: number | null
          pct_diamante?: number
          pct_fechado?: number | null
          pct_ouro?: number
          updated_at?: string
          updated_by?: string | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "metas_vendas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      movimentacoes_estoque: {
        Row: {
          created_at: string
          custo_unitario_snapshot: number | null
          id: string
          job_3d_id: string | null
          lote_id: string | null
          material_id: string
          motivo: string | null
          movimentacao_origem_id: string | null
          observacao: string | null
          origem: string | null
          os_id: string | null
          os_item_id: string | null
          quantidade: number
          tarefa_id: string | null
          tipo: string
          unidade: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario_snapshot?: number | null
          id?: string
          job_3d_id?: string | null
          lote_id?: string | null
          material_id: string
          motivo?: string | null
          movimentacao_origem_id?: string | null
          observacao?: string | null
          origem?: string | null
          os_id?: string | null
          os_item_id?: string | null
          quantidade: number
          tarefa_id?: string | null
          tipo: string
          unidade?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          custo_unitario_snapshot?: number | null
          id?: string
          job_3d_id?: string | null
          lote_id?: string | null
          material_id?: string
          motivo?: string | null
          movimentacao_origem_id?: string | null
          observacao?: string | null
          origem?: string | null
          os_id?: string | null
          os_item_id?: string | null
          quantidade?: number
          tarefa_id?: string | null
          tipo?: string
          unidade?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_estoque_job_3d_id_fkey"
            columns: ["job_3d_id"]
            isOneToOne: false
            referencedRelation: "producao_3d_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "material_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_movimentacao_origem_id_fkey"
            columns: ["movimentacao_origem_id"]
            isOneToOne: false
            referencedRelation: "movimentacoes_estoque"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_movimentacao_origem_id_fkey"
            columns: ["movimentacao_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_movimentacoes_estoque"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacao_templates: {
        Row: {
          ativo: boolean
          atualizado_por: string | null
          canal: string
          corpo: string
          descricao: string
          evento: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_por?: string | null
          canal?: string
          corpo: string
          descricao: string
          evento: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          atualizado_por?: string | null
          canal?: string
          corpo?: string
          descricao?: string
          evento?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacao_templates_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      notificacoes_fila: {
        Row: {
          canal: string
          cliente_id: string | null
          created_at: string
          destinatario: string
          entidade: string
          entidade_id: string
          entregue_em: string | null
          enviado_em: string | null
          enviado_manualmente: boolean
          evento: string
          id: string
          idempotency_key: string
          lido_em: string | null
          max_tentativas: number
          observacao: string | null
          provider_message_id: string | null
          provider_status: string | null
          proxima_tentativa_em: string
          status: string
          template: string
          tentativas: number
          ultimo_erro: string | null
          updated_at: string
          variaveis: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          canal?: string
          cliente_id?: string | null
          created_at?: string
          destinatario: string
          entidade: string
          entidade_id: string
          entregue_em?: string | null
          enviado_em?: string | null
          enviado_manualmente?: boolean
          evento: string
          id?: string
          idempotency_key: string
          lido_em?: string | null
          max_tentativas?: number
          observacao?: string | null
          provider_message_id?: string | null
          provider_status?: string | null
          proxima_tentativa_em?: string
          status?: string
          template: string
          tentativas?: number
          ultimo_erro?: string | null
          updated_at?: string
          variaveis?: NonNullable<Json>
        }
        Update: {
          canal?: string
          cliente_id?: string | null
          created_at?: string
          destinatario?: string
          entidade?: string
          entidade_id?: string
          entregue_em?: string | null
          enviado_em?: string | null
          enviado_manualmente?: boolean
          evento?: string
          id?: string
          idempotency_key?: string
          lido_em?: string | null
          max_tentativas?: number
          observacao?: string | null
          provider_message_id?: string | null
          provider_status?: string | null
          proxima_tentativa_em?: string
          status?: string
          template?: string
          tentativas?: number
          ultimo_erro?: string | null
          updated_at?: string
          variaveis?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_fila_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_fila_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      notificacoes_operacionais: {
        Row: {
          acao: NonNullable<Json>
          canal: string
          data: string
          entidade: string
          entidade_id: string
          id: string
          lida: boolean
          mensagem: string
          prioridade: string
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          acao?: NonNullable<Json>
          canal?: string
          data?: string
          entidade: string
          entidade_id: string
          id?: string
          lida?: boolean
          mensagem: string
          prioridade?: string
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          acao?: NonNullable<Json>
          canal?: string
          data?: string
          entidade?: string
          entidade_id?: string
          id?: string
          lida?: boolean
          mensagem?: string
          prioridade?: string
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_operacionais_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ocorrencias: {
        Row: {
          acao_corretiva: string | null
          acao_preventiva: string | null
          analisado_por: string | null
          categoria: string | null
          causa: string | null
          created_at: string
          custo: number
          custo_real: number
          descricao: string
          etapa: string | null
          id: string
          material_perdido: NonNullable<Json>
          os_id: string | null
          os_item_id: string | null
          quantidade_afetada: number
          registrado_por: string | null
          resolvida: boolean
          resolvida_em: string | null
          retrabalho: boolean
          retrabalho_tarefa_id: string | null
          setor: string | null
          status: string
          tarefa_id: string | null
          tempo_perdido_minutos: number
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acao_corretiva?: string | null
          acao_preventiva?: string | null
          analisado_por?: string | null
          categoria?: string | null
          causa?: string | null
          created_at?: string
          custo?: number
          custo_real?: number
          descricao: string
          etapa?: string | null
          id?: string
          material_perdido?: NonNullable<Json>
          os_id?: string | null
          os_item_id?: string | null
          quantidade_afetada?: number
          registrado_por?: string | null
          resolvida?: boolean
          resolvida_em?: string | null
          retrabalho?: boolean
          retrabalho_tarefa_id?: string | null
          setor?: string | null
          status?: string
          tarefa_id?: string | null
          tempo_perdido_minutos?: number
          tipo: string
          updated_at?: string
        }
        Update: {
          acao_corretiva?: string | null
          acao_preventiva?: string | null
          analisado_por?: string | null
          categoria?: string | null
          causa?: string | null
          created_at?: string
          custo?: number
          custo_real?: number
          descricao?: string
          etapa?: string | null
          id?: string
          material_perdido?: NonNullable<Json>
          os_id?: string | null
          os_item_id?: string | null
          quantidade_afetada?: number
          registrado_por?: string | null
          resolvida?: boolean
          resolvida_em?: string | null
          retrabalho?: boolean
          retrabalho_tarefa_id?: string | null
          setor?: string | null
          status?: string
          tarefa_id?: string | null
          tempo_perdido_minutos?: number
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ocorrencias_analisado_por_fkey"
            columns: ["analisado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ocorrencias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ocorrencias_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_retrabalho_tarefa_id_fkey"
            columns: ["retrabalho_tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_retrabalho_tarefa_id_fkey"
            columns: ["retrabalho_tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ocorrencias_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_3d_calculos: {
        Row: {
          created_at: string
          created_by: string | null
          custo_acabamento: number
          custo_embalagem: number
          custo_energia: number
          custo_indireto: number
          custo_mao_obra: number
          custo_maquina: number
          custo_material: number
          custo_operacional: number
          custo_risco: number
          custo_terceiros: number
          id: string
          inputs_json: NonNullable<Json>
          lucro: number
          margem: number
          markup: number
          nivel_precisao: string
          orcamento_3d_id: string
          preco_minimo: number
          preco_praticado: number
          preco_sugerido: number
          resultados_json: NonNullable<Json>
          snapshots_json: NonNullable<Json>
          valor_unitario: number
          versao: number
          versao_motor: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          custo_acabamento?: number
          custo_embalagem?: number
          custo_energia?: number
          custo_indireto?: number
          custo_mao_obra?: number
          custo_maquina?: number
          custo_material?: number
          custo_operacional?: number
          custo_risco?: number
          custo_terceiros?: number
          id?: string
          inputs_json: NonNullable<Json>
          lucro?: number
          margem?: number
          markup?: number
          nivel_precisao: string
          orcamento_3d_id: string
          preco_minimo?: number
          preco_praticado?: number
          preco_sugerido?: number
          resultados_json: NonNullable<Json>
          snapshots_json?: NonNullable<Json>
          valor_unitario?: number
          versao: number
          versao_motor: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          custo_acabamento?: number
          custo_embalagem?: number
          custo_energia?: number
          custo_indireto?: number
          custo_mao_obra?: number
          custo_maquina?: number
          custo_material?: number
          custo_operacional?: number
          custo_risco?: number
          custo_terceiros?: number
          id?: string
          inputs_json?: NonNullable<Json>
          lucro?: number
          margem?: number
          markup?: number
          nivel_precisao?: string
          orcamento_3d_id?: string
          preco_minimo?: number
          preco_praticado?: number
          preco_sugerido?: number
          resultados_json?: NonNullable<Json>
          snapshots_json?: NonNullable<Json>
          valor_unitario?: number
          versao?: number
          versao_motor?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_3d_calculos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_calculos_orcamento_3d_id_fkey"
            columns: ["orcamento_3d_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_3d"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_3d_consumos: {
        Row: {
          custo_por_grama_snapshot: number
          custo_total: number | null
          extrusor: string | null
          fonte: string
          gramas_extras: number
          gramas_modelo: number
          gramas_preparacao: number
          gramas_purga: number
          gramas_suporte: number
          gramas_torre: number
          gramas_totais: number | null
          id: string
          lote_id: string | null
          material_id: string
          placa_id: string
          slot_ams: number | null
        }
        ComputedFields: never
        Insert: {
          custo_por_grama_snapshot?: number
          custo_total?: never
          extrusor?: string | null
          fonte?: string
          gramas_extras?: number
          gramas_modelo?: number
          gramas_preparacao?: number
          gramas_purga?: number
          gramas_suporte?: number
          gramas_torre?: number
          gramas_totais?: never
          id?: string
          lote_id?: string | null
          material_id: string
          placa_id: string
          slot_ams?: number | null
        }
        Update: {
          custo_por_grama_snapshot?: number
          custo_total?: never
          extrusor?: string | null
          fonte?: string
          gramas_extras?: number
          gramas_modelo?: number
          gramas_preparacao?: number
          gramas_purga?: number
          gramas_suporte?: number
          gramas_torre?: number
          gramas_totais?: never
          id?: string
          lote_id?: string | null
          material_id?: string
          placa_id?: string
          slot_ams?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_3d_consumos_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "material_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_consumos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_consumos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_consumos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_consumos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "orcamento_3d_consumos_placa_id_fkey"
            columns: ["placa_id"]
            isOneToOne: false
            referencedRelation: "orcamento_3d_placas"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_3d_placas: {
        Row: {
          altura_camada: number | null
          arquivo_hash: string | null
          arquivo_id: string | null
          bico: string | null
          dados_brutos_json: NonNullable<Json>
          fonte: string
          id: string
          infill: number | null
          maquina_id: string | null
          nome_placa: string | null
          orcamento_3d_id: string
          paredes: number | null
          perfil: string | null
          quantidade_pecas: number
          quantidade_trocas: number
          repeticoes: number
          resfriamento_minutos: number
          retirada_minutos: number
          setup_minutos: number
          sliced_at: string | null
          suporte: boolean
          tempo_estimado_segundos: number
          tempo_real_segundos: number | null
          usa_ams: boolean
        }
        ComputedFields: never
        Insert: {
          altura_camada?: number | null
          arquivo_hash?: string | null
          arquivo_id?: string | null
          bico?: string | null
          dados_brutos_json?: NonNullable<Json>
          fonte?: string
          id?: string
          infill?: number | null
          maquina_id?: string | null
          nome_placa?: string | null
          orcamento_3d_id: string
          paredes?: number | null
          perfil?: string | null
          quantidade_pecas?: number
          quantidade_trocas?: number
          repeticoes?: number
          resfriamento_minutos?: number
          retirada_minutos?: number
          setup_minutos?: number
          sliced_at?: string | null
          suporte?: boolean
          tempo_estimado_segundos?: number
          tempo_real_segundos?: number | null
          usa_ams?: boolean
        }
        Update: {
          altura_camada?: number | null
          arquivo_hash?: string | null
          arquivo_id?: string | null
          bico?: string | null
          dados_brutos_json?: NonNullable<Json>
          fonte?: string
          id?: string
          infill?: number | null
          maquina_id?: string | null
          nome_placa?: string | null
          orcamento_3d_id?: string
          paredes?: number | null
          perfil?: string | null
          quantidade_pecas?: number
          quantidade_trocas?: number
          repeticoes?: number
          resfriamento_minutos?: number
          retirada_minutos?: number
          setup_minutos?: number
          sliced_at?: string | null
          suporte?: boolean
          tempo_estimado_segundos?: number
          tempo_real_segundos?: number | null
          usa_ams?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_3d_placas_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_placas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_placas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_placas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_placas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "orcamento_3d_placas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_placas_orcamento_3d_id_fkey"
            columns: ["orcamento_3d_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_3d"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_3d_servicos: {
        Row: {
          custo: number
          custo_hora: number
          descricao: string | null
          id: string
          minutos: number
          orcamento_3d_id: string
          preco_separado: number | null
          quantidade: number
          responsavel: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          custo?: number
          custo_hora?: number
          descricao?: string | null
          id?: string
          minutos?: number
          orcamento_3d_id: string
          preco_separado?: number | null
          quantidade?: number
          responsavel?: string | null
          tipo: string
        }
        Update: {
          custo?: number
          custo_hora?: number
          descricao?: string | null
          id?: string
          minutos?: number
          orcamento_3d_id?: string
          preco_separado?: number | null
          quantidade?: number
          responsavel?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_3d_servicos_orcamento_3d_id_fkey"
            columns: ["orcamento_3d_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_3d"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_3d_servicos_responsavel_fkey"
            columns: ["responsavel"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_comprovantes: {
        Row: {
          bucket: string
          caminho: string
          conferido_em: string | null
          conferido_por: string | null
          created_at: string
          enviado_por: string | null
          id: string
          mime_type: string | null
          nome: string
          orcamento_id: string
          origem: string
          tamanho_bytes: number | null
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          caminho: string
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          enviado_por?: string | null
          id?: string
          mime_type?: string | null
          nome: string
          orcamento_id: string
          origem: string
          tamanho_bytes?: number | null
        }
        Update: {
          bucket?: string
          caminho?: string
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          enviado_por?: string | null
          id?: string
          mime_type?: string | null
          nome?: string
          orcamento_id?: string
          origem?: string
          tamanho_bytes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_comprovantes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_comprovantes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_comprovantes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_comprovantes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_comprovantes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_custos: {
        Row: {
          custo_estimado: number
          desconto_percentual: number
          margem_estimada: number | null
          orcamento_id: string
          updated_at: string
          valor_subtotal: number
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          custo_estimado?: number
          desconto_percentual?: number
          margem_estimada?: number | null
          orcamento_id: string
          updated_at?: string
          valor_subtotal?: number
          valor_total?: number
        }
        Update: {
          custo_estimado?: number
          desconto_percentual?: number
          margem_estimada?: number | null
          orcamento_id?: string
          updated_at?: string
          valor_subtotal?: number
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_custos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_custos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_custos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_custos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_custos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: true
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_item_arquivos: {
        Row: {
          arquivo_id: string
          capa: boolean
          created_at: string
          id: string
          item_id: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arquivo_id: string
          capa?: boolean
          created_at?: string
          id?: string
          item_id: string
          ordem?: number
          updated_at?: string
        }
        Update: {
          arquivo_id?: string
          capa?: boolean
          created_at?: string
          id?: string
          item_id?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_item_arquivos_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_arquivos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_arquivos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_arquivos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_arquivos_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_item_custos: {
        Row: {
          custo_formulas: number
          custo_origem: string | null
          custo_unitario: number
          orcamento_item_id: string
          updated_at: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          custo_formulas?: number
          custo_origem?: string | null
          custo_unitario?: number
          orcamento_item_id: string
          updated_at?: string
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          custo_formulas?: number
          custo_origem?: string | null
          custo_unitario?: number
          orcamento_item_id?: string
          updated_at?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_item_custos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: true
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_custos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: true
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_custos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: true
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_item_custos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: true
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_itens: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string
          custo_formulas: number
          custo_origem: string | null
          custo_previsto: number
          custo_unitario: number
          desconto: number
          descricao: string
          especificacao: string | null
          gerado_por_item_id: string | null
          id: string
          instala_item_id: string | null
          largura: number | null
          margem_prevista: number | null
          materiais_por_formula: NonNullable<Json>
          orcamento_id: string
          ordem: number
          origem_calculo: string | null
          parametros: NonNullable<Json>
          preco_m2: number | null
          produto_id: string | null
          produto_snapshot: NonNullable<Json>
          quantidade: number
          respostas: NonNullable<Json>
          tipo_produto: string | null
          unidade: string
          valor_total: number
          valor_unitario: number
        }
        ComputedFields: never
        Insert: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: never
          area_minima?: number | null
          area_total?: never
          area_unitaria?: never
          arquivo_id?: string | null
          created_at?: string
          custo_formulas?: number
          custo_origem?: string | null
          custo_previsto?: number
          custo_unitario?: number
          desconto?: number
          descricao: string
          especificacao?: string | null
          gerado_por_item_id?: string | null
          id?: string
          instala_item_id?: string | null
          largura?: number | null
          margem_prevista?: number | null
          materiais_por_formula?: NonNullable<Json>
          orcamento_id: string
          ordem?: number
          origem_calculo?: string | null
          parametros?: NonNullable<Json>
          preco_m2?: number | null
          produto_id?: string | null
          produto_snapshot?: NonNullable<Json>
          quantidade?: number
          respostas?: NonNullable<Json>
          tipo_produto?: string | null
          unidade?: string
          valor_total?: number
          valor_unitario?: number
        }
        Update: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: never
          area_minima?: number | null
          area_total?: never
          area_unitaria?: never
          arquivo_id?: string | null
          created_at?: string
          custo_formulas?: number
          custo_origem?: string | null
          custo_previsto?: number
          custo_unitario?: number
          desconto?: number
          descricao?: string
          especificacao?: string | null
          gerado_por_item_id?: string | null
          id?: string
          instala_item_id?: string | null
          largura?: number | null
          margem_prevista?: number | null
          materiais_por_formula?: NonNullable<Json>
          orcamento_id?: string
          ordem?: number
          origem_calculo?: string | null
          parametros?: NonNullable<Json>
          preco_m2?: number | null
          produto_id?: string | null
          produto_snapshot?: NonNullable<Json>
          quantidade?: number
          respostas?: NonNullable<Json>
          tipo_produto?: string | null
          unidade?: string
          valor_total?: number
          valor_unitario?: number
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_itens_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_versao_itens: {
        Row: {
          created_at: string
          id: string
          orcamento_item_id: string | null
          ordem: number
          snapshot: NonNullable<Json>
          versao_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          orcamento_item_id?: string | null
          ordem?: number
          snapshot: NonNullable<Json>
          versao_id: string
        }
        Update: {
          created_at?: string
          id?: string
          orcamento_item_id?: string | null
          ordem?: number
          snapshot?: NonNullable<Json>
          versao_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_versao_itens_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versao_itens_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versao_itens_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versao_itens_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versao_itens_versao_id_fkey"
            columns: ["versao_id"]
            isOneToOne: false
            referencedRelation: "orcamento_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_versoes: {
        Row: {
          aprovada_em: string | null
          aprovado_por: string | null
          canal: string | null
          created_at: string
          created_by: string | null
          destinatario: string | null
          enviada_em: string | null
          id: string
          numero_versao: number
          orcamento_id: string
          pdf_url: string | null
          snapshot: NonNullable<Json>
          status: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          aprovada_em?: string | null
          aprovado_por?: string | null
          canal?: string | null
          created_at?: string
          created_by?: string | null
          destinatario?: string | null
          enviada_em?: string | null
          id?: string
          numero_versao: number
          orcamento_id: string
          pdf_url?: string | null
          snapshot: NonNullable<Json>
          status?: string
          valor_total?: number
        }
        Update: {
          aprovada_em?: string | null
          aprovado_por?: string | null
          canal?: string | null
          created_at?: string
          created_by?: string | null
          destinatario?: string | null
          enviada_em?: string | null
          id?: string
          numero_versao?: number
          orcamento_id?: string
          pdf_url?: string | null
          snapshot?: NonNullable<Json>
          status?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_versoes_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_versoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos: {
        Row: {
          aprovado_em: string | null
          aprovado_ip: string | null
          aprovado_por_nome: string | null
          briefing: string | null
          cliente_id: string | null
          condicao_pagamento: NonNullable<Json>
          contato_email: string | null
          contato_id: string | null
          contato_nome: string | null
          contato_telefone: string | null
          conversa_id: string | null
          created_at: string
          created_by: string | null
          custo_estimado: number
          data_entrega_prometida: string | null
          data_inicio: string | null
          desconto_aprovado_em: string | null
          desconto_aprovado_por: string | null
          desconto_aprovado_subtotal: number | null
          desconto_aprovado_valor: number | null
          desconto_informado: number
          desconto_modo: string
          desconto_percentual: number
          desconto_valor: number
          descricao: string | null
          endereco_entrega: Json | null
          enviado_em: string | null
          etapa_comercial: string | null
          id: string
          lead_id: string | null
          margem_estimada: number | null
          numero: number
          observacao_cliente: string | null
          observacao_interna: string | null
          observacoes: string | null
          os_id: string | null
          prazo: string | null
          prazo_tipo: string
          precisa_entrega: boolean
          precisa_instalacao: boolean
          preco_modo: string
          preco_parceiro_confirmado_em: string | null
          preco_parceiro_confirmado_por: string | null
          sem_os_motivo: string | null
          status: Database["public"]["Enums"]["status_orcamento"]
          titulo: string
          token_publico: string | null
          updated_at: string
          validade_dias: number
          valor_subtotal: number
          valor_total: number
          vendedor_id: string | null
          versao_aprovada_id: string | null
          visualizacoes: number
          visualizado_em: string | null
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_ip?: string | null
          aprovado_por_nome?: string | null
          briefing?: string | null
          cliente_id?: string | null
          condicao_pagamento?: NonNullable<Json>
          contato_email?: string | null
          contato_id?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          conversa_id?: string | null
          created_at?: string
          created_by?: string | null
          custo_estimado?: number
          data_entrega_prometida?: string | null
          data_inicio?: string | null
          desconto_aprovado_em?: string | null
          desconto_aprovado_por?: string | null
          desconto_aprovado_subtotal?: number | null
          desconto_aprovado_valor?: number | null
          desconto_informado?: number
          desconto_modo?: string
          desconto_percentual?: number
          desconto_valor?: number
          descricao?: string | null
          endereco_entrega?: Json | null
          enviado_em?: string | null
          etapa_comercial?: string | null
          id?: string
          lead_id?: string | null
          margem_estimada?: number | null
          numero?: number
          observacao_cliente?: string | null
          observacao_interna?: string | null
          observacoes?: string | null
          os_id?: string | null
          prazo?: string | null
          prazo_tipo?: string
          precisa_entrega?: boolean
          precisa_instalacao?: boolean
          preco_modo?: string
          preco_parceiro_confirmado_em?: string | null
          preco_parceiro_confirmado_por?: string | null
          sem_os_motivo?: string | null
          status?: Database["public"]["Enums"]["status_orcamento"]
          titulo: string
          token_publico?: string | null
          updated_at?: string
          validade_dias?: number
          valor_subtotal?: number
          valor_total?: number
          vendedor_id?: string | null
          versao_aprovada_id?: string | null
          visualizacoes?: number
          visualizado_em?: string | null
        }
        Update: {
          aprovado_em?: string | null
          aprovado_ip?: string | null
          aprovado_por_nome?: string | null
          briefing?: string | null
          cliente_id?: string | null
          condicao_pagamento?: NonNullable<Json>
          contato_email?: string | null
          contato_id?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          conversa_id?: string | null
          created_at?: string
          created_by?: string | null
          custo_estimado?: number
          data_entrega_prometida?: string | null
          data_inicio?: string | null
          desconto_aprovado_em?: string | null
          desconto_aprovado_por?: string | null
          desconto_aprovado_subtotal?: number | null
          desconto_aprovado_valor?: number | null
          desconto_informado?: number
          desconto_modo?: string
          desconto_percentual?: number
          desconto_valor?: number
          descricao?: string | null
          endereco_entrega?: Json | null
          enviado_em?: string | null
          etapa_comercial?: string | null
          id?: string
          lead_id?: string | null
          margem_estimada?: number | null
          numero?: number
          observacao_cliente?: string | null
          observacao_interna?: string | null
          observacoes?: string | null
          os_id?: string | null
          prazo?: string | null
          prazo_tipo?: string
          precisa_entrega?: boolean
          precisa_instalacao?: boolean
          preco_modo?: string
          preco_parceiro_confirmado_em?: string | null
          preco_parceiro_confirmado_por?: string | null
          sem_os_motivo?: string | null
          status?: Database["public"]["Enums"]["status_orcamento"]
          titulo?: string
          token_publico?: string | null
          updated_at?: string
          validade_dias?: number
          valor_subtotal?: number
          valor_total?: number
          vendedor_id?: string | null
          versao_aprovada_id?: string | null
          visualizacoes?: number
          visualizado_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "orcamentos_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "cliente_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "orcamentos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "orcamentos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_desconto_aprovado_por_fkey"
            columns: ["desconto_aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_prazo_tipo_fkey"
            columns: ["prazo_tipo"]
            isOneToOne: false
            referencedRelation: "prazos_de_entrega"
            referencedColumns: ["chave"]
          },
          {
            foreignKeyName: "orcamentos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_versao_aprovada_id_fkey"
            columns: ["versao_aprovada_id"]
            isOneToOne: false
            referencedRelation: "orcamento_versoes"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos_3d: {
        Row: {
          altura_camada_mm: number | null
          cliente_id: string | null
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          embutido: boolean
          filamento_tipo_detectado: string | null
          foto_modelo_path: string | null
          gramas_modelo: number | null
          id: string
          infill_pct: number | null
          item_id: string | null
          lead_id: string | null
          material_descricao: string | null
          moeda: string
          nivel_precisao: string
          orcamento_id: string | null
          os_id: string | null
          pecas_por_placa: number | null
          peso_purga_g: number | null
          peso_suporte_g: number | null
          prazo: string | null
          preco_comercial: number | null
          preco_nao_arredondado: number | null
          quantidade: number
          status: string
          titulo: string
          updated_at: string
          validade: string | null
          versao_motor: string
        }
        ComputedFields: never
        Insert: {
          altura_camada_mm?: number | null
          cliente_id?: string | null
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          embutido?: boolean
          filamento_tipo_detectado?: string | null
          foto_modelo_path?: string | null
          gramas_modelo?: number | null
          id?: string
          infill_pct?: number | null
          item_id?: string | null
          lead_id?: string | null
          material_descricao?: string | null
          moeda?: string
          nivel_precisao?: string
          orcamento_id?: string | null
          os_id?: string | null
          pecas_por_placa?: number | null
          peso_purga_g?: number | null
          peso_suporte_g?: number | null
          prazo?: string | null
          preco_comercial?: number | null
          preco_nao_arredondado?: number | null
          quantidade?: number
          status?: string
          titulo: string
          updated_at?: string
          validade?: string | null
          versao_motor: string
        }
        Update: {
          altura_camada_mm?: number | null
          cliente_id?: string | null
          contato_email?: string | null
          contato_nome?: string | null
          contato_telefone?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          embutido?: boolean
          filamento_tipo_detectado?: string | null
          foto_modelo_path?: string | null
          gramas_modelo?: number | null
          id?: string
          infill_pct?: number | null
          item_id?: string | null
          lead_id?: string | null
          material_descricao?: string | null
          moeda?: string
          nivel_precisao?: string
          orcamento_id?: string | null
          os_id?: string | null
          pecas_por_placa?: number | null
          peso_purga_g?: number | null
          peso_suporte_g?: number | null
          prazo?: string | null
          preco_comercial?: number | null
          preco_nao_arredondado?: number | null
          quantidade?: number
          status?: string
          titulo?: string
          updated_at?: string
          validade?: string | null
          versao_motor?: string
        }
        Relationships: [
          {
            foreignKeyName: "orcamentos_3d_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "orcamentos_3d_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_3d_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      ordens_servico: {
        Row: {
          briefing: string | null
          cliente_id: string
          condicao_pagamento: Json | null
          contato_id: string | null
          created_at: string
          created_by: string | null
          custo_previsto: number
          custo_real: number
          data_entrega_real: string | null
          data_fechamento: string | null
          desconto: number
          designer_id: string | null
          endereco_entrega: Json | null
          estoque_baixado: boolean
          estoque_baixado_em: string | null
          fechamento_estimado: boolean
          fechamento_estimativas: NonNullable<Json>
          finalidade: string
          id: string
          local_mostruario: string | null
          lucro_previsto: number
          lucro_real: number
          maquina_id: string | null
          margem_prevista: number | null
          margem_real: number | null
          motivo_interno: string | null
          numero: number
          numero_os: number | null
          observacoes: string | null
          operador_id: string | null
          orcamento_id: string | null
          ordem_kanban: number
          os_origem_id: string | null
          prazo_cliente: string | null
          prazo_entrega: string | null
          prazo_interno: string | null
          precisa_entrega: boolean
          precisa_instalacao: boolean
          prioridade: number
          produto_id: string | null
          responsavel_id: string | null
          setor_atual: string | null
          status: Database["public"]["Enums"]["status_os"]
          status_comercial: string
          status_financeiro: Database["public"]["Enums"]["status_pagamento"]
          status_geral: string
          status_logistica: string
          status_producao: string
          titulo: string
          updated_at: string
          valor_total: number
          valor_venda: number
          vendedor_id: string | null
          automacao_contexto_os: Json | null
          os_sem_colunas_privadas: {
            briefing: string | null
            cliente_id: string
            condicao_pagamento: Json | null
            contato_id: string | null
            created_at: string
            created_by: string | null
            custo_previsto: number
            custo_real: number
            data_entrega_real: string | null
            data_fechamento: string | null
            desconto: number
            designer_id: string | null
            endereco_entrega: Json | null
            estoque_baixado: boolean
            estoque_baixado_em: string | null
            fechamento_estimado: boolean
            fechamento_estimativas: NonNullable<Json>
            finalidade: string
            id: string
            local_mostruario: string | null
            lucro_previsto: number
            lucro_real: number
            maquina_id: string | null
            margem_prevista: number | null
            margem_real: number | null
            motivo_interno: string | null
            numero: number
            numero_os: number | null
            observacoes: string | null
            operador_id: string | null
            orcamento_id: string | null
            ordem_kanban: number
            os_origem_id: string | null
            prazo_cliente: string | null
            prazo_entrega: string | null
            prazo_interno: string | null
            precisa_entrega: boolean
            precisa_instalacao: boolean
            prioridade: number
            produto_id: string | null
            responsavel_id: string | null
            setor_atual: string | null
            status: Database["public"]["Enums"]["status_os"]
            status_comercial: string
            status_financeiro: Database["public"]["Enums"]["status_pagamento"]
            status_geral: string
            status_logistica: string
            status_producao: string
            titulo: string
            updated_at: string
            valor_total: number
            valor_venda: number
            vendedor_id: string | null
          } | null
        }
        ComputedFields: "automacao_contexto_os" | "os_sem_colunas_privadas"
        Insert: {
          briefing?: string | null
          cliente_id: string
          condicao_pagamento?: Json | null
          contato_id?: string | null
          created_at?: string
          created_by?: string | null
          custo_previsto?: number
          custo_real?: number
          data_entrega_real?: string | null
          data_fechamento?: string | null
          desconto?: number
          designer_id?: string | null
          endereco_entrega?: Json | null
          estoque_baixado?: boolean
          estoque_baixado_em?: string | null
          fechamento_estimado?: boolean
          fechamento_estimativas?: NonNullable<Json>
          finalidade?: string
          id?: string
          local_mostruario?: string | null
          lucro_previsto?: number
          lucro_real?: number
          maquina_id?: string | null
          margem_prevista?: number | null
          margem_real?: number | null
          motivo_interno?: string | null
          numero?: number
          numero_os?: number | null
          observacoes?: string | null
          operador_id?: string | null
          orcamento_id?: string | null
          ordem_kanban?: number
          os_origem_id?: string | null
          prazo_cliente?: string | null
          prazo_entrega?: string | null
          prazo_interno?: string | null
          precisa_entrega?: boolean
          precisa_instalacao?: boolean
          prioridade?: number
          produto_id?: string | null
          responsavel_id?: string | null
          setor_atual?: string | null
          status?: Database["public"]["Enums"]["status_os"]
          status_comercial?: string
          status_financeiro?: Database["public"]["Enums"]["status_pagamento"]
          status_geral?: string
          status_logistica?: string
          status_producao?: string
          titulo: string
          updated_at?: string
          valor_total?: number
          valor_venda?: number
          vendedor_id?: string | null
        }
        Update: {
          briefing?: string | null
          cliente_id?: string
          condicao_pagamento?: Json | null
          contato_id?: string | null
          created_at?: string
          created_by?: string | null
          custo_previsto?: number
          custo_real?: number
          data_entrega_real?: string | null
          data_fechamento?: string | null
          desconto?: number
          designer_id?: string | null
          endereco_entrega?: Json | null
          estoque_baixado?: boolean
          estoque_baixado_em?: string | null
          fechamento_estimado?: boolean
          fechamento_estimativas?: NonNullable<Json>
          finalidade?: string
          id?: string
          local_mostruario?: string | null
          lucro_previsto?: number
          lucro_real?: number
          maquina_id?: string | null
          margem_prevista?: number | null
          margem_real?: number | null
          motivo_interno?: string | null
          numero?: number
          numero_os?: number | null
          observacoes?: string | null
          operador_id?: string | null
          orcamento_id?: string | null
          ordem_kanban?: number
          os_origem_id?: string | null
          prazo_cliente?: string | null
          prazo_entrega?: string | null
          prazo_interno?: string | null
          precisa_entrega?: boolean
          precisa_instalacao?: boolean
          prioridade?: number
          produto_id?: string | null
          responsavel_id?: string | null
          setor_atual?: string | null
          status?: Database["public"]["Enums"]["status_os"]
          status_comercial?: string
          status_financeiro?: Database["public"]["Enums"]["status_pagamento"]
          status_geral?: string
          status_logistica?: string
          status_producao?: string
          titulo?: string
          updated_at?: string
          valor_total?: number
          valor_venda?: number
          vendedor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ordens_servico_contato_id_fkey"
            columns: ["contato_id"]
            isOneToOne: false
            referencedRelation: "cliente_contatos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_designer_id_fkey"
            columns: ["designer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      os_autorizacoes: {
        Row: {
          autorizado_em: string
          autorizado_por: string
          designer_id: string | null
          id: string
          motivo: string | null
          os_id: string
          tipo: string
          valor_em_aberto: number | null
        }
        ComputedFields: never
        Insert: {
          autorizado_em?: string
          autorizado_por: string
          designer_id?: string | null
          id?: string
          motivo?: string | null
          os_id: string
          tipo: string
          valor_em_aberto?: number | null
        }
        Update: {
          autorizado_em?: string
          autorizado_por?: string
          designer_id?: string | null
          id?: string
          motivo?: string | null
          os_id?: string
          tipo?: string
          valor_em_aberto?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "os_autorizacoes_autorizado_por_fkey"
            columns: ["autorizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_designer_id_fkey"
            columns: ["designer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_autorizacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_materiais_obrigatorios: {
        Row: {
          created_at: string
          id: string
          material_id: string
          os_id: string
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          material_id: string
          os_id: string
          quantidade: number
        }
        Update: {
          created_at?: string
          id?: string
          material_id?: string
          os_id?: string
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "os_materiais_obrigatorios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_obrigatorios_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_materiais_previstos: {
        Row: {
          created_at: string
          custo_unitario_previsto: number
          id: string
          material_id: string
          os_id: string
          os_item_id: string | null
          quantidade: number
          tarefa_id: string | null
          unidade: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario_previsto?: number
          id?: string
          material_id: string
          os_id: string
          os_item_id?: string | null
          quantidade: number
          tarefa_id?: string | null
          unidade?: string
        }
        Update: {
          created_at?: string
          custo_unitario_previsto?: number
          id?: string
          material_id?: string
          os_id?: string
          os_item_id?: string | null
          quantidade?: number
          tarefa_id?: string | null
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "os_materiais_previstos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_materiais_previstos_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      os_pedidos_ao_gestor: {
        Row: {
          assunto: string
          id: string
          os_id: string
          pedido_em: string
          pedido_por: string
          resolvido_em: string | null
          resolvido_por: string | null
        }
        ComputedFields: never
        Insert: {
          assunto: string
          id?: string
          os_id: string
          pedido_em?: string
          pedido_por: string
          resolvido_em?: string | null
          resolvido_por?: string | null
        }
        Update: {
          assunto?: string
          id?: string
          os_id?: string
          pedido_em?: string
          pedido_por?: string
          resolvido_em?: string | null
          resolvido_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_pedido_por_fkey"
            columns: ["pedido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_pedidos_ao_gestor_resolvido_por_fkey"
            columns: ["resolvido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      os_perdas: {
        Row: {
          created_at: string
          created_by: string | null
          custo_total: number | null
          custo_unitario: number
          id: string
          maquina_id: string | null
          material_id: string | null
          motivo: Database["public"]["Enums"]["motivo_perda"]
          observacoes: string | null
          operador_id: string | null
          os_id: string | null
          os_item_id: string | null
          quantidade_perdida: number
          quantidade_planejada: number
          quantidade_produzida: number
          unidade: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          custo_total?: never
          custo_unitario?: number
          id?: string
          maquina_id?: string | null
          material_id?: string | null
          motivo?: Database["public"]["Enums"]["motivo_perda"]
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          os_item_id?: string | null
          quantidade_perdida?: number
          quantidade_planejada?: number
          quantidade_produzida?: number
          unidade?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          custo_total?: never
          custo_unitario?: number
          id?: string
          maquina_id?: string | null
          material_id?: string | null
          motivo?: Database["public"]["Enums"]["motivo_perda"]
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          os_item_id?: string | null
          quantidade_perdida?: number
          quantidade_planejada?: number
          quantidade_produzida?: number
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "os_perdas_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      os_resultado_snapshots: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          os_id: string
          resultado_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          os_id: string
          resultado_json: NonNullable<Json>
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          os_id?: string
          resultado_json?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "os_resultado_snapshots_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultado_snapshots_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_resultados: {
        Row: {
          created_at: string
          custo_previsto: number
          custo_real: number
          fechado_em: string
          fechado_por: string | null
          id: string
          lucro_previsto: number
          lucro_real: number
          margem_prevista: number | null
          margem_real: number | null
          material_consumido: number
          material_previsto: number | null
          motivo_divergencia: string | null
          os_id: string
          tempo_previsto: number | null
          tempo_real: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_previsto?: number
          custo_real?: number
          fechado_em?: string
          fechado_por?: string | null
          id?: string
          lucro_previsto?: number
          lucro_real?: number
          margem_prevista?: number | null
          margem_real?: number | null
          material_consumido?: number
          material_previsto?: number | null
          motivo_divergencia?: string | null
          os_id: string
          tempo_previsto?: number | null
          tempo_real?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          custo_previsto?: number
          custo_real?: number
          fechado_em?: string
          fechado_por?: string | null
          id?: string
          lucro_previsto?: number
          lucro_real?: number
          margem_prevista?: number | null
          margem_real?: number | null
          material_consumido?: number
          material_previsto?: number | null
          motivo_divergencia?: string | null
          os_id?: string
          tempo_previsto?: number | null
          tempo_real?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "os_resultados_fechado_por_fkey"
            columns: ["fechado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_resultados_financeiros: {
        Row: {
          custo_previsto: number
          custo_real: number
          desconto: number
          margem_real: number | null
          os_id: string
          status_financeiro: Database["public"]["Enums"]["status_pagamento"]
          updated_at: string
          valor_total: number
        }
        ComputedFields: never
        Insert: {
          custo_previsto?: number
          custo_real?: number
          desconto?: number
          margem_real?: number | null
          os_id: string
          status_financeiro?: Database["public"]["Enums"]["status_pagamento"]
          updated_at?: string
          valor_total?: number
        }
        Update: {
          custo_previsto?: number
          custo_real?: number
          desconto?: number
          margem_real?: number | null
          os_id?: string
          status_financeiro?: Database["public"]["Enums"]["status_pagamento"]
          updated_at?: string
          valor_total?: number
        }
        Relationships: [
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_resultados_financeiros_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: true
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_status_historico: {
        Row: {
          id: string
          mudou_em: string
          mudou_por: string | null
          os_id: string
          status_anterior: Database["public"]["Enums"]["status_os"] | null
          status_novo: Database["public"]["Enums"]["status_os"]
        }
        ComputedFields: never
        Insert: {
          id?: string
          mudou_em?: string
          mudou_por?: string | null
          os_id: string
          status_anterior?: Database["public"]["Enums"]["status_os"] | null
          status_novo: Database["public"]["Enums"]["status_os"]
        }
        Update: {
          id?: string
          mudou_em?: string
          mudou_por?: string | null
          os_id?: string
          status_anterior?: Database["public"]["Enums"]["status_os"] | null
          status_novo?: Database["public"]["Enums"]["status_os"]
        }
        Relationships: [
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_status_historico_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_tarefa_comentarios: {
        Row: {
          anexos: NonNullable<Json>
          autor_id: string | null
          comentario: string
          created_at: string
          id: string
          tarefa_id: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          autor_id?: string | null
          comentario: string
          created_at?: string
          id?: string
          tarefa_id: string
        }
        Update: {
          anexos?: NonNullable<Json>
          autor_id?: string | null
          comentario?: string
          created_at?: string
          id?: string
          tarefa_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "os_tarefa_comentarios_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefa_comentarios_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefa_comentarios_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      os_tarefas: {
        Row: {
          anexos: NonNullable<Json>
          bloqueia_dependentes: boolean
          checklist: NonNullable<Json>
          cliente_id: string | null
          comentarios: NonNullable<Json>
          completed_by: string | null
          created_at: string
          created_by: string | null
          dependencias: NonNullable<Json>
          descricao: string | null
          fim_previsto: string | null
          fim_real: string | null
          id: string
          inicio_previsto: string | null
          inicio_real: string | null
          lead_id: string | null
          local: string | null
          minutos_previstos: number
          minutos_realizados: number
          obrigatoria: boolean
          os_id: string | null
          os_item_id: string | null
          prazo: string | null
          prioridade: string
          responsavel_id: string | null
          setor: string | null
          status: string
          tipo: Database["public"]["Enums"]["tipo_tarefa"]
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          bloqueia_dependentes?: boolean
          checklist?: NonNullable<Json>
          cliente_id?: string | null
          comentarios?: NonNullable<Json>
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          dependencias?: NonNullable<Json>
          descricao?: string | null
          fim_previsto?: string | null
          fim_real?: string | null
          id?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          lead_id?: string | null
          local?: string | null
          minutos_previstos?: number
          minutos_realizados?: number
          obrigatoria?: boolean
          os_id?: string | null
          os_item_id?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          setor?: string | null
          status?: string
          tipo?: Database["public"]["Enums"]["tipo_tarefa"]
          titulo: string
          updated_at?: string
        }
        Update: {
          anexos?: NonNullable<Json>
          bloqueia_dependentes?: boolean
          checklist?: NonNullable<Json>
          cliente_id?: string | null
          comentarios?: NonNullable<Json>
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          dependencias?: NonNullable<Json>
          descricao?: string | null
          fim_previsto?: string | null
          fim_real?: string | null
          id?: string
          inicio_previsto?: string | null
          inicio_real?: string | null
          lead_id?: string | null
          local?: string | null
          minutos_previstos?: number
          minutos_realizados?: number
          obrigatoria?: boolean
          os_id?: string | null
          os_item_id?: string | null
          prazo?: string | null
          prioridade?: string
          responsavel_id?: string | null
          setor?: string | null
          status?: string
          tipo?: Database["public"]["Enums"]["tipo_tarefa"]
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "os_tarefas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "os_tarefas_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          comprovante_url: string | null
          created_at: string
          data_pagamento: string | null
          data_vencimento: string | null
          forma_pagamento: string | null
          id: string
          observacoes: string | null
          os_id: string
          pagamento_estornado_id: string | null
          parcela: number
          parcela_id: string | null
          referencia_externa: string | null
          registrado_por: string | null
          status: Database["public"]["Enums"]["status_pagamento"]
          taxa: number
          total_parcelas: number
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          os_id: string
          pagamento_estornado_id?: string | null
          parcela?: number
          parcela_id?: string | null
          referencia_externa?: string | null
          registrado_por?: string | null
          status?: Database["public"]["Enums"]["status_pagamento"]
          taxa?: number
          total_parcelas?: number
          updated_at?: string
          valor: number
        }
        Update: {
          comprovante_url?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          forma_pagamento?: string | null
          id?: string
          observacoes?: string | null
          os_id?: string
          pagamento_estornado_id?: string | null
          parcela?: number
          parcela_id?: string | null
          referencia_externa?: string | null
          registrado_por?: string | null
          status?: Database["public"]["Enums"]["status_pagamento"]
          taxa?: number
          total_parcelas?: number
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pagamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pagamentos_pagamento_estornado_id_fkey"
            columns: ["pagamento_estornado_id"]
            isOneToOne: false
            referencedRelation: "pagamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_parcela_id_fkey"
            columns: ["parcela_id"]
            isOneToOne: false
            referencedRelation: "parcelas_receber"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      palavras_de_origem: {
        Row: {
          ativo: boolean
          created_at: string
          palavra: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          palavra: string
          tipo?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          palavra?: string
          tipo?: string
        }
        Relationships: []
      }
      parceiro_aviso_envios: {
        Row: {
          aviso_id: string
          notificacao_id: string
          parceiro_id: string
        }
        ComputedFields: never
        Insert: {
          aviso_id: string
          notificacao_id: string
          parceiro_id: string
        }
        Update: {
          aviso_id?: string
          notificacao_id?: string
          parceiro_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_aviso_envios_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "parceiro_avisos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_aviso_envios_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "notificacoes_fila"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_aviso_envios_notificacao_id_fkey"
            columns: ["notificacao_id"]
            isOneToOne: false
            referencedRelation: "vw_avisos_pendentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_aviso_envios_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_avisos: {
        Row: {
          created_at: string
          criado_por: string | null
          enviado_em: string | null
          enviado_por: string | null
          id: string
          publico: string
          status: string
          texto: string
          titulo: string
          total: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criado_por?: string | null
          enviado_em?: string | null
          enviado_por?: string | null
          id?: string
          publico: string
          status?: string
          texto: string
          titulo: string
          total?: number
        }
        Update: {
          created_at?: string
          criado_por?: string | null
          enviado_em?: string | null
          enviado_por?: string | null
          id?: string
          publico?: string
          status?: string
          texto?: string
          titulo?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_avisos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_avisos_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_campanhas: {
        Row: {
          ativa: boolean
          created_at: string
          created_by: string | null
          descricao: string | null
          fim: string
          id: string
          inicio: string
          meta: number
          metrica: string
          nivel_minimo_id: string | null
          recompensa_descricao: string
          recompensa_tipo: string
          recompensa_valor: number | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          fim: string
          id?: string
          inicio: string
          meta: number
          metrica: string
          nivel_minimo_id?: string | null
          recompensa_descricao: string
          recompensa_tipo: string
          recompensa_valor?: number | null
          titulo: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          fim?: string
          id?: string
          inicio?: string
          meta?: number
          metrica?: string
          nivel_minimo_id?: string | null
          recompensa_descricao?: string
          recompensa_tipo?: string
          recompensa_valor?: number | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_campanhas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_campanhas_nivel_minimo_id_fkey"
            columns: ["nivel_minimo_id"]
            isOneToOne: false
            referencedRelation: "parceiro_niveis"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_conquistas: {
        Row: {
          alcancado_em: string
          campanha_id: string
          entregue_em: string | null
          entregue_por: string | null
          id: string
          observacao: string | null
          parceiro_id: string
          status: string
          valor_apurado: number
        }
        ComputedFields: never
        Insert: {
          alcancado_em?: string
          campanha_id: string
          entregue_em?: string | null
          entregue_por?: string | null
          id?: string
          observacao?: string | null
          parceiro_id: string
          status?: string
          valor_apurado: number
        }
        Update: {
          alcancado_em?: string
          campanha_id?: string
          entregue_em?: string | null
          entregue_por?: string | null
          id?: string
          observacao?: string | null
          parceiro_id?: string
          status?: string
          valor_apurado?: number
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_conquistas_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "parceiro_campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_conquistas_entregue_por_fkey"
            columns: ["entregue_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_conquistas_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_creditos: {
        Row: {
          conquista_id: string | null
          created_at: string
          criado_por: string | null
          descricao: string
          expira_em: string | null
          id: string
          origem_parceiro_id: string | null
          os_id: string | null
          parceiro_id: string
          parceiro_orcamento_id: string | null
          tipo: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          conquista_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao: string
          expira_em?: string | null
          id?: string
          origem_parceiro_id?: string | null
          os_id?: string | null
          parceiro_id: string
          parceiro_orcamento_id?: string | null
          tipo: string
          valor: number
        }
        Update: {
          conquista_id?: string | null
          created_at?: string
          criado_por?: string | null
          descricao?: string
          expira_em?: string | null
          id?: string
          origem_parceiro_id?: string | null
          os_id?: string | null
          parceiro_id?: string
          parceiro_orcamento_id?: string | null
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_creditos_conquista_id_fkey"
            columns: ["conquista_id"]
            isOneToOne: false
            referencedRelation: "parceiro_conquistas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_origem_parceiro_id_fkey"
            columns: ["origem_parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_creditos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_creditos_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_creditos_parceiro_orcamento_id_fkey"
            columns: ["parceiro_orcamento_id"]
            isOneToOne: false
            referencedRelation: "parceiro_orcamentos"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_niveis: {
        Row: {
          beneficios: string[]
          cashback_pct: number
          compra_minima_90d: number
          cor: string
          created_at: string
          desconto_faixa_pct: number
          desconto_pct: number
          id: string
          nome: string
          ordem: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          beneficios?: string[]
          cashback_pct?: number
          compra_minima_90d?: number
          cor?: string
          created_at?: string
          desconto_faixa_pct?: number
          desconto_pct?: number
          id?: string
          nome: string
          ordem: number
          updated_at?: string
        }
        Update: {
          beneficios?: string[]
          cashback_pct?: number
          compra_minima_90d?: number
          cor?: string
          created_at?: string
          desconto_faixa_pct?: number
          desconto_pct?: number
          id?: string
          nome?: string
          ordem?: number
          updated_at?: string
        }
        Relationships: []
      }
      parceiro_ofertas: {
        Row: {
          ativa: boolean
          created_at: string
          created_by: string | null
          exibir_popup: boolean
          fim: string
          id: string
          inicio: string
          mensagem: string
          nivel_minimo_id: string | null
          preco_oferta: number | null
          produto_id: string | null
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          exibir_popup?: boolean
          fim: string
          id?: string
          inicio?: string
          mensagem: string
          nivel_minimo_id?: string | null
          preco_oferta?: number | null
          produto_id?: string | null
          titulo: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          created_at?: string
          created_by?: string | null
          exibir_popup?: boolean
          fim?: string
          id?: string
          inicio?: string
          mensagem?: string
          nivel_minimo_id?: string | null
          preco_oferta?: number | null
          produto_id?: string | null
          titulo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_ofertas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_nivel_minimo_id_fkey"
            columns: ["nivel_minimo_id"]
            isOneToOne: false
            referencedRelation: "parceiro_niveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_ofertas_vistas: {
        Row: {
          oferta_id: string
          parceiro_id: string
          vista_em: string
        }
        ComputedFields: never
        Insert: {
          oferta_id: string
          parceiro_id: string
          vista_em?: string
        }
        Update: {
          oferta_id?: string
          parceiro_id?: string
          vista_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_ofertas_vistas_oferta_id_fkey"
            columns: ["oferta_id"]
            isOneToOne: false
            referencedRelation: "parceiro_ofertas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_ofertas_vistas_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_orcamento_itens: {
        Row: {
          acabamento: string | null
          altura: number | null
          created_at: string
          descricao: string
          id: string
          largura: number | null
          orcamento_id: string
          ordem: number
          preco_venda_unidade: number
          produto_id: string | null
          quantidade: number
          unidade: string
        }
        ComputedFields: never
        Insert: {
          acabamento?: string | null
          altura?: number | null
          created_at?: string
          descricao: string
          id?: string
          largura?: number | null
          orcamento_id: string
          ordem?: number
          preco_venda_unidade?: number
          produto_id?: string | null
          quantidade?: number
          unidade?: string
        }
        Update: {
          acabamento?: string | null
          altura?: number | null
          created_at?: string
          descricao?: string
          id?: string
          largura?: number | null
          orcamento_id?: string
          ordem?: number
          preco_venda_unidade?: number
          produto_id?: string | null
          quantidade?: number
          unidade?: string
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "parceiro_orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "parceiro_orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "parceiro_orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiro_orcamentos: {
        Row: {
          cliente_documento: string | null
          cliente_email: string | null
          cliente_nome: string
          cliente_telefone: string | null
          created_at: string
          credito_usado: number
          id: string
          numero: number
          observacoes: string | null
          os_id: string | null
          pagamento_modelo: string | null
          parceiro_id: string
          pedido_orcamento_id: string | null
          prazo: string
          status: string
          titulo: string
          total_pedido: number | null
          updated_at: string
          validade_dias: number
          venda_direta: boolean
        }
        ComputedFields: never
        Insert: {
          cliente_documento?: string | null
          cliente_email?: string | null
          cliente_nome: string
          cliente_telefone?: string | null
          created_at?: string
          credito_usado?: number
          id?: string
          numero: number
          observacoes?: string | null
          os_id?: string | null
          pagamento_modelo?: string | null
          parceiro_id: string
          pedido_orcamento_id?: string | null
          prazo?: string
          status?: string
          titulo: string
          total_pedido?: number | null
          updated_at?: string
          validade_dias?: number
          venda_direta?: boolean
        }
        Update: {
          cliente_documento?: string | null
          cliente_email?: string | null
          cliente_nome?: string
          cliente_telefone?: string | null
          created_at?: string
          credito_usado?: number
          id?: string
          numero?: number
          observacoes?: string | null
          os_id?: string | null
          pagamento_modelo?: string | null
          parceiro_id?: string
          pedido_orcamento_id?: string | null
          prazo?: string
          status?: string
          titulo?: string
          total_pedido?: number | null
          updated_at?: string
          validade_dias?: number
          venda_direta?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_parceiro_id_fkey"
            columns: ["parceiro_id"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_pedido_orcamento_id_fkey"
            columns: ["pedido_orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_pedido_orcamento_id_fkey"
            columns: ["pedido_orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_pedido_orcamento_id_fkey"
            columns: ["pedido_orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_pedido_orcamento_id_fkey"
            columns: ["pedido_orcamento_id"]
            isOneToOne: true
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_pedido_orcamento_id_fkey"
            columns: ["pedido_orcamento_id"]
            isOneToOne: true
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiro_orcamentos_prazo_fkey"
            columns: ["prazo"]
            isOneToOne: false
            referencedRelation: "prazos_de_entrega"
            referencedColumns: ["chave"]
          },
        ]
      }
      parceiro_programa: {
        Row: {
          atendente_padrao_id: string | null
          boas_vindas_ativa: boolean
          boas_vindas_pct: number
          boas_vindas_teto: number
          boas_vindas_validade_dias: number
          credito_max_pct_pedido: number
          entrada_ativa: boolean
          entrada_max_pct_pedido: number
          entrada_pedido_minimo: number
          entrada_validade_dias: number
          entrada_valor: number
          id: boolean
          indicacao_ativa: boolean
          indicacao_compras: number
          indicacao_pct: number
          indicacao_teto: number
          lembrete_credito_ativo: boolean
          lembrete_credito_dias: number
          lembrete_equipe_ativo: boolean
          lembrete_equipe_horas: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          atendente_padrao_id?: string | null
          boas_vindas_ativa?: boolean
          boas_vindas_pct?: number
          boas_vindas_teto?: number
          boas_vindas_validade_dias?: number
          credito_max_pct_pedido?: number
          entrada_ativa?: boolean
          entrada_max_pct_pedido?: number
          entrada_pedido_minimo?: number
          entrada_validade_dias?: number
          entrada_valor?: number
          id?: boolean
          indicacao_ativa?: boolean
          indicacao_compras?: number
          indicacao_pct?: number
          indicacao_teto?: number
          lembrete_credito_ativo?: boolean
          lembrete_credito_dias?: number
          lembrete_equipe_ativo?: boolean
          lembrete_equipe_horas?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          atendente_padrao_id?: string | null
          boas_vindas_ativa?: boolean
          boas_vindas_pct?: number
          boas_vindas_teto?: number
          boas_vindas_validade_dias?: number
          credito_max_pct_pedido?: number
          entrada_ativa?: boolean
          entrada_max_pct_pedido?: number
          entrada_pedido_minimo?: number
          entrada_validade_dias?: number
          entrada_valor?: number
          id?: boolean
          indicacao_ativa?: boolean
          indicacao_compras?: number
          indicacao_pct?: number
          indicacao_teto?: number
          lembrete_credito_ativo?: boolean
          lembrete_credito_dias?: number
          lembrete_equipe_ativo?: boolean
          lembrete_equipe_horas?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parceiro_programa_atendente_padrao_id_fkey"
            columns: ["atendente_padrao_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      parceiros: {
        Row: {
          cliente_id: string
          codigo_convite: string | null
          comprovacao_url: string | null
          created_at: string
          created_by: string | null
          e_teste: boolean
          id: string
          indicado_em: string | null
          indicado_por: string | null
          marca_cidade: string | null
          marca_cor: string
          marca_documento: string | null
          marca_email: string | null
          marca_endereco: string | null
          marca_estado: string | null
          marca_logo_path: string | null
          marca_nome: string | null
          marca_rodape: string | null
          marca_telefone: string | null
          nao_receber_avisos_em: string | null
          nivel_fixo_id: string | null
          origem_cadastro: Json | null
          ramo_atuacao: string | null
          ramo_outro: string | null
          responsavel_id: string | null
          status: string
          ultimo_acesso_em: string | null
          updated_at: string
          usuario_id: string | null
          validacao_nota: string | null
          validado_em: string | null
          validado_por: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          codigo_convite?: string | null
          comprovacao_url?: string | null
          created_at?: string
          created_by?: string | null
          e_teste?: boolean
          id?: string
          indicado_em?: string | null
          indicado_por?: string | null
          marca_cidade?: string | null
          marca_cor?: string
          marca_documento?: string | null
          marca_email?: string | null
          marca_endereco?: string | null
          marca_estado?: string | null
          marca_logo_path?: string | null
          marca_nome?: string | null
          marca_rodape?: string | null
          marca_telefone?: string | null
          nao_receber_avisos_em?: string | null
          nivel_fixo_id?: string | null
          origem_cadastro?: Json | null
          ramo_atuacao?: string | null
          ramo_outro?: string | null
          responsavel_id?: string | null
          status?: string
          ultimo_acesso_em?: string | null
          updated_at?: string
          usuario_id?: string | null
          validacao_nota?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Update: {
          cliente_id?: string
          codigo_convite?: string | null
          comprovacao_url?: string | null
          created_at?: string
          created_by?: string | null
          e_teste?: boolean
          id?: string
          indicado_em?: string | null
          indicado_por?: string | null
          marca_cidade?: string | null
          marca_cor?: string
          marca_documento?: string | null
          marca_email?: string | null
          marca_endereco?: string | null
          marca_estado?: string | null
          marca_logo_path?: string | null
          marca_nome?: string | null
          marca_rodape?: string | null
          marca_telefone?: string | null
          nao_receber_avisos_em?: string | null
          nivel_fixo_id?: string | null
          origem_cadastro?: Json | null
          ramo_atuacao?: string | null
          ramo_outro?: string | null
          responsavel_id?: string | null
          status?: string
          ultimo_acesso_em?: string | null
          updated_at?: string
          usuario_id?: string | null
          validacao_nota?: string | null
          validado_em?: string | null
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parceiros_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiros_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "parceiros_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiros_indicado_por_fkey"
            columns: ["indicado_por"]
            isOneToOne: false
            referencedRelation: "parceiros"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiros_nivel_fixo_id_fkey"
            columns: ["nivel_fixo_id"]
            isOneToOne: false
            referencedRelation: "parceiro_niveis"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiros_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiros_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: true
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parceiros_validado_por_fkey"
            columns: ["validado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      parcelas_receber: {
        Row: {
          conta_id: string
          created_at: string
          id: string
          parcela: number
          status: string
          valor: number
          vencimento: string | null
        }
        ComputedFields: never
        Insert: {
          conta_id: string
          created_at?: string
          id?: string
          parcela: number
          status?: string
          valor: number
          vencimento?: string | null
        }
        Update: {
          conta_id?: string
          created_at?: string
          id?: string
          parcela?: number
          status?: string
          valor?: number
          vencimento?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "parcelas_receber_conta_id_fkey"
            columns: ["conta_id"]
            isOneToOne: false
            referencedRelation: "contas_receber"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_compra_itens: {
        Row: {
          created_at: string
          custo_unitario: number
          id: string
          material_id: string
          pedido_id: string
          quantidade: number
          quantidade_recebida: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo_unitario: number
          id?: string
          material_id: string
          pedido_id: string
          quantidade: number
          quantidade_recebida?: number
        }
        Update: {
          created_at?: string
          custo_unitario?: number
          id?: string
          material_id?: string
          pedido_id?: string
          quantidade?: number
          quantidade_recebida?: number
        }
        Relationships: [
          {
            foreignKeyName: "pedido_compra_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_compra_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_compra_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedido_compra_itens_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "pedido_compra_itens_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos_compra"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos_compra: {
        Row: {
          created_at: string
          created_by: string | null
          fornecedor: string
          id: string
          numero: number
          observacoes: string | null
          os_id: string | null
          previsao_entrega: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          fornecedor: string
          id?: string
          numero?: number
          observacoes?: string | null
          os_id?: string | null
          previsao_entrega?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          fornecedor?: string
          id?: string
          numero?: number
          observacoes?: string | null
          os_id?: string | null
          previsao_entrega?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pedidos_compra_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      perfil_permissoes: {
        Row: {
          created_at: string
          perfil: string
          permissao: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          perfil: string
          permissao: string
        }
        Update: {
          created_at?: string
          perfil?: string
          permissao?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfil_permissoes_permissao_fkey"
            columns: ["permissao"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["chave"]
          },
        ]
      }
      permissoes: {
        Row: {
          chave: string
          created_at: string
          descricao: string
          dominio: string
        }
        ComputedFields: never
        Insert: {
          chave: string
          created_at?: string
          descricao: string
          dominio: string
        }
        Update: {
          chave?: string
          created_at?: string
          descricao?: string
          dominio?: string
        }
        Relationships: []
      }
      permissoes_excecoes: {
        Row: {
          concede: boolean
          created_at: string
          criado_por: string | null
          expira_em: string | null
          motivo: string
          permissao: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          concede: boolean
          created_at?: string
          criado_por?: string | null
          expira_em?: string | null
          motivo: string
          permissao: string
          usuario_id: string
        }
        Update: {
          concede?: boolean
          created_at?: string
          criado_por?: string | null
          expira_em?: string | null
          motivo?: string
          permissao?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "permissoes_excecoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permissoes_excecoes_permissao_fkey"
            columns: ["permissao"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["chave"]
          },
          {
            foreignKeyName: "permissoes_excecoes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      permissoes_excecoes_historico: {
        Row: {
          acao: string
          antes: Json | null
          autor_id: string | null
          autor_nome: string | null
          concede: boolean | null
          expira_em: string | null
          id: number
          motivo: string | null
          permissao: string
          quando: string
          usuario_id: string
          usuario_nome: string | null
        }
        ComputedFields: never
        Insert: {
          acao: string
          antes?: Json | null
          autor_id?: string | null
          autor_nome?: string | null
          concede?: boolean | null
          expira_em?: string | null
          id?: never
          motivo?: string | null
          permissao: string
          quando?: string
          usuario_id: string
          usuario_nome?: string | null
        }
        Update: {
          acao?: string
          antes?: Json | null
          autor_id?: string | null
          autor_nome?: string | null
          concede?: boolean | null
          expira_em?: string | null
          id?: never
          motivo?: string | null
          permissao?: string
          quando?: string
          usuario_id?: string
          usuario_nome?: string | null
        }
        Relationships: []
      }
      portal_cliente_acessos: {
        Row: {
          ativo: boolean
          cliente_id: string
          created_at: string
          id: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          cliente_id: string
          created_at?: string
          id?: string
          usuario_id?: string | null
        }
        Update: {
          ativo?: boolean
          cliente_id?: string
          created_at?: string
          id?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_cliente_acessos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_acessos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "portal_cliente_acessos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_cliente_links: {
        Row: {
          cliente_id: string
          criado_em: string
          criado_por: string | null
          expira_em: string
          id: string
          revogado_em: string | null
          revogado_por: string | null
          token_hash: string
          ultimo_acesso_em: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          criado_em?: string
          criado_por?: string | null
          expira_em: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          token_hash: string
          ultimo_acesso_em?: string | null
        }
        Update: {
          cliente_id?: string
          criado_em?: string
          criado_por?: string | null
          expira_em?: string
          id?: string
          revogado_em?: string | null
          revogado_por?: string | null
          token_hash?: string
          ultimo_acesso_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_cliente_links_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_links_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "portal_cliente_links_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_links_revogado_por_fkey"
            columns: ["revogado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      portal_cliente_solicitacoes: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          mensagem: string
          orcamento_id: string | null
          os_id: string | null
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          mensagem: string
          orcamento_id?: string | null
          os_id?: string | null
          status?: string
          tipo: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          mensagem?: string
          orcamento_id?: string | null
          os_id?: string | null
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "portal_cliente_solicitacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_cliente_solicitacoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      portal_comprovantes: {
        Row: {
          caminho: string
          cliente_id: string
          conferido_em: string | null
          conferido_por: string | null
          created_at: string
          enviado_por: string | null
          id: string
          link_id: string | null
          mime_type: string | null
          nome: string
          nota_da_conferencia: string | null
          observacao: string | null
          origem: string
          os_id: string | null
          situacao: string
          solicitacao_id: string | null
          tamanho_bytes: number | null
        }
        ComputedFields: never
        Insert: {
          caminho: string
          cliente_id: string
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          enviado_por?: string | null
          id?: string
          link_id?: string | null
          mime_type?: string | null
          nome: string
          nota_da_conferencia?: string | null
          observacao?: string | null
          origem: string
          os_id?: string | null
          situacao?: string
          solicitacao_id?: string | null
          tamanho_bytes?: number | null
        }
        Update: {
          caminho?: string
          cliente_id?: string
          conferido_em?: string | null
          conferido_por?: string | null
          created_at?: string
          enviado_por?: string | null
          id?: string
          link_id?: string | null
          mime_type?: string | null
          nome?: string
          nota_da_conferencia?: string | null
          observacao?: string | null
          origem?: string
          os_id?: string | null
          situacao?: string
          solicitacao_id?: string | null
          tamanho_bytes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "portal_comprovantes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "portal_comprovantes_conferido_por_fkey"
            columns: ["conferido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_link_id_fkey"
            columns: ["link_id"]
            isOneToOne: false
            referencedRelation: "portal_cliente_links"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_comprovantes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "portal_comprovantes_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "portal_cliente_solicitacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_venda_garantias: {
        Row: {
          cliente_id: string | null
          created_at: string
          custo_previsto: number
          custo_real: number
          id: string
          os_id: string | null
          status: string
          ticket_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          custo_previsto?: number
          custo_real?: number
          id?: string
          os_id?: string | null
          status?: string
          ticket_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          custo_previsto?: number
          custo_real?: number
          id?: string
          os_id?: string | null
          status?: string
          ticket_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_garantias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_garantias_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "pos_venda_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_venda_oportunidades: {
        Row: {
          cliente_id: string | null
          created_at: string
          descricao: string | null
          id: string
          os_origem_id: string | null
          status: string
          valor_estimado: number | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          os_origem_id?: string | null
          status?: string
          valor_estimado?: number | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          os_origem_id?: string | null
          status?: string
          valor_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_oportunidades_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_oportunidades_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      pos_venda_pesquisas: {
        Row: {
          agendada_para: string
          cliente_id: string | null
          created_at: string
          enviada_em: string | null
          id: string
          os_id: string | null
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          agendada_para?: string
          cliente_id?: string | null
          created_at?: string
          enviada_em?: string | null
          id?: string
          os_id?: string | null
          status?: string
          tipo?: string
        }
        Update: {
          agendada_para?: string
          cliente_id?: string | null
          created_at?: string
          enviada_em?: string | null
          id?: string
          os_id?: string | null
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_pesquisas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_pesquisas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      pos_venda_respostas: {
        Row: {
          cliente_id: string | null
          comentario: string | null
          created_at: string
          id: string
          nota: number | null
          nps_classificacao: string | null
          pesquisa_id: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          comentario?: string | null
          created_at?: string
          id?: string
          nota?: number | null
          nps_classificacao?: never
          pesquisa_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          comentario?: string | null
          created_at?: string
          id?: string
          nota?: number | null
          nps_classificacao?: never
          pesquisa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_respostas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_respostas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pos_venda_respostas_pesquisa_id_fkey"
            columns: ["pesquisa_id"]
            isOneToOne: false
            referencedRelation: "pos_venda_pesquisas"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_venda_retornos: {
        Row: {
          cliente_id: string | null
          created_at: string
          id: string
          motivo: string | null
          os_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          motivo?: string | null
          os_id?: string | null
          status?: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          motivo?: string | null
          os_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_retornos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_retornos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      pos_venda_tickets: {
        Row: {
          cliente_id: string | null
          created_at: string
          descricao: string
          id: string
          os_id: string | null
          prazo_resolucao: string | null
          prioridade: string
          resolvido_em: string | null
          status: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          descricao: string
          id?: string
          os_id?: string | null
          prazo_resolucao?: string | null
          prioridade?: string
          resolvido_em?: string | null
          status?: string
          tipo?: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          descricao?: string
          id?: string
          os_id?: string | null
          prazo_resolucao?: string | null
          prioridade?: string
          resolvido_em?: string | null
          status?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "pos_venda_tickets_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "pos_venda_tickets_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      prazos_de_entrega: {
        Row: {
          ativo: boolean
          chave: string
          descricao: string | null
          nome: string
          ordem: number
          prioridade_os: number
          taxa_percentual: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          chave: string
          descricao?: string | null
          nome: string
          ordem?: number
          prioridade_os?: number
          taxa_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ativo?: boolean
          chave?: string
          descricao?: string | null
          nome?: string
          ordem?: number
          prioridade_os?: number
          taxa_percentual?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      precos_propostas: {
        Row: {
          created_at: string
          custo: number | null
          decidido_em: string | null
          decidido_por: string | null
          id: string
          margem_atual: number | null
          margem_minima: number | null
          margem_proposta: number | null
          motivo: string
          nota: string | null
          origem: string
          piso: number | null
          preco_atual: number
          preco_proposto: number
          produto_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custo?: number | null
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          margem_atual?: number | null
          margem_minima?: number | null
          margem_proposta?: number | null
          motivo: string
          nota?: string | null
          origem: string
          piso?: number | null
          preco_atual: number
          preco_proposto: number
          produto_id: string
          status?: string
        }
        Update: {
          created_at?: string
          custo?: number | null
          decidido_em?: string | null
          decidido_por?: string | null
          id?: string
          margem_atual?: number | null
          margem_minima?: number | null
          margem_proposta?: number | null
          motivo?: string
          nota?: string | null
          origem?: string
          piso?: number | null
          preco_atual?: number
          preco_proposto?: number
          produto_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "precos_propostas_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      processos: {
        Row: {
          ativo: boolean
          base_produtividade: string
          created_at: string
          descricao: string | null
          etapa: string
          id: string
          medida_cobrada: string | null
          medido_em: string | null
          nome: string
          pessoas: number
          produtividade_fonte: string | null
          produtividade_m_h: number | null
          produtividade_m2_h: number | null
          produtividade_origem: string
          produtividade_por_familia: NonNullable<Json>
          produto_servico_id: string | null
          setup_min: number
          sobra_cm: NonNullable<Json>
          tipo_maquina: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          base_produtividade?: string
          created_at?: string
          descricao?: string | null
          etapa?: string
          id?: string
          medida_cobrada?: string | null
          medido_em?: string | null
          nome: string
          pessoas?: number
          produtividade_fonte?: string | null
          produtividade_m_h?: number | null
          produtividade_m2_h?: number | null
          produtividade_origem?: string
          produtividade_por_familia?: NonNullable<Json>
          produto_servico_id?: string | null
          setup_min?: number
          sobra_cm?: NonNullable<Json>
          tipo_maquina?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          base_produtividade?: string
          created_at?: string
          descricao?: string | null
          etapa?: string
          id?: string
          medida_cobrada?: string | null
          medido_em?: string | null
          nome?: string
          pessoas?: number
          produtividade_fonte?: string | null
          produtividade_m_h?: number | null
          produtividade_m2_h?: number | null
          produtividade_origem?: string
          produtividade_por_familia?: NonNullable<Json>
          produto_servico_id?: string | null
          setup_min?: number
          sobra_cm?: NonNullable<Json>
          tipo_maquina?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "processos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "processos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "processos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "processos_produto_servico_id_fkey"
            columns: ["produto_servico_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_3d_apontamentos: {
        Row: {
          apontamento_id: string | null
          arquivo_log_id: string | null
          consumo_real_json: NonNullable<Json>
          created_at: string
          energia_real_kwh: number | null
          fim: string | null
          id: string
          inicio: string
          job_id: string
          observacao: string | null
          ocorrencia_id: string | null
          operador_id: string | null
          pausas: NonNullable<Json>
          percentual_consumido_antes_falha: number | null
          resultado: string
          tempo_real_segundos: number | null
        }
        ComputedFields: never
        Insert: {
          apontamento_id?: string | null
          arquivo_log_id?: string | null
          consumo_real_json?: NonNullable<Json>
          created_at?: string
          energia_real_kwh?: number | null
          fim?: string | null
          id?: string
          inicio?: string
          job_id: string
          observacao?: string | null
          ocorrencia_id?: string | null
          operador_id?: string | null
          pausas?: NonNullable<Json>
          percentual_consumido_antes_falha?: number | null
          resultado?: string
          tempo_real_segundos?: number | null
        }
        Update: {
          apontamento_id?: string | null
          arquivo_log_id?: string | null
          consumo_real_json?: NonNullable<Json>
          created_at?: string
          energia_real_kwh?: number | null
          fim?: string | null
          id?: string
          inicio?: string
          job_id?: string
          observacao?: string | null
          ocorrencia_id?: string | null
          operador_id?: string | null
          pausas?: NonNullable<Json>
          percentual_consumido_antes_falha?: number | null
          resultado?: string
          tempo_real_segundos?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "producao_3d_apontamentos_apontamento_id_fkey"
            columns: ["apontamento_id"]
            isOneToOne: false
            referencedRelation: "apontamentos_producao"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_apontamentos_arquivo_log_id_fkey"
            columns: ["arquivo_log_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_apontamentos_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "producao_3d_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_apontamentos_ocorrencia_id_fkey"
            columns: ["ocorrencia_id"]
            isOneToOne: false
            referencedRelation: "ocorrencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_apontamentos_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_3d_fechamentos: {
        Row: {
          causa_diferenca: string | null
          closed_at: string
          closed_by: string | null
          custo_previsto: number
          custo_real: number
          falhas: number
          id: string
          lucro_previsto: number
          lucro_real: number
          margem_prevista: number | null
          margem_real: number | null
          material_previsto_g: number
          material_real_g: number
          os_id: string
          os_item_id: string | null
          purga_prevista_g: number
          purga_real_g: number
          reimpressoes: number
          tempo_previsto_segundos: number
          tempo_real_segundos: number
        }
        ComputedFields: never
        Insert: {
          causa_diferenca?: string | null
          closed_at?: string
          closed_by?: string | null
          custo_previsto?: number
          custo_real?: number
          falhas?: number
          id?: string
          lucro_previsto?: number
          lucro_real?: number
          margem_prevista?: number | null
          margem_real?: number | null
          material_previsto_g?: number
          material_real_g?: number
          os_id: string
          os_item_id?: string | null
          purga_prevista_g?: number
          purga_real_g?: number
          reimpressoes?: number
          tempo_previsto_segundos?: number
          tempo_real_segundos?: number
        }
        Update: {
          causa_diferenca?: string | null
          closed_at?: string
          closed_by?: string | null
          custo_previsto?: number
          custo_real?: number
          falhas?: number
          id?: string
          lucro_previsto?: number
          lucro_real?: number
          margem_prevista?: number | null
          margem_real?: number | null
          material_previsto_g?: number
          material_real_g?: number
          os_id?: string
          os_item_id?: string | null
          purga_prevista_g?: number
          purga_real_g?: number
          reimpressoes?: number
          tempo_previsto_segundos?: number
          tempo_real_segundos?: number
        }
        Relationships: [
          {
            foreignKeyName: "producao_3d_fechamentos_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_fechamentos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      producao_3d_jobs: {
        Row: {
          agenda_id: string | null
          created_at: string
          custo_previsto_snapshot: NonNullable<Json>
          custo_real_snapshot: NonNullable<Json>
          id: string
          maquina_id: string | null
          orcamento_3d_id: string | null
          os_id: string
          os_item_id: string | null
          placa_id: string | null
          repeticao: number
          status: string
        }
        ComputedFields: never
        Insert: {
          agenda_id?: string | null
          created_at?: string
          custo_previsto_snapshot?: NonNullable<Json>
          custo_real_snapshot?: NonNullable<Json>
          id?: string
          maquina_id?: string | null
          orcamento_3d_id?: string | null
          os_id: string
          os_item_id?: string | null
          placa_id?: string | null
          repeticao?: number
          status?: string
        }
        Update: {
          agenda_id?: string | null
          created_at?: string
          custo_previsto_snapshot?: NonNullable<Json>
          custo_real_snapshot?: NonNullable<Json>
          id?: string
          maquina_id?: string | null
          orcamento_3d_id?: string | null
          os_id?: string
          os_item_id?: string | null
          placa_id?: string | null
          repeticao?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "producao_3d_jobs_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "agenda_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_agenda_id_fkey"
            columns: ["agenda_id"]
            isOneToOne: false
            referencedRelation: "maquinas_agenda"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_orcamento_3d_id_fkey"
            columns: ["orcamento_3d_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_3d"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "producao_3d_jobs_placa_id_fkey"
            columns: ["placa_id"]
            isOneToOne: false
            referencedRelation: "orcamento_3d_placas"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_acabamentos: {
        Row: {
          acabamento_id: string
          created_at: string
          obrigatorio: boolean
          padrao: boolean
          produto_id: string
        }
        ComputedFields: never
        Insert: {
          acabamento_id: string
          created_at?: string
          obrigatorio?: boolean
          padrao?: boolean
          produto_id: string
        }
        Update: {
          acabamento_id?: string
          created_at?: string
          obrigatorio?: boolean
          padrao?: boolean
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_acabamentos_acabamento_id_fkey"
            columns: ["acabamento_id"]
            isOneToOne: false
            referencedRelation: "acabamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_acabamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_acabamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_acabamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_acabamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_acabamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_acabamentos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_concorrentes: {
        Row: {
          coletado_em: string
          concorrente: string
          created_at: string
          created_by: string | null
          fonte: string | null
          id: string
          preco: number
          produto_id: string
          tipo_preco: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          coletado_em?: string
          concorrente: string
          created_at?: string
          created_by?: string | null
          fonte?: string | null
          id?: string
          preco: number
          produto_id: string
          tipo_preco?: string
          updated_at?: string
        }
        Update: {
          coletado_em?: string
          concorrente?: string
          created_at?: string
          created_by?: string | null
          fonte?: string | null
          id?: string
          preco?: number
          produto_id?: string
          tipo_preco?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_concorrentes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_concorrentes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_concorrentes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_concorrentes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_concorrentes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_concorrentes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_faixas_preco: {
        Row: {
          created_at: string
          id: string
          observacao: string | null
          preco_m2_referencia: number | null
          preco_unitario: number
          produto_id: string
          quantidade_minima: number
          vigencia_fim: string | null
          vigencia_inicio: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          observacao?: string | null
          preco_m2_referencia?: number | null
          preco_unitario: number
          produto_id: string
          quantidade_minima: number
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          observacao?: string | null
          preco_m2_referencia?: number | null
          preco_unitario?: number
          produto_id?: string
          quantidade_minima?: number
          vigencia_fim?: string | null
          vigencia_inicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produto_faixas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_faixas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_faixas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_faixas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_faixas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_faixas_preco_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_ficha: {
        Row: {
          altura_padrao_m: number | null
          apelidos: string[]
          copias_padrao: number | null
          cst_ipi: string | null
          disponivel_pdv: boolean
          gera_comissao: boolean
          ia_como_medir: string | null
          ia_habilitado: boolean
          ia_perguntas: string | null
          ia_personalidade: string | null
          ia_revisado_em: string | null
          ia_revisado_por: string | null
          ipi_percentual: number | null
          largura_padrao_m: number | null
          ncm: string | null
          prazo_producao_dias: number | null
          produto_id: string
          subfamilia: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          altura_padrao_m?: number | null
          apelidos?: string[]
          copias_padrao?: number | null
          cst_ipi?: string | null
          disponivel_pdv?: boolean
          gera_comissao?: boolean
          ia_como_medir?: string | null
          ia_habilitado?: boolean
          ia_perguntas?: string | null
          ia_personalidade?: string | null
          ia_revisado_em?: string | null
          ia_revisado_por?: string | null
          ipi_percentual?: number | null
          largura_padrao_m?: number | null
          ncm?: string | null
          prazo_producao_dias?: number | null
          produto_id: string
          subfamilia?: string | null
          updated_at?: string
        }
        Update: {
          altura_padrao_m?: number | null
          apelidos?: string[]
          copias_padrao?: number | null
          cst_ipi?: string | null
          disponivel_pdv?: boolean
          gera_comissao?: boolean
          ia_como_medir?: string | null
          ia_habilitado?: boolean
          ia_perguntas?: string | null
          ia_personalidade?: string | null
          ia_revisado_em?: string | null
          ia_revisado_por?: string | null
          ipi_percentual?: number | null
          largura_padrao_m?: number | null
          ncm?: string | null
          prazo_producao_dias?: number | null
          produto_id?: string
          subfamilia?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_ficha_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_ficha_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_ficha_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_ficha_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_ficha_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_ficha_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_formulas: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          material_id: string
          ordem: number
          produto_id: string
          script: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          material_id: string
          ordem?: number
          produto_id: string
          script: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          material_id?: string
          ordem?: number
          produto_id?: string
          script?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_formulas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_formulas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_formulas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_formulas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "produto_formulas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_formulas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_formulas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_formulas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_formulas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_formulas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_foto_reservas: {
        Row: {
          por: string | null
          produto_id: string
          reservado_em: string
        }
        ComputedFields: never
        Insert: {
          por?: string | null
          produto_id: string
          reservado_em?: string
        }
        Update: {
          por?: string | null
          produto_id?: string
          reservado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_foto_reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_foto_reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_foto_reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_foto_reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_foto_reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_foto_reservas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_imagens: {
        Row: {
          capa: boolean
          created_at: string
          created_by: string | null
          id: string
          legenda: string | null
          ordem: number
          origem: string
          produto_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          capa?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          legenda?: string | null
          ordem?: number
          origem?: string
          produto_id: string
          url: string
        }
        Update: {
          capa?: boolean
          created_at?: string
          created_by?: string | null
          id?: string
          legenda?: string | null
          ordem?: number
          origem?: string
          produto_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_imagens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_materiais: {
        Row: {
          created_at: string
          id: string
          material_id: string
          observacao: string | null
          por_peca: boolean
          produto_id: string
          quantidade_por_unidade: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          material_id: string
          observacao?: string | null
          por_peca?: boolean
          produto_id: string
          quantidade_por_unidade?: number
        }
        Update: {
          created_at?: string
          id?: string
          material_id?: string
          observacao?: string | null
          por_peca?: boolean
          produto_id?: string
          quantidade_por_unidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "produto_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_materiais_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "produto_materiais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_materiais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_materiais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_materiais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_materiais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_materiais_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_perguntas: {
        Row: {
          acoes: NonNullable<Json>
          created_at: string
          descricao: string | null
          finalidade: string
          ia_instrucao: string | null
          ia_modo: string
          ia_resposta: string | null
          id: string
          nao_perguntar: boolean
          obrigatoria: boolean
          ordem: number
          pergunta: string
          produto_id: string
          resposta_padrao: string | null
          respostas: NonNullable<Json>
          tipo_resposta: string
        }
        ComputedFields: never
        Insert: {
          acoes?: NonNullable<Json>
          created_at?: string
          descricao?: string | null
          finalidade?: string
          ia_instrucao?: string | null
          ia_modo?: string
          ia_resposta?: string | null
          id?: string
          nao_perguntar?: boolean
          obrigatoria?: boolean
          ordem?: number
          pergunta: string
          produto_id: string
          resposta_padrao?: string | null
          respostas?: NonNullable<Json>
          tipo_resposta?: string
        }
        Update: {
          acoes?: NonNullable<Json>
          created_at?: string
          descricao?: string | null
          finalidade?: string
          ia_instrucao?: string | null
          ia_modo?: string
          ia_resposta?: string | null
          id?: string
          nao_perguntar?: boolean
          obrigatoria?: boolean
          ordem?: number
          pergunta?: string
          produto_id?: string
          resposta_padrao?: string | null
          respostas?: NonNullable<Json>
          tipo_resposta?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_perguntas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_perguntas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_perguntas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_perguntas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_perguntas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_perguntas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_precificacao: {
        Row: {
          ativo: boolean
          created_at: string
          custo_indireto: number
          custo_mao_obra: number
          custo_maquina: number
          custo_material: number
          id: string
          maquina_id: string | null
          margem_percentual: number
          material_id: string | null
          nome: string
          preco_calculado: number
          produto_id: string
          quantidade_base: number
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          custo_indireto?: number
          custo_mao_obra?: number
          custo_maquina?: number
          custo_material?: number
          id?: string
          maquina_id?: string | null
          margem_percentual?: number
          material_id?: string | null
          nome: string
          preco_calculado?: number
          produto_id: string
          quantidade_base?: number
          unidade?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          custo_indireto?: number
          custo_mao_obra?: number
          custo_maquina?: number
          custo_material?: number
          id?: string
          maquina_id?: string | null
          margem_percentual?: number
          material_id?: string | null
          nome?: string
          preco_calculado?: number
          produto_id?: string
          quantidade_base?: number
          unidade?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_precificacao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "produto_precificacao_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "produto_precificacao_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_precificacao_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_precificacao_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precificacao_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_precos: {
        Row: {
          area_minima_cobrada: number | null
          custo_medio: number | null
          margem_minima: number | null
          margem_sugerida: number | null
          preco_base: number | null
          preco_minimo: number | null
          preco_parceiro: number | null
          preco_publico: number | null
          preco_sugerido: number | null
          produto_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_minima_cobrada?: number | null
          custo_medio?: number | null
          margem_minima?: number | null
          margem_sugerida?: number | null
          preco_base?: number | null
          preco_minimo?: number | null
          preco_parceiro?: number | null
          preco_publico?: number | null
          preco_sugerido?: number | null
          produto_id: string
          updated_at?: string
        }
        Update: {
          area_minima_cobrada?: number | null
          custo_medio?: number | null
          margem_minima?: number | null
          margem_sugerida?: number | null
          preco_base?: number | null
          preco_minimo?: number | null
          preco_parceiro?: number | null
          preco_publico?: number | null
          preco_sugerido?: number | null
          produto_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: true
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_precos_cliente: {
        Row: {
          cliente_id: string
          created_at: string
          created_by: string | null
          id: string
          observacao: string | null
          preco: number
          produto_id: string
        }
        ComputedFields: never
        Insert: {
          cliente_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          observacao?: string | null
          preco: number
          produto_id: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          observacao?: string | null
          preco?: number
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_precos_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_precos_cliente_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_processos: {
        Row: {
          created_at: string
          id: string
          ordem: number
          processo_id: string
          produto_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ordem?: number
          processo_id: string
          produto_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ordem?: number
          processo_id?: string
          produto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_processos_processo_id_fkey"
            columns: ["processo_id"]
            isOneToOne: false
            referencedRelation: "processos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_processos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_processos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_processos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_processos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_processos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_processos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_tamanhos: {
        Row: {
          altura: number
          created_at: string
          id: string
          largura: number
          nome: string
          ordem: number
          padrao: boolean
          produto_id: string
          quando_usar: string | null
        }
        ComputedFields: never
        Insert: {
          altura: number
          created_at?: string
          id?: string
          largura: number
          nome: string
          ordem?: number
          padrao?: boolean
          produto_id: string
          quando_usar?: string | null
        }
        Update: {
          altura?: number
          created_at?: string
          id?: string
          largura?: number
          nome?: string
          ordem?: number
          padrao?: boolean
          produto_id?: string
          quando_usar?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produto_tamanhos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_tamanhos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_tamanhos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_tamanhos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_tamanhos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_tamanhos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_terceirizados: {
        Row: {
          base: string
          created_at: string
          descricao: string
          fornecedor_id: string | null
          id: string
          observacao: string | null
          ordem: number
          produto_id: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          base?: string
          created_at?: string
          descricao: string
          fornecedor_id?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          produto_id: string
          valor: number
        }
        Update: {
          base?: string
          created_at?: string
          descricao?: string
          fornecedor_id?: string | null
          id?: string
          observacao?: string | null
          ordem?: number
          produto_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "produto_terceirizados_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_terceirizados_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_terceirizados_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "produto_terceirizados_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_terceirizados_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_terceirizados_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_terceirizados_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          acima_de_m2: number | null
          area_minima_cobrada: number | null
          ativo: boolean
          categoria: Database["public"]["Enums"]["categoria_produto"]
          created_at: string
          custo_medio: number
          descricao: string | null
          espacamento_pecas_m: number
          exigencias: string | null
          familia: string | null
          id: string
          imagem_url: string | null
          maquina_padrao_id: string | null
          margem_minima: number
          margem_sugerida: number | null
          material_principal_id: string | null
          nome: string
          observacoes_internas: string | null
          preco_base: number | null
          preco_minimo: number | null
          preco_parceiro: number | null
          preco_parceiro_acima: number | null
          preco_publico: number | null
          preco_sugerido: number | null
          sku: string | null
          sugestoes_operacionais: NonNullable<Json>
          tempo_producao_min: number | null
          tipo: Database["public"]["Enums"]["tipo_item"]
          unidade: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          acima_de_m2?: number | null
          area_minima_cobrada?: number | null
          ativo?: boolean
          categoria?: Database["public"]["Enums"]["categoria_produto"]
          created_at?: string
          custo_medio?: number
          descricao?: string | null
          espacamento_pecas_m?: number
          exigencias?: string | null
          familia?: string | null
          id?: string
          imagem_url?: string | null
          maquina_padrao_id?: string | null
          margem_minima?: number
          margem_sugerida?: number | null
          material_principal_id?: string | null
          nome: string
          observacoes_internas?: string | null
          preco_base?: number | null
          preco_minimo?: number | null
          preco_parceiro?: number | null
          preco_parceiro_acima?: number | null
          preco_publico?: number | null
          preco_sugerido?: number | null
          sku?: string | null
          sugestoes_operacionais?: NonNullable<Json>
          tempo_producao_min?: number | null
          tipo?: Database["public"]["Enums"]["tipo_item"]
          unidade?: string
          updated_at?: string
        }
        Update: {
          acima_de_m2?: number | null
          area_minima_cobrada?: number | null
          ativo?: boolean
          categoria?: Database["public"]["Enums"]["categoria_produto"]
          created_at?: string
          custo_medio?: number
          descricao?: string | null
          espacamento_pecas_m?: number
          exigencias?: string | null
          familia?: string | null
          id?: string
          imagem_url?: string | null
          maquina_padrao_id?: string | null
          margem_minima?: number
          margem_sugerida?: number | null
          material_principal_id?: string | null
          nome?: string
          observacoes_internas?: string | null
          preco_base?: number | null
          preco_minimo?: number | null
          preco_parceiro?: number | null
          preco_parceiro_acima?: number | null
          preco_publico?: number | null
          preco_sugerido?: number | null
          sku?: string | null
          sugestoes_operacionais?: NonNullable<Json>
          tempo_producao_min?: number | null
          tipo?: Database["public"]["Enums"]["tipo_item"]
          unidade?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      qualidade_checklists: {
        Row: {
          ativo: boolean
          categoria: string | null
          created_at: string
          id: string
          itens: NonNullable<Json>
          operacao: string | null
          produto_id: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          id?: string
          itens?: NonNullable<Json>
          operacao?: string | null
          produto_id?: string | null
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          id?: string
          itens?: NonNullable<Json>
          operacao?: string | null
          produto_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qualidade_checklists_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "qualidade_checklists_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "qualidade_checklists_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_checklists_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_checklists_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_checklists_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      qualidade_inspecoes: {
        Row: {
          checklist_id: string | null
          created_at: string
          data: string
          fotos: NonNullable<Json>
          id: string
          observacao: string | null
          os_id: string
          os_item_id: string | null
          responsavel_id: string | null
          respostas: NonNullable<Json>
          resultado: string
          tarefa_id: string | null
        }
        ComputedFields: never
        Insert: {
          checklist_id?: string | null
          created_at?: string
          data?: string
          fotos?: NonNullable<Json>
          id?: string
          observacao?: string | null
          os_id: string
          os_item_id?: string | null
          responsavel_id?: string | null
          respostas?: NonNullable<Json>
          resultado: string
          tarefa_id?: string | null
        }
        Update: {
          checklist_id?: string | null
          created_at?: string
          data?: string
          fotos?: NonNullable<Json>
          id?: string
          observacao?: string | null
          os_id?: string
          os_item_id?: string | null
          responsavel_id?: string | null
          respostas?: NonNullable<Json>
          resultado?: string
          tarefa_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "qualidade_inspecoes_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "qualidade_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "os_tarefas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qualidade_inspecoes_tarefa_id_fkey"
            columns: ["tarefa_id"]
            isOneToOne: false
            referencedRelation: "vw_tarefas_kanban"
            referencedColumns: ["id"]
          },
        ]
      }
      reembolsos: {
        Row: {
          categoria: string
          comprovante_path: string
          conta_pagar_id: string | null
          cor: string
          created_at: string
          custo_os_id: string | null
          data_compra: string
          decidido_em: string | null
          decidido_por: string | null
          depois_do_fechamento: boolean
          descricao: string
          destino: string
          fornecedor: string | null
          id: string
          motivo_decisao: string | null
          numero: number
          os_id: string | null
          os_item_id: string | null
          pago_em: string | null
          solicitante_id: string
          status: string
          updated_at: string
          valor: number
        }
        ComputedFields: never
        Insert: {
          categoria: string
          comprovante_path: string
          conta_pagar_id?: string | null
          cor: string
          created_at?: string
          custo_os_id?: string | null
          data_compra: string
          decidido_em?: string | null
          decidido_por?: string | null
          depois_do_fechamento?: boolean
          descricao: string
          destino: string
          fornecedor?: string | null
          id?: string
          motivo_decisao?: string | null
          numero?: number
          os_id?: string | null
          os_item_id?: string | null
          pago_em?: string | null
          solicitante_id: string
          status?: string
          updated_at?: string
          valor: number
        }
        Update: {
          categoria?: string
          comprovante_path?: string
          conta_pagar_id?: string | null
          cor?: string
          created_at?: string
          custo_os_id?: string | null
          data_compra?: string
          decidido_em?: string | null
          decidido_por?: string | null
          depois_do_fechamento?: boolean
          descricao?: string
          destino?: string
          fornecedor?: string | null
          id?: string
          motivo_decisao?: string | null
          numero?: number
          os_id?: string | null
          os_item_id?: string | null
          pago_em?: string | null
          solicitante_id?: string
          status?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "reembolsos_conta_pagar_id_fkey"
            columns: ["conta_pagar_id"]
            isOneToOne: false
            referencedRelation: "contas_pagar"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_custo_os_id_fkey"
            columns: ["custo_os_id"]
            isOneToOne: false
            referencedRelation: "custos_operacionais_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "reembolsos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "reembolsos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reembolsos_solicitante_id_fkey"
            columns: ["solicitante_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      relatorios: {
        Row: {
          created_at: string
          descricao: string | null
          gerado_em: string | null
          grupo: string
          id: string
          nome: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          descricao?: string | null
          gerado_em?: string | null
          grupo: string
          id?: string
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          descricao?: string | null
          gerado_em?: string | null
          grupo?: string
          id?: string
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      respostas_rapidas: {
        Row: {
          ativo: boolean
          categoria: string
          created_at: string
          id: string
          texto: string
          titulo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          id?: string
          texto: string
          titulo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          categoria?: string
          created_at?: string
          id?: string
          texto?: string
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      rip_importacoes: {
        Row: {
          created_at: string
          fonte: string
          id: string
          linhas_atualizadas: number
          linhas_iguais: number
          linhas_lidas: number
          linhas_novas: number
          maquina_id: string
          origem: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fonte?: string
          id?: string
          linhas_atualizadas?: number
          linhas_iguais?: number
          linhas_lidas?: number
          linhas_novas?: number
          maquina_id: string
          origem: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string
          fonte?: string
          id?: string
          linhas_atualizadas?: number
          linhas_iguais?: number
          linhas_lidas?: number
          linhas_novas?: number
          maquina_id?: string
          origem?: string
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rip_importacoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_importacoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_importacoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_importacoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "rip_importacoes_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      rip_job_vinculos: {
        Row: {
          candidatos: NonNullable<Json>
          confianca: number | null
          created_at: string
          decidido_em: string | null
          decidido_por: string | null
          estado: string
          id: string
          item_descricao: string | null
          motivo_sem_orcamento: string | null
          motivos: string[]
          orcamento_id: string | null
          orcamento_item_id: string | null
          orcamento_numero: number | null
          orcamento_titulo: string | null
          origem: string | null
          os_id: string | null
          rip_job_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          candidatos?: NonNullable<Json>
          confianca?: number | null
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          estado: string
          id?: string
          item_descricao?: string | null
          motivo_sem_orcamento?: string | null
          motivos?: string[]
          orcamento_id?: string | null
          orcamento_item_id?: string | null
          orcamento_numero?: number | null
          orcamento_titulo?: string | null
          origem?: string | null
          os_id?: string | null
          rip_job_id: string
          updated_at?: string
        }
        Update: {
          candidatos?: NonNullable<Json>
          confianca?: number | null
          created_at?: string
          decidido_em?: string | null
          decidido_por?: string | null
          estado?: string
          id?: string
          item_descricao?: string | null
          motivo_sem_orcamento?: string | null
          motivos?: string[]
          orcamento_id?: string | null
          orcamento_item_id?: string | null
          orcamento_numero?: number | null
          orcamento_titulo?: string | null
          origem?: string | null
          os_id?: string | null
          rip_job_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rip_job_vinculos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_orcamento_item_id_fkey"
            columns: ["orcamento_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "rip_job_vinculos_rip_job_id_fkey"
            columns: ["rip_job_id"]
            isOneToOne: true
            referencedRelation: "rip_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      rip_jobs: {
        Row: {
          altura_cm: number
          aninhado: boolean
          apos_saida: string | null
          area_m2: number
          autor: string | null
          chave_externa: string
          copias: number
          cores: string | null
          created_at: string
          fonte: string
          id: string
          importacao_id: string | null
          impresso_em: string
          largura_cm: number
          maquina_id: string
          nome_job: string
          pai_chave: string | null
          perfil_icc: string | null
          status_flexi: string
          tamanho_kb: number | null
          tipo_arquivo: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          altura_cm: number
          aninhado?: boolean
          apos_saida?: string | null
          area_m2: number
          autor?: string | null
          chave_externa: string
          copias: number
          cores?: string | null
          created_at?: string
          fonte?: string
          id?: string
          importacao_id?: string | null
          impresso_em: string
          largura_cm: number
          maquina_id: string
          nome_job: string
          pai_chave?: string | null
          perfil_icc?: string | null
          status_flexi: string
          tamanho_kb?: number | null
          tipo_arquivo?: string | null
          updated_at?: string
        }
        Update: {
          altura_cm?: number
          aninhado?: boolean
          apos_saida?: string | null
          area_m2?: number
          autor?: string | null
          chave_externa?: string
          copias?: number
          cores?: string | null
          created_at?: string
          fonte?: string
          id?: string
          importacao_id?: string | null
          impresso_em?: string
          largura_cm?: number
          maquina_id?: string
          nome_job?: string
          pai_chave?: string | null
          perfil_icc?: string | null
          status_flexi?: string
          tamanho_kb?: number | null
          tipo_arquivo?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rip_jobs_importacao_id_fkey"
            columns: ["importacao_id"]
            isOneToOne: false
            referencedRelation: "rip_importacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rip_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "rip_jobs_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      slicer_imports: {
        Row: {
          arquivo_id: string | null
          campos_ausentes: string[]
          campos_encontrados: string[]
          correcoes_manuais: NonNullable<Json>
          corrigido_por: string | null
          created_at: string
          created_by: string | null
          extensao: string
          id: string
          mime: string | null
          nome_arquivo: string
          normalized_json: NonNullable<Json>
          orcamento_3d_id: string | null
          parser: string
          raw_json: NonNullable<Json>
          sha256: string
          tamanho: number
        }
        ComputedFields: never
        Insert: {
          arquivo_id?: string | null
          campos_ausentes?: string[]
          campos_encontrados?: string[]
          correcoes_manuais?: NonNullable<Json>
          corrigido_por?: string | null
          created_at?: string
          created_by?: string | null
          extensao: string
          id?: string
          mime?: string | null
          nome_arquivo: string
          normalized_json?: NonNullable<Json>
          orcamento_3d_id?: string | null
          parser: string
          raw_json?: NonNullable<Json>
          sha256: string
          tamanho: number
        }
        Update: {
          arquivo_id?: string | null
          campos_ausentes?: string[]
          campos_encontrados?: string[]
          correcoes_manuais?: NonNullable<Json>
          corrigido_por?: string | null
          created_at?: string
          created_by?: string | null
          extensao?: string
          id?: string
          mime?: string | null
          nome_arquivo?: string
          normalized_json?: NonNullable<Json>
          orcamento_3d_id?: string | null
          parser?: string
          raw_json?: NonNullable<Json>
          sha256?: string
          tamanho?: number
        }
        Relationships: [
          {
            foreignKeyName: "slicer_imports_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slicer_imports_corrigido_por_fkey"
            columns: ["corrigido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slicer_imports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "slicer_imports_orcamento_3d_id_fkey"
            columns: ["orcamento_3d_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_3d"
            referencedColumns: ["id"]
          },
        ]
      }
      trofeu_modelos: {
        Row: {
          altura_referencia_m: number
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          linha: string
          minutos_de_mao_de_obra: number
          multiplicador_base: number
          nome: string
          provisorio: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          altura_referencia_m: number
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          linha: string
          minutos_de_mao_de_obra: number
          multiplicador_base?: number
          nome: string
          provisorio?: boolean
          updated_at?: string
        }
        Update: {
          altura_referencia_m?: number
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          linha?: string
          minutos_de_mao_de_obra?: number
          multiplicador_base?: number
          nome?: string
          provisorio?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      trofeu_pecas: {
        Row: {
          altura_m: number
          created_at: string
          decoracao: string
          espessura_mm: number
          fator_de_forma: number
          id: string
          largura_m: number
          material_id: string
          modelo_id: string
          nome: string
          ordem: number
          quantidade: number
        }
        ComputedFields: never
        Insert: {
          altura_m: number
          created_at?: string
          decoracao?: string
          espessura_mm: number
          fator_de_forma?: number
          id?: string
          largura_m: number
          material_id: string
          modelo_id: string
          nome: string
          ordem: number
          quantidade?: number
        }
        Update: {
          altura_m?: number
          created_at?: string
          decoracao?: string
          espessura_mm?: number
          fator_de_forma?: number
          id?: string
          largura_m?: number
          material_id?: string
          modelo_id?: string
          nome?: string
          ordem?: number
          quantidade?: number
        }
        Relationships: [
          {
            foreignKeyName: "trofeu_pecas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_pecas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_pecas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_pecas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "trofeu_pecas_modelo_id_fkey"
            columns: ["modelo_id"]
            isOneToOne: false
            referencedRelation: "trofeu_modelos"
            referencedColumns: ["id"]
          },
        ]
      }
      trofeu_regras: {
        Row: {
          altura_maxima_m: number
          altura_minima_m: number
          arte_alteracao_extra: number
          arte_arredonda_na_dezena: boolean
          arte_desconto_a_partir_de: number
          arte_desconto_pct: number
          arte_horas: number
          arte_multiplicador: number
          arte_nome_individual: number
          cola_ml_por_frasco: number
          cola_ml_por_juncao: number
          created_at: string
          espessura_maxima_de_corte_mm: number
          faixas: NonNullable<Json>
          gravacao_min_por_m2: number
          id: string
          material_cola_id: string
          material_laminacao_id: string
          material_tinta_id: string
          material_vinil_id: string
          multiplicador_de_urgencia: number
          piso_do_multiplicador: number
          preparo_do_laser_min: number
          provisorios: string[]
          tinta_ml_m2: number
          unica: boolean
          updated_at: string
          velocidade_de_corte: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          altura_maxima_m: number
          altura_minima_m: number
          arte_alteracao_extra: number
          arte_arredonda_na_dezena?: boolean
          arte_desconto_a_partir_de: number
          arte_desconto_pct: number
          arte_horas: number
          arte_multiplicador: number
          arte_nome_individual: number
          cola_ml_por_frasco?: number
          cola_ml_por_juncao: number
          created_at?: string
          espessura_maxima_de_corte_mm?: number
          faixas: NonNullable<Json>
          gravacao_min_por_m2: number
          id?: string
          material_cola_id: string
          material_laminacao_id: string
          material_tinta_id: string
          material_vinil_id: string
          multiplicador_de_urgencia: number
          piso_do_multiplicador: number
          preparo_do_laser_min: number
          provisorios?: string[]
          tinta_ml_m2: number
          unica?: boolean
          updated_at?: string
          velocidade_de_corte: NonNullable<Json>
        }
        Update: {
          altura_maxima_m?: number
          altura_minima_m?: number
          arte_alteracao_extra?: number
          arte_arredonda_na_dezena?: boolean
          arte_desconto_a_partir_de?: number
          arte_desconto_pct?: number
          arte_horas?: number
          arte_multiplicador?: number
          arte_nome_individual?: number
          cola_ml_por_frasco?: number
          cola_ml_por_juncao?: number
          created_at?: string
          espessura_maxima_de_corte_mm?: number
          faixas?: NonNullable<Json>
          gravacao_min_por_m2?: number
          id?: string
          material_cola_id?: string
          material_laminacao_id?: string
          material_tinta_id?: string
          material_vinil_id?: string
          multiplicador_de_urgencia?: number
          piso_do_multiplicador?: number
          preparo_do_laser_min?: number
          provisorios?: string[]
          tinta_ml_m2?: number
          unica?: boolean
          updated_at?: string
          velocidade_de_corte?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "trofeu_regras_material_cola_id_fkey"
            columns: ["material_cola_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_cola_id_fkey"
            columns: ["material_cola_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_cola_id_fkey"
            columns: ["material_cola_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_cola_id_fkey"
            columns: ["material_cola_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_laminacao_id_fkey"
            columns: ["material_laminacao_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_laminacao_id_fkey"
            columns: ["material_laminacao_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_laminacao_id_fkey"
            columns: ["material_laminacao_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_laminacao_id_fkey"
            columns: ["material_laminacao_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_tinta_id_fkey"
            columns: ["material_tinta_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_tinta_id_fkey"
            columns: ["material_tinta_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_tinta_id_fkey"
            columns: ["material_tinta_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_tinta_id_fkey"
            columns: ["material_tinta_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_vinil_id_fkey"
            columns: ["material_vinil_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_vinil_id_fkey"
            columns: ["material_vinil_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_vinil_id_fkey"
            columns: ["material_vinil_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trofeu_regras_material_vinil_id_fkey"
            columns: ["material_vinil_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      tv_dispositivos: {
        Row: {
          criado_em: string
          criado_por: string | null
          entrada: string
          id: string
          nome: string
          revogado_em: string | null
          revogado_por: string | null
          token_hash: string
          ultimo_acesso_em: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          criado_por?: string | null
          entrada?: string
          id?: string
          nome: string
          revogado_em?: string | null
          revogado_por?: string | null
          token_hash: string
          ultimo_acesso_em?: string | null
        }
        Update: {
          criado_em?: string
          criado_por?: string | null
          entrada?: string
          id?: string
          nome?: string
          revogado_em?: string | null
          revogado_por?: string | null
          token_hash?: string
          ultimo_acesso_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tv_dispositivos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tv_dispositivos_revogado_por_fkey"
            columns: ["revogado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_pareamento_tentativas: {
        Row: {
          criado_em: string
          id: number
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: never
          usuario_id: string
        }
        Update: {
          criado_em?: string
          id?: never
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tv_pareamento_tentativas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_pareamentos: {
        Row: {
          aprovado_em: string | null
          aprovado_por: string | null
          codigo: string
          consumido_em: string | null
          criado_em: string
          dispositivo_id: string | null
          expira_em: string
          id: string
          nome: string | null
          origem_hash: string | null
          retirada_hash: string
          tentativas: number
        }
        ComputedFields: never
        Insert: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          codigo: string
          consumido_em?: string | null
          criado_em?: string
          dispositivo_id?: string | null
          expira_em?: string
          id?: string
          nome?: string | null
          origem_hash?: string | null
          retirada_hash: string
          tentativas?: number
        }
        Update: {
          aprovado_em?: string | null
          aprovado_por?: string | null
          codigo?: string
          consumido_em?: string | null
          criado_em?: string
          dispositivo_id?: string | null
          expira_em?: string
          id?: string
          nome?: string | null
          origem_hash?: string | null
          retirada_hash?: string
          tentativas?: number
        }
        Relationships: [
          {
            foreignKeyName: "tv_pareamentos_aprovado_por_fkey"
            columns: ["aprovado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tv_pareamentos_dispositivo_id_fkey"
            columns: ["dispositivo_id"]
            isOneToOne: false
            referencedRelation: "tv_dispositivos"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_pin: {
        Row: {
          definido_em: string | null
          definido_por: string | null
          digitos: number | null
          id: boolean
          pin_hash: string | null
        }
        ComputedFields: never
        Insert: {
          definido_em?: string | null
          definido_por?: string | null
          digitos?: number | null
          id?: boolean
          pin_hash?: string | null
        }
        Update: {
          definido_em?: string | null
          definido_por?: string | null
          digitos?: number | null
          id?: boolean
          pin_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tv_pin_definido_por_fkey"
            columns: ["definido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_pin_tentativas: {
        Row: {
          criado_em: string
          id: number
          origem_hash: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: never
          origem_hash?: string | null
        }
        Update: {
          criado_em?: string
          id?: never
          origem_hash?: string | null
        }
        Relationships: []
      }
      unidades_consumo: {
        Row: {
          ativo: boolean
          conta_bancaria_id: string | null
          created_at: string
          criado_por: string | null
          dia_vencimento: number | null
          endereco: string | null
          fornecedor_id: string
          id: string
          identificador: string
          observacoes: string | null
          tipo: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          conta_bancaria_id?: string | null
          created_at?: string
          criado_por?: string | null
          dia_vencimento?: number | null
          endereco?: string | null
          fornecedor_id: string
          id?: string
          identificador: string
          observacoes?: string | null
          tipo: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          conta_bancaria_id?: string | null
          created_at?: string
          criado_por?: string | null
          dia_vencimento?: number | null
          endereco?: string | null
          fornecedor_id?: string
          id?: string
          identificador?: string
          observacoes?: string | null
          tipo?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "unidades_consumo_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "contas_bancarias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unidades_consumo_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "vw_saldo_conta"
            referencedColumns: ["conta_id"]
          },
          {
            foreignKeyName: "unidades_consumo_conta_bancaria_id_fkey"
            columns: ["conta_bancaria_id"]
            isOneToOne: false
            referencedRelation: "vw_saldo_contas"
            referencedColumns: ["conta_id"]
          },
          {
            foreignKeyName: "unidades_consumo_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      uso_de_telas: {
        Row: {
          criado_em: string
          evento: string
          id: string
          passo: number | null
          sessao: string
          tela: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          evento: string
          id?: string
          passo?: number | null
          sessao: string
          tela: string
          usuario_id?: string
        }
        Update: {
          criado_em?: string
          evento?: string
          id?: string
          passo?: number | null
          sessao?: string
          tela?: string
          usuario_id?: string
        }
        Relationships: []
      }
      usuarios: {
        Row: {
          ativo: boolean
          avatar_url: string | null
          cargo_pretendido: string | null
          created_at: string
          email: string
          filas: Database["public"]["Enums"]["whatsapp_fila"][]
          horas_semanais: number
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          avatar_url?: string | null
          cargo_pretendido?: string | null
          created_at?: string
          email: string
          filas?: Database["public"]["Enums"]["whatsapp_fila"][]
          horas_semanais?: number
          id: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          avatar_url?: string | null
          cargo_pretendido?: string | null
          created_at?: string
          email?: string
          filas?: Database["public"]["Enums"]["whatsapp_fila"][]
          horas_semanais?: number
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_anexos: {
        Row: {
          bucket: string
          caminho: string
          created_at: string
          id: string
          mensagem_id: string | null
          mime_type: string | null
          tamanho_bytes: number | null
        }
        ComputedFields: never
        Insert: {
          bucket?: string
          caminho: string
          created_at?: string
          id?: string
          mensagem_id?: string | null
          mime_type?: string | null
          tamanho_bytes?: number | null
        }
        Update: {
          bucket?: string
          caminho?: string
          created_at?: string
          id?: string
          mensagem_id?: string | null
          mime_type?: string | null
          tamanho_bytes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_anexos_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_atendimento_seq: {
        Row: {
          mes: string
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          mes: string
          ultimo: number
        }
        Update: {
          mes?: string
          ultimo?: number
        }
        Relationships: []
      }
      whatsapp_atendimentos: {
        Row: {
          aberto_em: string
          aberto_por: string | null
          anuncio_id: string | null
          anuncio_titulo: string | null
          conversa_id: string
          ctwa_clid: string | null
          fechado_em: string | null
          fechado_por: string | null
          fila: Database["public"]["Enums"]["whatsapp_fila"]
          id: string
          motivo_resolucao:
            | Database["public"]["Enums"]["whatsapp_motivo_resolucao"]
            | null
          nota_resolucao: string | null
          numero: string
          orcamento_dispensado_em: string | null
          orcamento_dispensado_motivo: string | null
          orcamento_dispensado_por: string | null
          origem_abertura: Database["public"]["Enums"]["whatsapp_origem_abertura"]
          origem_canal: string | null
          origem_do_tipo: string | null
          origem_entrada: string | null
          pediu_orcamento_em: string | null
          pediu_orcamento_por: string | null
          primeira_mensagem: string | null
          primeira_mensagem_tipo: string | null
          primeira_resposta_em: string | null
          produto: string | null
          reaberto_de: string | null
          responsavel_id: string | null
          tipo_contato: string | null
        }
        ComputedFields: never
        Insert: {
          aberto_em?: string
          aberto_por?: string | null
          anuncio_id?: string | null
          anuncio_titulo?: string | null
          conversa_id: string
          ctwa_clid?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          fila?: Database["public"]["Enums"]["whatsapp_fila"]
          id?: string
          motivo_resolucao?:
            | Database["public"]["Enums"]["whatsapp_motivo_resolucao"]
            | null
          nota_resolucao?: string | null
          numero: string
          orcamento_dispensado_em?: string | null
          orcamento_dispensado_motivo?: string | null
          orcamento_dispensado_por?: string | null
          origem_abertura?: Database["public"]["Enums"]["whatsapp_origem_abertura"]
          origem_canal?: string | null
          origem_do_tipo?: string | null
          origem_entrada?: string | null
          pediu_orcamento_em?: string | null
          pediu_orcamento_por?: string | null
          primeira_mensagem?: string | null
          primeira_mensagem_tipo?: string | null
          primeira_resposta_em?: string | null
          produto?: string | null
          reaberto_de?: string | null
          responsavel_id?: string | null
          tipo_contato?: string | null
        }
        Update: {
          aberto_em?: string
          aberto_por?: string | null
          anuncio_id?: string | null
          anuncio_titulo?: string | null
          conversa_id?: string
          ctwa_clid?: string | null
          fechado_em?: string | null
          fechado_por?: string | null
          fila?: Database["public"]["Enums"]["whatsapp_fila"]
          id?: string
          motivo_resolucao?:
            | Database["public"]["Enums"]["whatsapp_motivo_resolucao"]
            | null
          nota_resolucao?: string | null
          numero?: string
          orcamento_dispensado_em?: string | null
          orcamento_dispensado_motivo?: string | null
          orcamento_dispensado_por?: string | null
          origem_abertura?: Database["public"]["Enums"]["whatsapp_origem_abertura"]
          origem_canal?: string | null
          origem_do_tipo?: string | null
          origem_entrada?: string | null
          pediu_orcamento_em?: string | null
          pediu_orcamento_por?: string | null
          primeira_mensagem?: string | null
          primeira_mensagem_tipo?: string | null
          primeira_resposta_em?: string | null
          produto?: string | null
          reaberto_de?: string | null
          responsavel_id?: string | null
          tipo_contato?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_atendimentos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_atendimentos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_atendimentos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_atendimentos_orcamento_dispensado_por_fkey"
            columns: ["orcamento_dispensado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_atendimentos_pediu_orcamento_por_fkey"
            columns: ["pediu_orcamento_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_atendimentos_reaberto_de_fkey"
            columns: ["reaberto_de"]
            isOneToOne: false
            referencedRelation: "whatsapp_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_atendimentos_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_automacao_bloqueios: {
        Row: {
          conversa_id: string | null
          criado_em: string
          id: string
          lid_hash: string | null
          motivo: string
          origem: string
          telefone_hash: string | null
        }
        ComputedFields: never
        Insert: {
          conversa_id?: string | null
          criado_em?: string
          id?: string
          lid_hash?: string | null
          motivo: string
          origem?: string
          telefone_hash?: string | null
        }
        Update: {
          conversa_id?: string | null
          criado_em?: string
          id?: string
          lid_hash?: string | null
          motivo?: string
          origem?: string
          telefone_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_automacao_bloqueios_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_automacao_bloqueios_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_automacao_bloqueios_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_cobrancas: {
        Row: {
          agrupada: boolean
          atendimento_id: string
          citados: NonNullable<Json>
          conversa_id: string
          created_at: string
          destino: string | null
          fila_id: string | null
          id: string
          minutos_uteis: number
          modo: string
          motivo: string
          nivel: number
          orcamento_id: string | null
          texto: string
        }
        ComputedFields: never
        Insert: {
          agrupada?: boolean
          atendimento_id: string
          citados?: NonNullable<Json>
          conversa_id: string
          created_at?: string
          destino?: string | null
          fila_id?: string | null
          id?: string
          minutos_uteis: number
          modo: string
          motivo: string
          nivel: number
          orcamento_id?: string | null
          texto: string
        }
        Update: {
          agrupada?: boolean
          atendimento_id?: string
          citados?: NonNullable<Json>
          conversa_id?: string
          created_at?: string
          destino?: string | null
          fila_id?: string | null
          id?: string
          minutos_uteis?: number
          modo?: string
          motivo?: string
          nivel?: number
          orcamento_id?: string | null
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_cobrancas_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "notificacoes_fila"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_fila_id_fkey"
            columns: ["fila_id"]
            isOneToOne: false
            referencedRelation: "vw_avisos_pendentes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_cobrancas_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_configuracoes: {
        Row: {
          assinatura: string
          cobranca_ensaio_desde: string | null
          cobranca_ligada_em: string | null
          cobranca_min_gestor: number
          cobranca_min_orcamento: number
          cobranca_min_pedido: number
          cobranca_modo: string
          cobranca_rodada_em: string | null
          cobranca_rodada_erro: string | null
          cobranca_rodada_ok: boolean | null
          cobranca_rodada_parada: string | null
          cobranca_sabado: boolean
          cobranca_sabado_fim: string
          dias_semana: number[]
          endereco: string | null
          grupo_equipe_ativo: boolean
          grupo_equipe_id: string | null
          horario_fim: string
          horario_inicio: string
          horario_texto: string | null
          ia_ativa: boolean
          id: boolean
          mensagem_fora_horario: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          assinatura?: string
          cobranca_ensaio_desde?: string | null
          cobranca_ligada_em?: string | null
          cobranca_min_gestor?: number
          cobranca_min_orcamento?: number
          cobranca_min_pedido?: number
          cobranca_modo?: string
          cobranca_rodada_em?: string | null
          cobranca_rodada_erro?: string | null
          cobranca_rodada_ok?: boolean | null
          cobranca_rodada_parada?: string | null
          cobranca_sabado?: boolean
          cobranca_sabado_fim?: string
          dias_semana?: number[]
          endereco?: string | null
          grupo_equipe_ativo?: boolean
          grupo_equipe_id?: string | null
          horario_fim?: string
          horario_inicio?: string
          horario_texto?: string | null
          ia_ativa?: boolean
          id?: boolean
          mensagem_fora_horario?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assinatura?: string
          cobranca_ensaio_desde?: string | null
          cobranca_ligada_em?: string | null
          cobranca_min_gestor?: number
          cobranca_min_orcamento?: number
          cobranca_min_pedido?: number
          cobranca_modo?: string
          cobranca_rodada_em?: string | null
          cobranca_rodada_erro?: string | null
          cobranca_rodada_ok?: boolean | null
          cobranca_rodada_parada?: string | null
          cobranca_sabado?: boolean
          cobranca_sabado_fim?: string
          dias_semana?: number[]
          endereco?: string | null
          grupo_equipe_ativo?: boolean
          grupo_equipe_id?: string | null
          horario_fim?: string
          horario_inicio?: string
          horario_texto?: string | null
          ia_ativa?: boolean
          id?: boolean
          mensagem_fora_horario?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      whatsapp_contatos: {
        Row: {
          cliente_id: string | null
          created_at: string
          id: string
          lead_id: string | null
          nome: string | null
          telefone_normalizado: string
          telefone_original: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          lead_id?: string | null
          nome?: string | null
          telefone_normalizado: string
          telefone_original?: string | null
          updated_at?: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          lead_id?: string | null
          nome?: string | null
          telefone_normalizado?: string
          telefone_original?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_contatos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_contatos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "whatsapp_contatos_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversa_eventos: {
        Row: {
          conversa_id: string
          created_at: string
          de_usuario: string | null
          detalhe: NonNullable<Json>
          id: string
          para_usuario: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          conversa_id: string
          created_at?: string
          de_usuario?: string | null
          detalhe?: NonNullable<Json>
          id?: string
          para_usuario?: string | null
          tipo: string
        }
        Update: {
          conversa_id?: string
          created_at?: string
          de_usuario?: string | null
          detalhe?: NonNullable<Json>
          id?: string
          para_usuario?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversa_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_conversa_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_conversa_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversa_leituras: {
        Row: {
          conversa_id: string
          lido_em: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversa_id: string
          lido_em?: string
          user_id: string
        }
        Update: {
          conversa_id?: string
          lido_em?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversa_leituras_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_conversa_leituras_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_conversa_leituras_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversa_leituras_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_conversas: {
        Row: {
          aguardando_desde: string | null
          atendimento_ativo_id: string | null
          atribuido_para: string | null
          chat_lid: string | null
          cliente_id: string | null
          created_at: string
          etiquetas: string[]
          fila: Database["public"]["Enums"]["whatsapp_fila"]
          foto_atualizada_em: string | null
          foto_chave: string | null
          foto_path: string | null
          foto_tentativa_em: string | null
          id: string
          instancia_id: string
          lead_id: string | null
          metadados: NonNullable<Json>
          modo: Database["public"]["Enums"]["whatsapp_modo"]
          nao_lidas: number
          nome_contato: string | null
          os_id: string | null
          responsavel_id: string | null
          status: Database["public"]["Enums"]["whatsapp_conversa_status"]
          telefone: string
          telefone_normalizado: string | null
          ultima_mensagem: string | null
          ultima_mensagem_at: string | null
          unread_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          aguardando_desde?: string | null
          atendimento_ativo_id?: string | null
          atribuido_para?: string | null
          chat_lid?: string | null
          cliente_id?: string | null
          created_at?: string
          etiquetas?: string[]
          fila?: Database["public"]["Enums"]["whatsapp_fila"]
          foto_atualizada_em?: string | null
          foto_chave?: string | null
          foto_path?: string | null
          foto_tentativa_em?: string | null
          id?: string
          instancia_id: string
          lead_id?: string | null
          metadados?: NonNullable<Json>
          modo?: Database["public"]["Enums"]["whatsapp_modo"]
          nao_lidas?: number
          nome_contato?: string | null
          os_id?: string | null
          responsavel_id?: string | null
          status?: Database["public"]["Enums"]["whatsapp_conversa_status"]
          telefone: string
          telefone_normalizado?: never
          ultima_mensagem?: string | null
          ultima_mensagem_at?: string | null
          unread_count?: number
          updated_at?: string
        }
        Update: {
          aguardando_desde?: string | null
          atendimento_ativo_id?: string | null
          atribuido_para?: string | null
          chat_lid?: string | null
          cliente_id?: string | null
          created_at?: string
          etiquetas?: string[]
          fila?: Database["public"]["Enums"]["whatsapp_fila"]
          foto_atualizada_em?: string | null
          foto_chave?: string | null
          foto_path?: string | null
          foto_tentativa_em?: string | null
          id?: string
          instancia_id?: string
          lead_id?: string | null
          metadados?: NonNullable<Json>
          modo?: Database["public"]["Enums"]["whatsapp_modo"]
          nao_lidas?: number
          nome_contato?: string | null
          os_id?: string | null
          responsavel_id?: string | null
          status?: Database["public"]["Enums"]["whatsapp_conversa_status"]
          telefone?: string
          telefone_normalizado?: never
          ultima_mensagem?: string | null
          ultima_mensagem_at?: string | null
          unread_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_conversas_atendimento_ativo_id_fkey"
            columns: ["atendimento_ativo_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_atribuido_para_fkey"
            columns: ["atribuido_para"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_conversas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_feriados: {
        Row: {
          abre: string | null
          atualizado_em: string
          atualizado_por: string | null
          data: string
          fecha: string | null
          fechado: boolean
          nome: string
        }
        ComputedFields: never
        Insert: {
          abre?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          data: string
          fecha?: string | null
          fechado?: boolean
          nome: string
        }
        Update: {
          abre?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          data?: string
          fecha?: string | null
          fechado?: boolean
          nome?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_feriados_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_fila_envio: {
        Row: {
          conversa_id: string | null
          created_at: string
          created_by: string | null
          erro: string | null
          id: string
          idempotency_key: string
          mensagem_id: string | null
          payload: NonNullable<Json>
          status: string
          tentativas: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conversa_id?: string | null
          created_at?: string
          created_by?: string | null
          erro?: string | null
          id?: string
          idempotency_key: string
          mensagem_id?: string | null
          payload: NonNullable<Json>
          status?: string
          tentativas?: number
          updated_at?: string
        }
        Update: {
          conversa_id?: string | null
          created_at?: string
          created_by?: string | null
          erro?: string | null
          id?: string
          idempotency_key?: string
          mensagem_id?: string | null
          payload?: NonNullable<Json>
          status?: string
          tentativas?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_fila_envio_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_fila_envio_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_fila_envio_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_fila_envio_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_fila_envio_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_horarios_atendimento: {
        Row: {
          abre: string
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          dia_semana: number
          fecha: string
        }
        ComputedFields: never
        Insert: {
          abre?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          dia_semana: number
          fecha?: string
        }
        Update: {
          abre?: string
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          dia_semana?: number
          fecha?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_horarios_atendimento_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_ia_logs: {
        Row: {
          conversa_id: string | null
          created_at: string
          duracao_ms: number | null
          entrada: string | null
          erro: string | null
          etapa: string
          id: string
          mensagem_id: string | null
          modelo: string | null
          saida: Json | null
          tokens_entrada: number | null
          tokens_saida: number | null
        }
        ComputedFields: never
        Insert: {
          conversa_id?: string | null
          created_at?: string
          duracao_ms?: number | null
          entrada?: string | null
          erro?: string | null
          etapa: string
          id?: string
          mensagem_id?: string | null
          modelo?: string | null
          saida?: Json | null
          tokens_entrada?: number | null
          tokens_saida?: number | null
        }
        Update: {
          conversa_id?: string | null
          created_at?: string
          duracao_ms?: number | null
          entrada?: string | null
          erro?: string | null
          etapa?: string
          id?: string
          mensagem_id?: string | null
          modelo?: string | null
          saida?: Json | null
          tokens_entrada?: number | null
          tokens_saida?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_ia_logs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_ia_logs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_ia_logs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_ia_logs_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_instancias: {
        Row: {
          ativa: boolean
          conectado: boolean
          created_at: string
          id: string
          metadados: NonNullable<Json>
          nome: string
          numero: string | null
          numero_normalizado: string | null
          status: Database["public"]["Enums"]["whatsapp_instancia_status"]
          ultimo_evento_at: string | null
          updated_at: string
          webhook_secret_hash: string | null
          zapi_instance_id: string
        }
        ComputedFields: never
        Insert: {
          ativa?: boolean
          conectado?: boolean
          created_at?: string
          id?: string
          metadados?: NonNullable<Json>
          nome: string
          numero?: string | null
          numero_normalizado?: never
          status?: Database["public"]["Enums"]["whatsapp_instancia_status"]
          ultimo_evento_at?: string | null
          updated_at?: string
          webhook_secret_hash?: string | null
          zapi_instance_id: string
        }
        Update: {
          ativa?: boolean
          conectado?: boolean
          created_at?: string
          id?: string
          metadados?: NonNullable<Json>
          nome?: string
          numero?: string | null
          numero_normalizado?: never
          status?: Database["public"]["Enums"]["whatsapp_instancia_status"]
          ultimo_evento_at?: string | null
          updated_at?: string
          webhook_secret_hash?: string | null
          zapi_instance_id?: string
        }
        Relationships: []
      }
      whatsapp_logs: {
        Row: {
          conversa_id: string | null
          created_at: string
          erro: string | null
          id: string
          instancia_id: string | null
          mensagem_id: string | null
          request: Json | null
          response: Json | null
          sucesso: boolean
          tipo: Database["public"]["Enums"]["whatsapp_log_tipo"]
        }
        ComputedFields: never
        Insert: {
          conversa_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          instancia_id?: string | null
          mensagem_id?: string | null
          request?: Json | null
          response?: Json | null
          sucesso?: boolean
          tipo: Database["public"]["Enums"]["whatsapp_log_tipo"]
        }
        Update: {
          conversa_id?: string | null
          created_at?: string
          erro?: string | null
          id?: string
          instancia_id?: string | null
          mensagem_id?: string | null
          request?: Json | null
          response?: Json | null
          sucesso?: boolean
          tipo?: Database["public"]["Enums"]["whatsapp_log_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_logs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_logs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_logs_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_logs_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_logs_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_mensagens: {
        Row: {
          arquivo_id: string | null
          atendimento_id: string | null
          cliente_id: string | null
          conversa_id: string
          created_at: string
          direcao: Database["public"]["Enums"]["whatsapp_mensagem_direcao"]
          entregue_em: string | null
          enviada_por: string | null
          enviado_em: string | null
          erro: string | null
          id: string
          instancia_id: string
          legenda: string | null
          lido_em: string | null
          media_url: string | null
          origem: string | null
          os_id: string | null
          payload: NonNullable<Json>
          recebido_em: string | null
          status: Database["public"]["Enums"]["whatsapp_mensagem_status"]
          storage_bucket: string | null
          storage_path: string | null
          texto: string | null
          tipo: Database["public"]["Enums"]["whatsapp_mensagem_tipo"]
          updated_at: string
          zapi_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_id?: string | null
          atendimento_id?: string | null
          cliente_id?: string | null
          conversa_id: string
          created_at?: string
          direcao: Database["public"]["Enums"]["whatsapp_mensagem_direcao"]
          entregue_em?: string | null
          enviada_por?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id: string
          legenda?: string | null
          lido_em?: string | null
          media_url?: string | null
          origem?: string | null
          os_id?: string | null
          payload?: NonNullable<Json>
          recebido_em?: string | null
          status?: Database["public"]["Enums"]["whatsapp_mensagem_status"]
          storage_bucket?: string | null
          storage_path?: string | null
          texto?: string | null
          tipo?: Database["public"]["Enums"]["whatsapp_mensagem_tipo"]
          updated_at?: string
          zapi_message_id?: string | null
        }
        Update: {
          arquivo_id?: string | null
          atendimento_id?: string | null
          cliente_id?: string | null
          conversa_id?: string
          created_at?: string
          direcao?: Database["public"]["Enums"]["whatsapp_mensagem_direcao"]
          entregue_em?: string | null
          enviada_por?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          instancia_id?: string
          legenda?: string | null
          lido_em?: string | null
          media_url?: string | null
          origem?: string | null
          os_id?: string | null
          payload?: NonNullable<Json>
          recebido_em?: string | null
          status?: Database["public"]["Enums"]["whatsapp_mensagem_status"]
          storage_bucket?: string | null
          storage_path?: string | null
          texto?: string | null
          tipo?: Database["public"]["Enums"]["whatsapp_mensagem_tipo"]
          updated_at?: string
          zapi_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_mensagens_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_enviada_por_fkey"
            columns: ["enviada_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "whatsapp_mensagens_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      whatsapp_numeros_bloqueados: {
        Row: {
          chave: string
          criado_em: string
          motivo: string
          nome: string | null
        }
        ComputedFields: never
        Insert: {
          chave: string
          criado_em?: string
          motivo: string
          nome?: string | null
        }
        Update: {
          chave?: string
          criado_em?: string
          motivo?: string
          nome?: string | null
        }
        Relationships: []
      }
      whatsapp_participantes: {
        Row: {
          conversa_id: string
          created_at: string
          papel: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          conversa_id: string
          created_at?: string
          papel?: string
          usuario_id: string
        }
        Update: {
          conversa_id?: string
          created_at?: string
          papel?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_participantes_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_participantes_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_participantes_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_participantes_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_triagem_config: {
        Row: {
          agente_apos_triagem: boolean
          atraso_max_s: number
          atraso_min_s: number
          atualizado_em: string
          atualizado_por: string | null
          avisar_grupo: boolean
          ddd_padrao: string | null
          desligada_em: string | null
          desligada_por: string | null
          espera_resposta_min: number
          estado: Database["public"]["Enums"]["triagem_estado"]
          exibir_telefone: string
          freio_erros_hora: number
          freio_falhas_envio: number
          id: boolean
          intervalo_minimo_s: number
          link_parceiro: string | null
          max_mensagens: number
          max_novas_por_dia: number
          max_novas_por_hora: number
          max_tentativas_por_passo: number
          numeros_teste: string[]
          percentual: number
          resposta_rapida_demais_ms: number
          retencao_eventos_dias: number
          retomar_ate_horas: number
          vale_a_partir_de: string | null
        }
        ComputedFields: never
        Insert: {
          agente_apos_triagem?: boolean
          atraso_max_s?: number
          atraso_min_s?: number
          atualizado_em?: string
          atualizado_por?: string | null
          avisar_grupo?: boolean
          ddd_padrao?: string | null
          desligada_em?: string | null
          desligada_por?: string | null
          espera_resposta_min?: number
          estado?: Database["public"]["Enums"]["triagem_estado"]
          exibir_telefone?: string
          freio_erros_hora?: number
          freio_falhas_envio?: number
          id?: boolean
          intervalo_minimo_s?: number
          link_parceiro?: string | null
          max_mensagens?: number
          max_novas_por_dia?: number
          max_novas_por_hora?: number
          max_tentativas_por_passo?: number
          numeros_teste?: string[]
          percentual?: number
          resposta_rapida_demais_ms?: number
          retencao_eventos_dias?: number
          retomar_ate_horas?: number
          vale_a_partir_de?: string | null
        }
        Update: {
          agente_apos_triagem?: boolean
          atraso_max_s?: number
          atraso_min_s?: number
          atualizado_em?: string
          atualizado_por?: string | null
          avisar_grupo?: boolean
          ddd_padrao?: string | null
          desligada_em?: string | null
          desligada_por?: string | null
          espera_resposta_min?: number
          estado?: Database["public"]["Enums"]["triagem_estado"]
          exibir_telefone?: string
          freio_erros_hora?: number
          freio_falhas_envio?: number
          id?: boolean
          intervalo_minimo_s?: number
          link_parceiro?: string | null
          max_mensagens?: number
          max_novas_por_dia?: number
          max_novas_por_hora?: number
          max_tentativas_por_passo?: number
          numeros_teste?: string[]
          percentual?: number
          resposta_rapida_demais_ms?: number
          retencao_eventos_dias?: number
          retomar_ate_horas?: number
          vale_a_partir_de?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_triagem_config_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_triagem_eventos: {
        Row: {
          conversa_id: string | null
          criado_em: string
          detalhe: NonNullable<Json>
          id: string
          intencao: Database["public"]["Enums"]["triagem_intencao"] | null
          mensagem_id: string | null
          passo: string | null
          tipo: Database["public"]["Enums"]["triagem_evento_tipo"]
          triagem_id: string | null
        }
        ComputedFields: never
        Insert: {
          conversa_id?: string | null
          criado_em?: string
          detalhe?: NonNullable<Json>
          id?: string
          intencao?: Database["public"]["Enums"]["triagem_intencao"] | null
          mensagem_id?: string | null
          passo?: string | null
          tipo: Database["public"]["Enums"]["triagem_evento_tipo"]
          triagem_id?: string | null
        }
        Update: {
          conversa_id?: string | null
          criado_em?: string
          detalhe?: NonNullable<Json>
          id?: string
          intencao?: Database["public"]["Enums"]["triagem_intencao"] | null
          mensagem_id?: string | null
          passo?: string | null
          tipo?: Database["public"]["Enums"]["triagem_evento_tipo"]
          triagem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_triagem_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_triagem_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_triagem_eventos_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagem_eventos_mensagem_id_fkey"
            columns: ["mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagem_eventos_triagem_id_fkey"
            columns: ["triagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_triagens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_triagem_passos: {
        Row: {
          ajuda_para_dono: string | null
          ativo: boolean
          atualizado_em: string
          atualizado_por: string | null
          codigo: string
          id: string
          ordem: number
          ramo: Database["public"]["Enums"]["triagem_ramo"]
          repeticao: string | null
          texto: string
          variantes: string[]
          versao: number
        }
        ComputedFields: never
        Insert: {
          ajuda_para_dono?: string | null
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          codigo: string
          id?: string
          ordem?: number
          ramo: Database["public"]["Enums"]["triagem_ramo"]
          repeticao?: string | null
          texto: string
          variantes?: string[]
          versao?: number
        }
        Update: {
          ajuda_para_dono?: string | null
          ativo?: boolean
          atualizado_em?: string
          atualizado_por?: string | null
          codigo?: string
          id?: string
          ordem?: number
          ramo?: Database["public"]["Enums"]["triagem_ramo"]
          repeticao?: string | null
          texto?: string
          variantes?: string[]
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_triagem_passos_atualizado_por_fkey"
            columns: ["atualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_triagem_respostas: {
        Row: {
          ativo: boolean
          atualizado_em: string
          casamento: Database["public"]["Enums"]["triagem_casamento"]
          criado_em: string
          frase: string
          id: string
          intencao: Database["public"]["Enums"]["triagem_intencao"]
          passo: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          atualizado_em?: string
          casamento: Database["public"]["Enums"]["triagem_casamento"]
          criado_em?: string
          frase: string
          id?: string
          intencao: Database["public"]["Enums"]["triagem_intencao"]
          passo?: string | null
        }
        Update: {
          ativo?: boolean
          atualizado_em?: string
          casamento?: Database["public"]["Enums"]["triagem_casamento"]
          criado_em?: string
          frase?: string
          id?: string
          intencao?: Database["public"]["Enums"]["triagem_intencao"]
          passo?: string | null
        }
        Relationships: []
      }
      whatsapp_triagem_termos_proibidos: {
        Row: {
          ativo: boolean
          criado_em: string
          id: string
          motivo: string
          ramo: string
          regra: string
          sobre: string
          termo: string
          tipo: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          criado_em?: string
          id?: string
          motivo: string
          ramo: string
          regra: string
          sobre?: string
          termo: string
          tipo: string
        }
        Update: {
          ativo?: boolean
          criado_em?: string
          id?: string
          motivo?: string
          ramo?: string
          regra?: string
          sobre?: string
          termo?: string
          tipo?: string
        }
        Relationships: []
      }
      whatsapp_triagens: {
        Row: {
          atendimento_id: string | null
          atualizado_em: string
          audios: number
          aviso_grupo_decidido: boolean
          aviso_grupo_enviado_em: string | null
          aviso_grupo_marcas: string[]
          aviso_grupo_motivo: string | null
          aviso_grupo_rodada: number
          avisos_arquivo: number
          avisos_audio: number
          cep: string | null
          cep_endereco: Json | null
          concluida_em: string | null
          conversa_id: string
          criado_em: string
          endereco_recusado: boolean
          endereco_texto: string | null
          etapas_esgotadas_seguidas: number
          figurinhas: number
          id: string
          iniciada_em: string
          lead_id: string | null
          mandou_audio: boolean
          mensagens_enviadas: number
          modo: string
          motivo_fim: string | null
          nome_completo: boolean
          nome_informado: string | null
          origem_anuncio: Json | null
          passo: string | null
          pediu_equipe: boolean
          pediu_parceria: boolean
          pediu_preco: boolean
          pediu_tabela_especial: boolean
          perguntas_de_preco: number
          primeira_mensagem_id: string | null
          primeira_vez: string | null
          ramo: Database["public"]["Enums"]["triagem_ramo"]
          ramo_motivo: string
          reclamou: boolean
          status: Database["public"]["Enums"]["triagem_status"]
          telefone_alternativo: string | null
          telefone_alternativo_verificado: boolean
          telefone_chat: string | null
          telefone_confirmado: string | null
          tentativas_passo: number
          ultima_entrada_em: string | null
          ultima_entrada_hash: string | null
          ultima_entrada_id: string | null
          ultima_pergunta_em: string | null
          ultima_pergunta_mensagem_id: string | null
          ultimo_envio_em: string | null
          versao: number
        }
        ComputedFields: never
        Insert: {
          atendimento_id?: string | null
          atualizado_em?: string
          audios?: number
          aviso_grupo_decidido?: boolean
          aviso_grupo_enviado_em?: string | null
          aviso_grupo_marcas?: string[]
          aviso_grupo_motivo?: string | null
          aviso_grupo_rodada?: number
          avisos_arquivo?: number
          avisos_audio?: number
          cep?: string | null
          cep_endereco?: Json | null
          concluida_em?: string | null
          conversa_id: string
          criado_em?: string
          endereco_recusado?: boolean
          endereco_texto?: string | null
          etapas_esgotadas_seguidas?: number
          figurinhas?: number
          id?: string
          iniciada_em?: string
          lead_id?: string | null
          mandou_audio?: boolean
          mensagens_enviadas?: number
          modo: string
          motivo_fim?: string | null
          nome_completo?: boolean
          nome_informado?: string | null
          origem_anuncio?: Json | null
          passo?: string | null
          pediu_equipe?: boolean
          pediu_parceria?: boolean
          pediu_preco?: boolean
          pediu_tabela_especial?: boolean
          perguntas_de_preco?: number
          primeira_mensagem_id?: string | null
          primeira_vez?: string | null
          ramo?: Database["public"]["Enums"]["triagem_ramo"]
          ramo_motivo?: string
          reclamou?: boolean
          status?: Database["public"]["Enums"]["triagem_status"]
          telefone_alternativo?: string | null
          telefone_alternativo_verificado?: boolean
          telefone_chat?: string | null
          telefone_confirmado?: string | null
          tentativas_passo?: number
          ultima_entrada_em?: string | null
          ultima_entrada_hash?: string | null
          ultima_entrada_id?: string | null
          ultima_pergunta_em?: string | null
          ultima_pergunta_mensagem_id?: string | null
          ultimo_envio_em?: string | null
          versao?: number
        }
        Update: {
          atendimento_id?: string | null
          atualizado_em?: string
          audios?: number
          aviso_grupo_decidido?: boolean
          aviso_grupo_enviado_em?: string | null
          aviso_grupo_marcas?: string[]
          aviso_grupo_motivo?: string | null
          aviso_grupo_rodada?: number
          avisos_arquivo?: number
          avisos_audio?: number
          cep?: string | null
          cep_endereco?: Json | null
          concluida_em?: string | null
          conversa_id?: string
          criado_em?: string
          endereco_recusado?: boolean
          endereco_texto?: string | null
          etapas_esgotadas_seguidas?: number
          figurinhas?: number
          id?: string
          iniciada_em?: string
          lead_id?: string | null
          mandou_audio?: boolean
          mensagens_enviadas?: number
          modo?: string
          motivo_fim?: string | null
          nome_completo?: boolean
          nome_informado?: string | null
          origem_anuncio?: Json | null
          passo?: string | null
          pediu_equipe?: boolean
          pediu_parceria?: boolean
          pediu_preco?: boolean
          pediu_tabela_especial?: boolean
          perguntas_de_preco?: number
          primeira_mensagem_id?: string | null
          primeira_vez?: string | null
          ramo?: Database["public"]["Enums"]["triagem_ramo"]
          ramo_motivo?: string
          reclamou?: boolean
          status?: Database["public"]["Enums"]["triagem_status"]
          telefone_alternativo?: string | null
          telefone_alternativo_verificado?: boolean
          telefone_chat?: string | null
          telefone_confirmado?: string | null
          tentativas_passo?: number
          ultima_entrada_em?: string | null
          ultima_entrada_hash?: string | null
          ultima_entrada_id?: string | null
          ultima_pergunta_em?: string | null
          ultima_pergunta_mensagem_id?: string | null
          ultimo_envio_em?: string | null
          versao?: number
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_triagens_atendimento_id_fkey"
            columns: ["atendimento_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_atendimentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: true
            referencedRelation: "rel_whatsapp_conversas_abertas"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: true
            referencedRelation: "rel_whatsapp_tempo_medio_resposta"
            referencedColumns: ["conversa_id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: true
            referencedRelation: "whatsapp_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_primeira_mensagem_id_fkey"
            columns: ["primeira_mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_ultima_entrada_id_fkey"
            columns: ["ultima_entrada_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_triagens_ultima_pergunta_mensagem_id_fkey"
            columns: ["ultima_pergunta_mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_webhook_eventos: {
        Row: {
          created_at: string
          erro: string | null
          external_id: string
          id: string
          payload: NonNullable<Json>
          processado_em: string | null
          provedor: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          erro?: string | null
          external_id: string
          id?: string
          payload: NonNullable<Json>
          processado_em?: string | null
          provedor: string
        }
        Update: {
          created_at?: string
          erro?: string | null
          external_id?: string
          id?: string
          payload?: NonNullable<Json>
          processado_em?: string | null
          provedor?: string
        }
        Relationships: []
      }
    }
    Views: {
      agenda_maquinas: {
        Row: {
          created_at: string | null
          created_by: string | null
          descricao: string | null
          fim: string | null
          id: string | null
          inicio: string | null
          item_os_id: string | null
          maquina_id: string | null
          observacoes: string | null
          operador_id: string | null
          os_id: string | null
          prioridade: number | null
          status: string | null
          titulo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          fim?: string | null
          id?: string | null
          inicio?: string | null
          item_os_id?: string | null
          maquina_id?: string | null
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          prioridade?: number | null
          status?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          descricao?: string | null
          fim?: string | null
          id?: string | null
          inicio?: string | null
          item_os_id?: string | null
          maquina_id?: string | null
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          prioridade?: number | null
          status?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maquinas_agenda_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_agenda_os_item_id_fkey"
            columns: ["item_os_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      agente_metricas_dia: {
        Row: {
          barradas: number | null
          decisoes: number | null
          dia: string | null
          entregues: number | null
          escolhidas: number | null
          modo: string | null
          ramo: string | null
          sensiveis: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      agente_metricas_motivos_30_dias: {
        Row: {
          acao: string | null
          modo: string | null
          motivo: string | null
          n: number | null
          ramo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      agente_metricas_respostas: {
        Row: {
          resposta_id: string | null
          status: string | null
          tema: string | null
          ultimo_uso: string | null
          usos_ensaio_30_dias: number | null
          usos_real_30_dias: number | null
          usos_total: number | null
          versao: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      agente_metricas_sem_resposta_dia: {
        Row: {
          dia: string | null
          modo: string | null
          perguntas_sem_resposta: number | null
          ramo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      itens_os_comercial: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string | null
          descricao: string | null
          id: string | null
          largura: number | null
          ordem: number | null
          os_id: string | null
          produto_id: string | null
          quantidade: number | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "itens_os_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_os_financeiro: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string | null
          custo_unitario: number | null
          descricao: string | null
          id: string | null
          largura: number | null
          ordem: number | null
          os_id: string | null
          produto_id: string | null
          quantidade: number | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "itens_os_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_os_operacional: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string | null
          descricao: string | null
          id: string | null
          largura: number | null
          ordem: number | null
          os_id: string | null
          produto_id: string | null
          quantidade: number | null
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: number | null
          area_minima?: number | null
          area_total?: number | null
          area_unitaria?: number | null
          arquivo_id?: string | null
          created_at?: string | null
          descricao?: string | null
          id?: string | null
          largura?: number | null
          ordem?: number | null
          os_id?: string | null
          produto_id?: string | null
          quantidade?: number | null
          unidade?: string | null
        }
        Update: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: number | null
          area_minima?: number | null
          area_total?: number | null
          area_unitaria?: number | null
          arquivo_id?: string | null
          created_at?: string | null
          descricao?: string | null
          id?: string | null
          largura?: number | null
          ordem?: number | null
          os_id?: string | null
          produto_id?: string | null
          quantidade?: number | null
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "itens_os_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_os_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas_3d_config_financeiro: {
        Row: {
          acessorios_capitalizados: number | null
          ativa: boolean | null
          bico_padrao: string | null
          capacidade_x: number | null
          capacidade_y: number | null
          capacidade_z: number | null
          consumiveis_json: Json | null
          consumiveis_por_hora: number | null
          created_at: string | null
          custo_aquisicao: number | null
          custo_hora_calculado: number | null
          custo_hora_manual: number | null
          custo_hora_manual_at: string | null
          custo_hora_manual_usuario_id: string | null
          fabricante: string | null
          frete_aquisicao: number | null
          horas_acumuladas: number | null
          horas_produtivas_mensais: number | null
          infraestrutura_por_hora: number | null
          instalacao: number | null
          manutencao_por_hora: number | null
          maquina_id: string | null
          metodo_custo_hora: string | null
          modelo: string | null
          motivo_custo_manual: string | null
          nome: string | null
          placa_padrao: string | null
          possui_ams: boolean | null
          potencia_aquecimento_w: number | null
          potencia_media_w: number | null
          potencia_standby_w: number | null
          quantidade_slots: number | null
          serial: string | null
          tecnologia: string | null
          tipo: string | null
          updated_at: string | null
          valor_residual: number | null
          vida_util_horas: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "maquinas_3d_config_custo_hora_manual_usuario_id_fkey"
            columns: ["custo_hora_manual_usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "maquinas_3d_config_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: true
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      maquinas_financeiro: {
        Row: {
          alimentacao: string | null
          ativa: boolean | null
          avanco_m: number | null
          base_cobranca: string | null
          comprimento_util_m: number | null
          created_at: string | null
          custo_hora: number | null
          data_aquisicao: string | null
          disponibilidade_pct: number | null
          especificacoes: Json | null
          especificacoes_comerciais: Json | null
          fabricante: string | null
          forma_aquisicao: string | null
          horas_produtivas_mensais: number | null
          id: string | null
          imagem_url: string | null
          largura_util_m: number | null
          margem_lateral_m: number | null
          modelo: string | null
          nome: string | null
          numero_serie: string | null
          potencia_kw: number | null
          setor: string | null
          setup_min: number | null
          tempo_minimo_min: number | null
          tipo: string | null
          updated_at: string | null
          valor_aquisicao: number | null
          valor_residual: number | null
          velocidade_calculo_m2_h: number | null
          velocidade_calculo_texto: string | null
          velocidade_m2_h: number | null
          velocidade_mm_s: number | null
          vida_util_horas: number | null
        }
        ComputedFields: never
        Insert: {
          alimentacao?: string | null
          ativa?: boolean | null
          avanco_m?: number | null
          base_cobranca?: string | null
          comprimento_util_m?: number | null
          created_at?: string | null
          custo_hora?: number | null
          data_aquisicao?: string | null
          disponibilidade_pct?: number | null
          especificacoes?: Json | null
          especificacoes_comerciais?: Json | null
          fabricante?: string | null
          forma_aquisicao?: string | null
          horas_produtivas_mensais?: number | null
          id?: string | null
          imagem_url?: string | null
          largura_util_m?: number | null
          margem_lateral_m?: number | null
          modelo?: string | null
          nome?: string | null
          numero_serie?: string | null
          potencia_kw?: number | null
          setor?: string | null
          setup_min?: number | null
          tempo_minimo_min?: number | null
          tipo?: string | null
          updated_at?: string | null
          valor_aquisicao?: number | null
          valor_residual?: number | null
          velocidade_calculo_m2_h?: number | null
          velocidade_calculo_texto?: string | null
          velocidade_m2_h?: number | null
          velocidade_mm_s?: number | null
          vida_util_horas?: number | null
        }
        Update: {
          alimentacao?: string | null
          ativa?: boolean | null
          avanco_m?: number | null
          base_cobranca?: string | null
          comprimento_util_m?: number | null
          created_at?: string | null
          custo_hora?: number | null
          data_aquisicao?: string | null
          disponibilidade_pct?: number | null
          especificacoes?: Json | null
          especificacoes_comerciais?: Json | null
          fabricante?: string | null
          forma_aquisicao?: string | null
          horas_produtivas_mensais?: number | null
          id?: string | null
          imagem_url?: string | null
          largura_util_m?: number | null
          margem_lateral_m?: number | null
          modelo?: string | null
          nome?: string | null
          numero_serie?: string | null
          potencia_kw?: number | null
          setor?: string | null
          setup_min?: number | null
          tempo_minimo_min?: number | null
          tipo?: string | null
          updated_at?: string | null
          valor_aquisicao?: number | null
          valor_residual?: number | null
          velocidade_calculo_m2_h?: number | null
          velocidade_calculo_texto?: string | null
          velocidade_m2_h?: number | null
          velocidade_mm_s?: number | null
          vida_util_horas?: number | null
        }
        Relationships: []
      }
      maquinas_operacional: {
        Row: {
          alimentacao: string | null
          ativa: boolean | null
          avanco_m: number | null
          comprimento_util_m: number | null
          id: string | null
          largura_util_m: number | null
          margem_lateral_m: number | null
          nome: string | null
          setor: string | null
          tipo: string | null
        }
        ComputedFields: never
        Insert: {
          alimentacao?: string | null
          ativa?: boolean | null
          avanco_m?: number | null
          comprimento_util_m?: number | null
          id?: string | null
          largura_util_m?: number | null
          margem_lateral_m?: number | null
          nome?: string | null
          setor?: string | null
          tipo?: string | null
        }
        Update: {
          alimentacao?: string | null
          ativa?: boolean | null
          avanco_m?: number | null
          comprimento_util_m?: number | null
          id?: string | null
          largura_util_m?: number | null
          margem_lateral_m?: number | null
          nome?: string | null
          setor?: string | null
          tipo?: string | null
        }
        Relationships: []
      }
      materiais_3d_filamento_financeiro: {
        Row: {
          armazenamento: string | null
          codigo: string | null
          cor: string | null
          created_at: string | null
          custo_compra: number | null
          custo_por_grama_calculado: number | null
          densidade: number | null
          descontos: number | null
          diametro: number | null
          exige_secagem: boolean | null
          fator_aproveitamento: number | null
          frete_rateado: number | null
          linha: string | null
          marca: string | null
          material_id: string | null
          nome: string | null
          outros_custos: number | null
          peso_liquido: number | null
          peso_nominal: number | null
          potencia_secador: number | null
          tara_carretel: number | null
          temperatura_secagem: number | null
          tempo_secagem: number | null
          tipo: string | null
          tributos_aquisicao: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "materiais_3d_filamento_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: true
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      materiais_financeiro: {
        Row: {
          caracteristicas: string | null
          comprimento_bobina_m: number | null
          comprimento_chapa_m: number | null
          comprimento_util_m: number | null
          created_at: string | null
          custo_medio: number | null
          custo_unitario: number | null
          espessura_mm: number | null
          estoque: number | null
          estoque_maximo: number | null
          estoque_minimo: number | null
          formato: string | null
          fornecedor: string | null
          id: string | null
          largura_bobina_m: number | null
          largura_chapa_m: number | null
          largura_util_m: number | null
          localizacao: string | null
          nome: string | null
          status: string | null
          unidade: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      materiais_operacional: {
        Row: {
          caracteristicas: string | null
          comprimento_bobina_m: number | null
          comprimento_chapa_m: number | null
          comprimento_util_m: number | null
          created_at: string | null
          espessura_mm: number | null
          estoque: number | null
          estoque_minimo: number | null
          formato: string | null
          id: string | null
          largura_bobina_m: number | null
          largura_chapa_m: number | null
          largura_util_m: number | null
          localizacao: string | null
          nome: string | null
          status: string | null
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          caracteristicas?: string | null
          comprimento_bobina_m?: number | null
          comprimento_chapa_m?: number | null
          comprimento_util_m?: number | null
          created_at?: string | null
          espessura_mm?: number | null
          estoque?: number | null
          estoque_minimo?: number | null
          formato?: string | null
          id?: string | null
          largura_bobina_m?: number | null
          largura_chapa_m?: number | null
          largura_util_m?: number | null
          localizacao?: string | null
          nome?: string | null
          status?: string | null
          unidade?: string | null
        }
        Update: {
          caracteristicas?: string | null
          comprimento_bobina_m?: number | null
          comprimento_chapa_m?: number | null
          comprimento_util_m?: number | null
          created_at?: string | null
          espessura_mm?: number | null
          estoque?: number | null
          estoque_minimo?: number | null
          formato?: string | null
          id?: string | null
          largura_bobina_m?: number | null
          largura_chapa_m?: number | null
          largura_util_m?: number | null
          localizacao?: string | null
          nome?: string | null
          status?: string | null
          unidade?: string | null
        }
        Relationships: []
      }
      orcamento_itens_comercial: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string | null
          descricao: string | null
          especificacao: string | null
          gerado_por_item_id: string | null
          id: string | null
          instala_item_id: string | null
          largura: number | null
          orcamento_id: string | null
          ordem: number | null
          produto_id: string | null
          quantidade: number | null
          respostas: Json | null
          tipo_produto: string | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamento_itens_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_itens_financeiro: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string | null
          custo_formulas: number | null
          custo_origem: string | null
          custo_unitario: number | null
          descricao: string | null
          especificacao: string | null
          gerado_por_item_id: string | null
          id: string | null
          instala_item_id: string | null
          largura: number | null
          orcamento_id: string | null
          ordem: number | null
          produto_id: string | null
          quantidade: number | null
          respostas: Json | null
          tipo_produto: string | null
          unidade: string | null
          valor_total: number | null
          valor_unitario: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamento_itens_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamento_itens_operacional: {
        Row: {
          acabamento: string | null
          altura: number | null
          area_cobrada: number | null
          area_minima: number | null
          area_total: number | null
          area_unitaria: number | null
          arquivo_id: string | null
          created_at: string | null
          descricao: string | null
          especificacao: string | null
          gerado_por_item_id: string | null
          id: string | null
          instala_item_id: string | null
          largura: number | null
          orcamento_id: string | null
          ordem: number | null
          produto_id: string | null
          quantidade: number | null
          respostas: Json | null
          tipo_produto: string | null
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: number | null
          area_minima?: number | null
          area_total?: number | null
          area_unitaria?: number | null
          arquivo_id?: string | null
          created_at?: string | null
          descricao?: string | null
          especificacao?: string | null
          gerado_por_item_id?: string | null
          id?: string | null
          instala_item_id?: string | null
          largura?: number | null
          orcamento_id?: string | null
          ordem?: number | null
          produto_id?: string | null
          quantidade?: number | null
          respostas?: Json | null
          tipo_produto?: string | null
          unidade?: string | null
        }
        Update: {
          acabamento?: string | null
          altura?: number | null
          area_cobrada?: number | null
          area_minima?: number | null
          area_total?: number | null
          area_unitaria?: number | null
          arquivo_id?: string | null
          created_at?: string | null
          descricao?: string | null
          especificacao?: string | null
          gerado_por_item_id?: string | null
          id?: string | null
          instala_item_id?: string | null
          largura?: number | null
          orcamento_id?: string | null
          ordem?: number | null
          produto_id?: string | null
          quantidade?: number | null
          respostas?: Json | null
          tipo_produto?: string | null
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orcamento_itens_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_gerado_por_item_id_fkey"
            columns: ["gerado_por_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_instala_item_id_fkey"
            columns: ["instala_item_id"]
            isOneToOne: false
            referencedRelation: "orcamento_itens_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamento_itens_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos_comercial: {
        Row: {
          aprovado_em: string | null
          cliente_id: string | null
          cliente_nome: string | null
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          created_at: string | null
          created_by: string | null
          desconto_percentual: number | null
          descricao: string | null
          enviado_em: string | null
          id: string | null
          numero: number | null
          observacoes: string | null
          os_id: string | null
          status: Database["public"]["Enums"]["status_orcamento"] | null
          titulo: string | null
          updated_at: string | null
          validade_dias: number | null
          valor_subtotal: number | null
          valor_total: number | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "orcamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos_financeiro: {
        Row: {
          aprovado_em: string | null
          cliente_id: string | null
          cliente_nome: string | null
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          created_at: string | null
          created_by: string | null
          custo_estimado: number | null
          desconto_percentual: number | null
          descricao: string | null
          enviado_em: string | null
          id: string | null
          margem_estimada: number | null
          numero: number | null
          observacoes: string | null
          os_id: string | null
          status: Database["public"]["Enums"]["status_orcamento"] | null
          titulo: string | null
          updated_at: string | null
          validade_dias: number | null
          valor_subtotal: number | null
          valor_total: number | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "orcamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      orcamentos_operacional: {
        Row: {
          aprovado_em: string | null
          cliente_id: string | null
          cliente_nome: string | null
          contato_email: string | null
          contato_nome: string | null
          contato_telefone: string | null
          created_at: string | null
          created_by: string | null
          descricao: string | null
          enviado_em: string | null
          id: string | null
          numero: number | null
          observacoes: string | null
          os_id: string | null
          status: Database["public"]["Enums"]["status_orcamento"] | null
          titulo: string | null
          updated_at: string | null
          validade_dias: number | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "orcamentos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens_servico_comercial: {
        Row: {
          briefing: string | null
          cliente_id: string | null
          cliente_logo_url: string | null
          cliente_nome: string | null
          created_at: string | null
          created_by: string | null
          data_entrega_real: string | null
          designer_id: string | null
          estoque_baixado: boolean | null
          fechamento_estimado: boolean | null
          fechamento_estimativas: Json | null
          id: string | null
          maquina_id: string | null
          numero: number | null
          observacoes: string | null
          operador_id: string | null
          orcamento_id: string | null
          ordem_kanban: number | null
          prazo_entrega: string | null
          precisa_entrega: boolean | null
          precisa_instalacao: boolean | null
          prioridade: number | null
          produto_id: string | null
          responsavel_id: string | null
          setor_atual: string | null
          status: Database["public"]["Enums"]["status_os"] | null
          titulo: string | null
          updated_at: string | null
          valor_total: number | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ordens_servico_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_designer_id_fkey"
            columns: ["designer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens_servico_financeiro: {
        Row: {
          briefing: string | null
          cliente_id: string | null
          cliente_logo_url: string | null
          cliente_nome: string | null
          created_at: string | null
          created_by: string | null
          custo_previsto: number | null
          custo_real: number | null
          data_entrega_real: string | null
          designer_id: string | null
          fechamento_estimado: boolean | null
          fechamento_estimativas: Json | null
          id: string | null
          maquina_id: string | null
          margem_real: number | null
          numero: number | null
          observacoes: string | null
          operador_id: string | null
          orcamento_id: string | null
          ordem_kanban: number | null
          prazo_entrega: string | null
          precisa_entrega: boolean | null
          precisa_instalacao: boolean | null
          prioridade: number | null
          produto_id: string | null
          responsavel_id: string | null
          setor_atual: string | null
          status: Database["public"]["Enums"]["status_os"] | null
          titulo: string | null
          updated_at: string | null
          valor_total: number | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ordens_servico_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_designer_id_fkey"
            columns: ["designer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      ordens_servico_operacional: {
        Row: {
          briefing: string | null
          cliente_id: string | null
          cliente_logo_url: string | null
          cliente_nome: string | null
          created_at: string | null
          created_by: string | null
          data_entrega_real: string | null
          designer_id: string | null
          estoque_baixado: boolean | null
          fechamento_estimado: boolean | null
          fechamento_estimativas: Json | null
          id: string | null
          maquina_id: string | null
          numero: number | null
          observacoes: string | null
          operador_id: string | null
          orcamento_id: string | null
          ordem_kanban: number | null
          prazo_entrega: string | null
          precisa_entrega: boolean | null
          precisa_instalacao: boolean | null
          prioridade: number | null
          produto_id: string | null
          responsavel_id: string | null
          setor_atual: string | null
          status: Database["public"]["Enums"]["status_os"] | null
          titulo: string | null
          updated_at: string | null
          vendedor_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "ordens_servico_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_designer_id_fkey"
            columns: ["designer_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "ordens_servico_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "orcamentos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_orcamento_id_fkey"
            columns: ["orcamento_id"]
            isOneToOne: false
            referencedRelation: "vw_aprovacoes_orcamento"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_vendedor_id_fkey"
            columns: ["vendedor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      os_finalidade_v: {
        Row: {
          finalidade: string | null
          id: string | null
          local_mostruario: string | null
          motivo_interno: string | null
          os_origem_id: string | null
        }
        ComputedFields: never
        Insert: {
          finalidade?: string | null
          id?: string | null
          local_mostruario?: string | null
          motivo_interno?: string | null
          os_origem_id?: string | null
        }
        Update: {
          finalidade?: string | null
          id?: string | null
          local_mostruario?: string | null
          motivo_interno?: string | null
          os_origem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "ordens_servico_os_origem_id_fkey"
            columns: ["os_origem_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      os_perdas_financeiro: {
        Row: {
          created_at: string | null
          created_by: string | null
          custo_total: number | null
          custo_unitario: number | null
          id: string | null
          maquina_id: string | null
          material_id: string | null
          motivo: Database["public"]["Enums"]["motivo_perda"] | null
          observacoes: string | null
          operador_id: string | null
          os_id: string | null
          os_item_id: string | null
          quantidade_perdida: number | null
          quantidade_planejada: number | null
          quantidade_produzida: number | null
          unidade: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          custo_total?: number | null
          custo_unitario?: number | null
          id?: string | null
          maquina_id?: string | null
          material_id?: string | null
          motivo?: Database["public"]["Enums"]["motivo_perda"] | null
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          os_item_id?: string | null
          quantidade_perdida?: number | null
          quantidade_planejada?: number | null
          quantidade_produzida?: number | null
          unidade?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          custo_total?: number | null
          custo_unitario?: number | null
          id?: string | null
          maquina_id?: string | null
          material_id?: string | null
          motivo?: Database["public"]["Enums"]["motivo_perda"] | null
          observacoes?: string | null
          operador_id?: string | null
          os_id?: string | null
          os_item_id?: string | null
          quantidade_perdida?: number | null
          quantidade_planejada?: number | null
          quantidade_produzida?: number | null
          unidade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "os_perdas_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "os_perdas_operador_id_fkey"
            columns: ["operador_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_perdas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_custo_cheio: {
        Row: {
          custo_cheio: number | null
          custo_indireto: number | null
          custo_mao_obra: number | null
          custo_maquina: number | null
          custo_material: number | null
          custo_medio: number | null
          nome: string | null
          preco_base: number | null
          produto_id: string | null
          sem_ficha_de_material: boolean | null
          sem_hora_de_maquina: boolean | null
          sem_mao_de_obra: boolean | null
          sem_rateio: boolean | null
          tempo_producao_min: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      produto_custo_real: {
        Row: {
          custo_incompleto: boolean | null
          custo_ocupacao: number | null
          custo_producao: number | null
          custo_real: number | null
          familia: string | null
          margem_liquida_pct: number | null
          material_sem_custo: boolean | null
          multiplicador_regra_de_tres: number | null
          nome: string | null
          ocupacao_alvo_pct: number | null
          parceiro_abaixo_do_piso: boolean | null
          piso_custo_producao: number | null
          preco_balcao: number | null
          preco_minimo_recomendado: number | null
          preco_regra_de_tres: number | null
          produto_id: string | null
          sem_mao_de_obra: boolean | null
          sem_tinta: boolean | null
          tempo_presumido: boolean | null
          trava_que_manda: string | null
          tres_x_material: number | null
          velocidade_nominal_m2_h: number | null
          velocidade_usada_m2_h: number | null
          vezes_o_custo: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      produtos_comercial: {
        Row: {
          area_minima_cobrada: number | null
          ativo: boolean | null
          categoria: Database["public"]["Enums"]["categoria_produto"] | null
          created_at: string | null
          descricao: string | null
          espacamento_pecas_m: number | null
          exigencias: string | null
          familia: string | null
          id: string | null
          imagem_url: string | null
          maquina_padrao_id: string | null
          material_principal_id: string | null
          nome: string | null
          observacoes_internas: string | null
          preco_base: number | null
          preco_parceiro: number | null
          preco_publico: number | null
          preco_sugerido: number | null
          sku: string | null
          sugestoes_operacionais: Json | null
          tempo_producao_min: number | null
          tipo: Database["public"]["Enums"]["tipo_item"] | null
          unidade: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      produtos_financeiro: {
        Row: {
          area_minima_cobrada: number | null
          ativo: boolean | null
          categoria: Database["public"]["Enums"]["categoria_produto"] | null
          created_at: string | null
          custo_medio: number | null
          descricao: string | null
          exigencias: string | null
          familia: string | null
          id: string | null
          imagem_url: string | null
          maquina_padrao_id: string | null
          margem_minima: number | null
          margem_sugerida: number | null
          material_principal_id: string | null
          nome: string | null
          observacoes_internas: string | null
          preco_base: number | null
          preco_minimo: number | null
          preco_parceiro: number | null
          preco_publico: number | null
          preco_sugerido: number | null
          sku: string | null
          sugestoes_operacionais: Json | null
          tempo_producao_min: number | null
          tipo: Database["public"]["Enums"]["tipo_item"] | null
          unidade: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      produtos_operacional: {
        Row: {
          area_minima_cobrada: number | null
          ativo: boolean | null
          categoria: Database["public"]["Enums"]["categoria_produto"] | null
          created_at: string | null
          descricao: string | null
          espacamento_pecas_m: number | null
          exigencias: string | null
          familia: string | null
          id: string | null
          imagem_url: string | null
          maquina_padrao_id: string | null
          material_principal_id: string | null
          nome: string | null
          observacoes_internas: string | null
          sku: string | null
          sugestoes_operacionais: Json | null
          tempo_producao_min: number | null
          tipo: Database["public"]["Enums"]["tipo_item"] | null
          unidade: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          area_minima_cobrada?: number | null
          ativo?: boolean | null
          categoria?: Database["public"]["Enums"]["categoria_produto"] | null
          created_at?: string | null
          descricao?: string | null
          espacamento_pecas_m?: number | null
          exigencias?: string | null
          familia?: string | null
          id?: string | null
          imagem_url?: string | null
          maquina_padrao_id?: string | null
          material_principal_id?: string | null
          nome?: string | null
          observacoes_internas?: string | null
          sku?: string | null
          sugestoes_operacionais?: Json | null
          tempo_producao_min?: number | null
          tipo?: Database["public"]["Enums"]["tipo_item"] | null
          unidade?: string | null
          updated_at?: string | null
        }
        Update: {
          area_minima_cobrada?: number | null
          ativo?: boolean | null
          categoria?: Database["public"]["Enums"]["categoria_produto"] | null
          created_at?: string | null
          descricao?: string | null
          espacamento_pecas_m?: number | null
          exigencias?: string | null
          familia?: string | null
          id?: string | null
          imagem_url?: string | null
          maquina_padrao_id?: string | null
          material_principal_id?: string | null
          nome?: string | null
          observacoes_internas?: string | null
          sku?: string | null
          sugestoes_operacionais?: Json | null
          tempo_producao_min?: number | null
          tipo?: Database["public"]["Enums"]["tipo_item"] | null
          unidade?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "produtos_maquina_padrao_id_fkey"
            columns: ["maquina_padrao_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_material_principal_id_fkey"
            columns: ["material_principal_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
        ]
      }
      rel_faturamento_por_periodo: {
        Row: {
          faturamento: number | null
          ordens_servico: number | null
          pagamentos: number | null
          periodo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_lucro_por_os: {
        Row: {
          cliente: string | null
          criada_em: string | null
          custo: number | null
          custo_lancado: boolean | null
          custo_previsto: number | null
          lucro: number | null
          margem_percentual: number | null
          numero: number | null
          os_id: string | null
          receita: number | null
          status: Database["public"]["Enums"]["status_os"] | null
          titulo: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_margem_por_produto: {
        Row: {
          custo: number | null
          margem_percentual: number | null
          margem_valor: number | null
          primeira_venda: string | null
          produto: string | null
          quantidade: number | null
          receita: number | null
          ultima_venda: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_os_atrasadas: {
        Row: {
          cliente: string | null
          dias_atraso: number | null
          numero: number | null
          os_id: string | null
          prazo_entrega: string | null
          status: Database["public"]["Enums"]["status_os"] | null
          titulo: string | null
          valor_total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_previsto_realizado: {
        Row: {
          atraso: boolean | null
          cliente: string | null
          criada_em: string | null
          custo_lancado: boolean | null
          custo_previsto: number | null
          custo_realizado: number | null
          divergencia_custo: number | null
          divergencia_pct: number | null
          margem_prevista: number | null
          margem_realizada: number | null
          numero: number | null
          os_id: string | null
          receita_liquida: number | null
          retrabalho: number | null
          status: string | null
          titulo: string | null
          variacao_margem: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_producao_por_maquina: {
        Row: {
          apontamentos: number | null
          horas_produzidas: number | null
          maquina: string | null
          maquina_id: string | null
          ordens_servico: number | null
          primeiro_apontamento: string | null
          quantidade_produzida: number | null
          tipo: string | null
          ultimo_apontamento: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_retrabalho_por_setor: {
        Row: {
          custo_total: number | null
          ocorrencias: number | null
          primeira_ocorrencia: string | null
          retrabalhos: number | null
          setor: string | null
          ultima_ocorrencia: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_tempo_medio_por_etapa: {
        Row: {
          apontamentos_concluidos: number | null
          etapa: string | null
          horas_maxima: number | null
          horas_media: number | null
          horas_minima: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_whatsapp_conversas_abertas: {
        Row: {
          aberta_em: string | null
          atendente: string | null
          contato_nome: string | null
          conversa_id: string | null
          etiqueta: string | null
          mensagens_entrada: number | null
          mensagens_saida: number | null
          telefone: string | null
          ultima_mensagem_em: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      rel_whatsapp_tempo_medio_resposta: {
        Row: {
          atendente: string | null
          contato_nome: string | null
          conversa_id: string | null
          minutos_media_resposta: number | null
          minutos_mediana_geral: number | null
          minutos_mediana_resposta: number | null
          respostas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      role_permission_matrix: {
        Row: {
          permission: string | null
          role: Database["public"]["Enums"]["app_role"] | null
        }
        ComputedFields: never
        Insert: {
          permission?: string | null
          role?: never
        }
        Update: {
          permission?: string | null
          role?: never
        }
        Relationships: [
          {
            foreignKeyName: "perfil_permissoes_permissao_fkey"
            columns: ["permission"]
            isOneToOne: false
            referencedRelation: "permissoes"
            referencedColumns: ["chave"]
          },
        ]
      }
      triagem_metricas_30_dias: {
        Row: {
          abandonadas: number | null
          concluidas: number | null
          concluidas_com_tempo: number | null
          entregues_equipe: number | null
          enviou_boas_vindas: number | null
          mediana_segundos_ate_concluir: number | null
          pausadas_humano: number | null
          pediu_preco: number | null
          puladas: number | null
          ramo: string | null
          respondeu_nome: number | null
          triadas: number | null
          triagens_com_pausa_humano: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      triagem_metricas_dia: {
        Row: {
          abandonadas: number | null
          concluidas: number | null
          concluidas_com_tempo: number | null
          dia: string | null
          em_andamento: number | null
          entregues_equipe: number | null
          enviou_boas_vindas: number | null
          paradas_pelo_contato: number | null
          pausadas_desligada: number | null
          pausadas_humano: number | null
          pediu_preco: number | null
          puladas: number | null
          ramo: string | null
          respondeu_nome: number | null
          soma_segundos_ate_concluir: number | null
          triadas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      triagem_metricas_pausas_dia: {
        Row: {
          dia: string | null
          triagens_com_pausa_humano: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_aprovacoes_orcamento: {
        Row: {
          ajustes_abertos: number | null
          ajustes_total: number | null
          aprovado_em: string | null
          aprovado_por_nome: string | null
          artes_ajuste: number | null
          artes_aprovadas: number | null
          artes_sem_resposta: number | null
          artes_total: number | null
          cliente_id: string | null
          cliente_nome: string | null
          created_at: string | null
          enviado_em: string | null
          finalizado: boolean | null
          id: string | null
          numero: number | null
          os_id: string | null
          os_numero: number | null
          os_status: string | null
          status: string | null
          titulo: string | null
          ultima_decisao_em: string | null
          ultimo_pedido_em: string | null
          valor_total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "orcamentos_os_fk"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
        ]
      }
      vw_avisos_pendentes: {
        Row: {
          canal: string | null
          cliente: string | null
          cliente_id: string | null
          cliente_visivel: boolean | null
          created_at: string | null
          destinatario: string | null
          dias_parado: number | null
          entidade: string | null
          entidade_existe: boolean | null
          entidade_id: string | null
          evento: string | null
          id: string | null
          motivo_orfao: string | null
          nunca_tentado: boolean | null
          observacao: string | null
          os_numero: string | null
          sem_vinculo: boolean | null
          status: string | null
          tentativas: number | null
          titulo: string | null
          ultimo_erro: string | null
          whatsapp_configurado: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "notificacoes_fila_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificacoes_fila_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "vw_metragem_cliente"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      vw_compromissos: {
        Row: {
          ativo: boolean | null
          categoria: string | null
          com_comprovante: number | null
          credor: string | null
          cronograma_confirmado: boolean | null
          descricao: string | null
          documento_url: string | null
          encerrado_em: string | null
          financeira: string | null
          id: string | null
          maquina_id: string | null
          maquina_nome: string | null
          numero_contrato: string | null
          observacoes: string | null
          parcelas_abertas: number | null
          parcelas_atrasadas: number | null
          parcelas_geradas: number | null
          parcelas_pagas: number | null
          periodicidade: string | null
          portal_url: string | null
          primeira_parcela: string | null
          proximo_vencimento: string | null
          saldo_devedor: number | null
          sem_comprovante: number | null
          tipo: string | null
          total_parcelas: number | null
          ultimo_vencimento: string | null
          valor_aberto: number | null
          valor_atrasado: number | null
          valor_entrada: number | null
          valor_pago: number | null
          valor_parcela: number | null
          valor_total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "maquinas_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "rel_producao_por_maquina"
            referencedColumns: ["maquina_id"]
          },
          {
            foreignKeyName: "compromissos_financeiros_maquina_id_fkey"
            columns: ["maquina_id"]
            isOneToOne: false
            referencedRelation: "vw_patrimonio_maquinas"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_dashboard_atendimento: {
        Row: {
          abertas: number | null
          conversas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_comercial: {
        Row: {
          margem_prevista: number | null
          orcamentos_mes: number | null
          ticket_medio: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_custos_categoria: {
        Row: {
          categoria: string | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_estoque: {
        Row: {
          abaixo_minimo: number | null
          reservas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_financeiro: {
        Row: {
          custo: number | null
          faturamento: number | null
          faturamento_com_custo: number | null
          lucro: number | null
          margem: number | null
          os_com_custo: number | null
          os_total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_impressao_3d: {
        Row: {
          custo_previsto: number | null
          custo_real: number | null
          falhas: number | null
          gramas_consumidas: number | null
          horas_impressas: number | null
          jobs: number | null
          margem_real: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_logistica: {
        Row: {
          entregas: number | null
          status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_maquinas: {
        Row: {
          horas_produtivas: number | null
          maquinas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_operacao: {
        Row: {
          os: number | null
          status: Database["public"]["Enums"]["status_os"] | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_prazos: {
        Row: {
          atrasadas: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_qualidade: {
        Row: {
          inspecoes: number | null
          resultado: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_dashboard_retrabalho: {
        Row: {
          custo: number | null
          retrabalhos: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_envio_dos_documentos: {
        Row: {
          entregue_em: string | null
          envios: number | null
          erro_da_mensagem: string | null
          lido_em: string | null
          mensagem_saiu_em: string | null
          primeiro_envio_efetivo_em: string | null
          primeiro_envio_em: string | null
          referencia_id: string | null
          situacao_da_mensagem: string | null
          tipo: string | null
          ultima_mensagem_id: string | null
          ultimo_canal: string | null
          ultimo_enviado_por: string | null
          ultimo_envio_efetivo_em: string | null
          ultimo_envio_em: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "documentos_enviados_mensagem_id_fkey"
            columns: ["ultima_mensagem_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_mensagens"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_estoque_critico: {
        Row: {
          critico: boolean | null
          estoque_minimo: number | null
          material_id: string | null
          nome: string | null
          saldo_disponivel: number | null
          saldo_fisico: number | null
          saldo_reservado: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_fluxo_caixa: {
        Row: {
          categoria: string | null
          data: string | null
          origem: string | null
          os_id: string | null
          realizado: boolean | null
          tipo: string | null
          valor: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_metragem_cliente: {
        Row: {
          cliente_id: string | null
          cliente_nome: string | null
          m2_aprovado: number | null
          m2_aprovado_sem_os: number | null
          m2_em_aberto: number | null
          m2_em_os: number | null
          m2_orcado: number | null
          m2_produzido: number | null
          valor_orcado: number | null
          valor_os: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_movimentacoes_estoque: {
        Row: {
          created_at: string | null
          id: string | null
          lote_codigo: string | null
          lote_id: string | null
          material_id: string | null
          material_nome: string | null
          motivo: string | null
          origem: string | null
          os_id: string | null
          os_numero: number | null
          quantidade: number | null
          tipo: string | null
          unidade: string | null
          usuario_id: string | null
          usuario_nome: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "movimentacoes_estoque_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "material_lotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiais_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "vw_estoque_critico"
            referencedColumns: ["material_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_patrimonio_maquinas: {
        Row: {
          ativa: boolean | null
          compromisso: string | null
          compromisso_id: string | null
          cronograma_confirmado: boolean | null
          custo_hora: number | null
          data_aquisicao: string | null
          divida: number | null
          forma_aquisicao: string | null
          id: string | null
          modelo: string | null
          nome: string | null
          numero_serie: string | null
          patrimonio: number | null
          pendencia_divida: string | null
          pendencia_patrimonio: string | null
          valor_aquisicao: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_precos_propostas: {
        Row: {
          created_at: string | null
          custo: number | null
          decidido_em: string | null
          decidido_por: string | null
          id: string | null
          margem_atual: number | null
          margem_minima: number | null
          margem_proposta: number | null
          motivo: string | null
          nota: string | null
          origem: string | null
          piso: number | null
          preco_atual: number | null
          preco_proposto: number | null
          produto_ativo: boolean | null
          produto_id: string | null
          produto_nome: string | null
          status: string | null
          unidade: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "precos_propostas_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_cheio"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produto_custo_real"
            referencedColumns: ["produto_id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "precos_propostas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos_operacional"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_reembolsos_por_produto: {
        Row: {
          categoria: string | null
          media: number | null
          os: number | null
          produto: string | null
          reembolsos: number | null
          total: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_resultado_operacional_os: {
        Row: {
          custo_lancado: boolean | null
          custo_previsto: number | null
          custo_realizado: number | null
          divergencia: number | null
          lucro_operacional_realizado: number | null
          lucro_previsto: number | null
          margem_operacional: number | null
          margem_prevista: number | null
          os_id: string | null
          receita: number | null
          retrabalho: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_resultado_os: {
        Row: {
          atraso: boolean | null
          custo_lancado: boolean | null
          custo_previsto: number | null
          custo_previsto_materiais: number | null
          custo_previsto_origem: string | null
          custo_realizado: number | null
          custo_reservado: number | null
          descontos: number | null
          divergencia_custo: number | null
          lucro_previsto: number | null
          lucro_realizado: number | null
          margem_prevista: number | null
          margem_realizada: number | null
          os_id: string | null
          receita_bruta: number | null
          receita_liquida: number | null
          retrabalho: number | null
          status_financeiro:
            | Database["public"]["Enums"]["status_pagamento"]
            | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_saldo_conta: {
        Row: {
          agencia: string | null
          ativo: boolean | null
          banco: string | null
          conta: string | null
          conta_id: string | null
          lancamentos: number | null
          movimento: number | null
          nao_conciliados: number | null
          nome: string | null
          saldo_atual: number | null
          saldo_inicial: number | null
          saldo_inicial_data: string | null
          tipo: string | null
          ultimo_lancamento: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      vw_saldo_contas: {
        Row: {
          ativo: boolean | null
          banco: string | null
          conta_id: string | null
          nome: string | null
          pendentes_conciliacao: number | null
          saldo_inicial: number | null
          saldo_inicial_data: string | null
          saldo_real: number | null
          ultima_movimentacao: string | null
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean | null
          banco?: string | null
          conta_id?: string | null
          nome?: string | null
          pendentes_conciliacao?: never
          saldo_inicial?: number | null
          saldo_inicial_data?: string | null
          saldo_real?: never
          ultima_movimentacao?: never
        }
        Update: {
          ativo?: boolean | null
          banco?: string | null
          conta_id?: string | null
          nome?: string | null
          pendentes_conciliacao?: never
          saldo_inicial?: number | null
          saldo_inicial_data?: string | null
          saldo_real?: never
          ultima_movimentacao?: never
        }
        Relationships: []
      }
      vw_tarefas_kanban: {
        Row: {
          anexos: Json | null
          bloqueia_dependentes: boolean | null
          checklist: Json | null
          comentarios: Json | null
          completed_by: string | null
          created_at: string | null
          created_by: string | null
          dependencias: Json | null
          descricao: string | null
          fim_previsto: string | null
          fim_real: string | null
          id: string | null
          inicio_previsto: string | null
          inicio_real: string | null
          minutos_previstos: number | null
          minutos_realizados: number | null
          obrigatoria: boolean | null
          os_id: string | null
          os_item_id: string | null
          prazo: string | null
          prioridade: string | null
          responsavel_id: string | null
          setor: string | null
          status: string | null
          titulo: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          anexos?: Json | null
          bloqueia_dependentes?: boolean | null
          checklist?: Json | null
          comentarios?: Json | null
          completed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          dependencias?: Json | null
          descricao?: string | null
          fim_previsto?: string | null
          fim_real?: string | null
          id?: string | null
          inicio_previsto?: string | null
          inicio_real?: string | null
          minutos_previstos?: number | null
          minutos_realizados?: number | null
          obrigatoria?: boolean | null
          os_id?: string | null
          os_item_id?: string | null
          prazo?: string | null
          prioridade?: string | null
          responsavel_id?: string | null
          setor?: string | null
          status?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Update: {
          anexos?: Json | null
          bloqueia_dependentes?: boolean | null
          checklist?: Json | null
          comentarios?: Json | null
          completed_by?: string | null
          created_at?: string | null
          created_by?: string | null
          dependencias?: Json | null
          descricao?: string | null
          fim_previsto?: string | null
          fim_real?: string | null
          id?: string | null
          inicio_previsto?: string | null
          inicio_real?: string | null
          minutos_previstos?: number | null
          minutos_realizados?: number | null
          obrigatoria?: boolean | null
          os_id?: string | null
          os_item_id?: string | null
          prazo?: string | null
          prioridade?: string | null
          responsavel_id?: string | null
          setor?: string | null
          status?: string | null
          titulo?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "os_tarefas_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_os_item_id_fkey"
            columns: ["os_item_id"]
            isOneToOne: false
            referencedRelation: "itens_os_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "os_tarefas_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      vw_timeline_os: {
        Row: {
          created_at: string | null
          dados: Json | null
          descricao: string | null
          entidade: string | null
          entidade_id: string | null
          id: string | null
          os_id: string | null
          tipo: string | null
          titulo: string | null
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          dados?: Json | null
          descricao?: string | null
          entidade?: string | null
          entidade_id?: string | null
          id?: string | null
          os_id?: string | null
          tipo?: string | null
          titulo?: string | null
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          dados?: Json | null
          descricao?: string | null
          entidade?: string | null
          entidade_id?: string | null
          id?: string | null
          os_id?: string | null
          tipo?: string | null
          titulo?: string | null
          usuario_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_comercial"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_financeiro"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "ordens_servico_operacional"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "os_finalidade_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_lucro_por_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_os_atrasadas"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "rel_previsto_realizado"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_operacional_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_os_id_fkey"
            columns: ["os_id"]
            isOneToOne: false
            referencedRelation: "vw_resultado_os"
            referencedColumns: ["os_id"]
          },
          {
            foreignKeyName: "eventos_negocio_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _agente_avisar_equipe: {
        Args: {
          p_conversa: string
          p_entidade: string
          p_ligado: boolean
          p_motivo: string
        }
        Returns: string
      }
      _agente_cancelar_pendentes: {
        Args: { p_conversa?: string }
        Returns: number
      }
      _agente_cobre: { Args: { p_conversa: string }; Returns: boolean }
      _agente_degrau_permite: { Args: { p_conversa: string }; Returns: boolean }
      _agente_desligar_config: {
        Args: { p_motivo: string; p_usuario: string }
        Returns: boolean
      }
      _agente_frases_ok: { Args: { p_frases: string[] }; Returns: boolean }
      _agente_problemas_de_texto: {
        Args: {
          p_ramos: Database["public"]["Enums"]["triagem_ramo"][]
          p_texto: string
        }
        Returns: string[]
      }
      _agente_triagem_liberou: {
        Args: { p_conversa: string }
        Returns: boolean
      }
      _apply_pending_migration: { Args: { p_sql: string }; Returns: undefined }
      _carteira_exigir_gestor: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _carteira_itens: {
        Args: { p_de: string }
        Returns: {
          id: string
          tipo: string
        }[]
      }
      _carteira_pode_receber: { Args: { p_usuario: string }; Returns: boolean }
      _carteira_trocar_vendedor_do_orcamento: {
        Args: { p_de: string; p_id: string; p_para: string }
        Returns: boolean
      }
      _citacao_no_texto: { Args: { p_usuario: string }; Returns: string }
      _contexto_conta_pagar: { Args: { p_conta_id: string }; Returns: Json }
      _custo_texto_limpo: { Args: { p_texto: string }; Returns: string }
      _dias: { Args: { p: number }; Returns: string }
      _integridade_achados: {
        Args: Record<PropertyKey, never>
        Returns: {
          chave: string
          cliente: string
          estado: Json
          linha: string
          numero: number
          orcamento_id: string
          produto_id: string
          tipo: string
          urgente: boolean
        }[]
      }
      _integridade_brl: { Args: { p_valor: number }; Returns: string }
      _lead_avancar_pelos_orcamentos: {
        Args: { p_lead_id: string }
        Returns: string
      }
      _lead_do_orcamento: {
        Args: {
          p_cliente: string
          p_contato: string
          p_conversa: string
          p_criado_em: string
        }
        Returns: string
      }
      _lembrete_custos_enfileirar: {
        Args: {
          p_chave: string
          p_destino: string
          p_entidade_id: string
          p_evento: string
          p_mencionar: Json
          p_texto: string
        }
        Returns: string
      }
      _mencao_whatsapp: { Args: { p_usuario: string }; Returns: string }
      _negar_conta_pagar: {
        Args: { p_acao: string; p_conta_id: string; p_mensagem: string }
        Returns: Json
      }
      _os_avisar_grupo: {
        Args: {
          p_chave: string
          p_corpo: string
          p_mencionar: string[]
          p_os_id: string
          p_tipo: string
          p_titulo: string
        }
        Returns: string
      }
      _os_enfileirar_aviso: {
        Args: {
          p_evento: string
          p_os: Omit<
            Database["public"]["Tables"]["ordens_servico"]["Row"],
            Database["public"]["Tables"]["ordens_servico"]["ComputedFields"]
          >
        }
        Returns: string
      }
      _parceiro_aviso_publico: {
        Args: { p_publico: string }
        Returns: {
          comprou: boolean
          credito: number
          id: string
          nome: string
          telefone: string
          ultimo_aviso: string
        }[]
      }
      _parceiro_celular: { Args: { p_parceiro: string }; Returns: string }
      _parceiro_conceder_entrada: {
        Args: { p_parceiro_id: string }
        Returns: Json
      }
      _parceiro_garantir_chamado: {
        Args: { p_parceiro: string }
        Returns: string
      }
      _parceiros_sem_contato: {
        Args: Record<PropertyKey, never>
        Returns: {
          aberto_em: string
          atendimento_id: string
          comprou: boolean
          conversa_id: string
          credito: number
          credito_vence_em: string
          desde: string
          fechado_em: string
          fechado_por_nome: string
          fechado_sem_contato: boolean
          horas_sem_contato: number
          nome: string
          parceiro_id: string
          responsavel_id: string
          responsavel_nome: string
          responsavel_tel: string
          sem_contato: boolean
          ultima_entrada: string
          ultima_saida_equipe: string
        }[]
      }
      _preco_margem: {
        Args: { p_custo: number; p_preco: number }
        Returns: number
      }
      _preco_piso: {
        Args: { p_custo: number; p_margem_minima: number }
        Returns: number
      }
      _preco_proposta_numeros: {
        Args: {
          p_preco_atual: number
          p_preco_proposto: number
          p_produto_id: string
        }
        Returns: {
          base: string
          custo: number
          margem_atual: number
          margem_minima: number
          margem_proposta: number
          piso: number
        }[]
      }
      _reais: { Args: { p: number }; Returns: string }
      _triagem_bloqueado: { Args: { p_conversa: string }; Returns: boolean }
      _triagem_cancelar_pendentes: {
        Args: { p_conversa: string }
        Returns: number
      }
      _triagem_conhecido: { Args: { p_conversa: string }; Returns: string }
      _triagem_degrau_permite: {
        Args: { p_conversa: string; p_modo: string }
        Returns: boolean
      }
      _triagem_desligar_config: {
        Args: { p_motivo: string; p_usuario: string }
        Returns: boolean
      }
      _triagem_desligar_interno: {
        Args: { p_motivo: string; p_usuario: string }
        Returns: Json
      }
      _triagem_em_andamento: { Args: { p_conversa: string }; Returns: boolean }
      _triagem_hash: { Args: { p_valor: string }; Returns: string }
      _triagem_humano_na_conversa: {
        Args: { p_conversa: string }
        Returns: boolean
      }
      _triagem_lista_limpa: {
        Args: { p_formato: string; p_lista: Json }
        Returns: Json
      }
      _triagem_nome_e_marcador: { Args: { p_nome: string }; Returns: boolean }
      _triagem_nome_valido: { Args: { p_nome: string }; Returns: boolean }
      _triagem_normalizar_frase: { Args: { p_texto: string }; Returns: string }
      _triagem_numeros_validos: {
        Args: { p_numeros: string[] }
        Returns: boolean
      }
      _triagem_parece_robo: { Args: { p_texto: string }; Returns: string }
      _triagem_pausar: {
        Args: {
          p_motivo: string
          p_status: Database["public"]["Enums"]["triagem_status"]
          p_triagem: string
        }
        Returns: boolean
      }
      _triagem_problemas_de_texto: {
        Args: {
          p_modelo: boolean
          p_ramo: Database["public"]["Enums"]["triagem_ramo"]
          p_texto: string
        }
        Returns: string[]
      }
      _triagem_recompor_ultima: {
        Args: { p_conversas: string[]; p_textos: string[] }
        Returns: undefined
      }
      _triagem_sorteio: { Args: { p_conversa: string }; Returns: number }
      _triagem_texto_de_aviso: {
        Args: { p_max: number; p_texto: string }
        Returns: string
      }
      _triagem_texto_plano: { Args: { p_texto: string }; Returns: string }
      _wa_abrir_atendimento: {
        Args: {
          p_conversa_id: string
          p_origem: Database["public"]["Enums"]["whatsapp_origem_abertura"]
          p_usuario: string
        }
        Returns: string
      }
      _wa_chave_numero: { Args: { p: string }; Returns: string }
      _wa_classificar_contato: {
        Args: {
          p_anuncio: string
          p_cliente: string
          p_lead: string
          p_texto: string
        }
        Returns: Json
      }
      _wa_enfileirar_mensagem_da_equipe: {
        Args: {
          p_conversa_id: string
          p_fila: string
          p_origem: string
          p_texto: string
          p_usuario: string
        }
        Returns: Json
      }
      _wa_exigir_resposta: { Args: { p_usuario: string }; Returns: undefined }
      _wa_registrar_anuncio: {
        Args: {
          p_anuncio: string
          p_conta: boolean
          p_payload: Json
          p_quando: string
        }
        Returns: undefined
      }
      _wa_telefone_da_equipe: {
        Args: { p_telefone_normalizado: string }
        Returns: boolean
      }
      _whatsapp_dias_em_texto: { Args: { p_dias: number[] }; Returns: string }
      _whatsapp_hora_em_texto: { Args: { p_hora: string }; Returns: string }
      abrir_aprovacao: { Args: { p_token: string }; Returns: Json }
      agendar_os_interno: {
        Args: { p_a_partir_de?: string; p_os_id: string }
        Returns: Json
      }
      agendar_os_na_maquina: {
        Args: { p_a_partir_de?: string; p_os_id: string }
        Returns: Json
      }
      agente_conferir_envio: {
        Args: { p_conversa_id: string; p_resposta_id: string; p_versao: number }
        Returns: Json
      }
      agente_config_salvar: {
        Args: { p_config: Json; p_usuario: string }
        Returns: Json
      }
      agente_contexto: {
        Args: { p_conversa_id: string; p_mensagem_id: string }
        Returns: Json
      }
      agente_desligar: {
        Args: { p_motivo: string; p_usuario: string }
        Returns: Json
      }
      agente_evento: {
        Args: {
          p_conversa_id: string
          p_detalhe?: Json
          p_mensagem_id: string
          p_tipo: string
        }
        Returns: Json
      }
      agente_registrar: {
        Args: { p_conversa_id: string; p_decisao: Json; p_mensagem_id: string }
        Returns: Json
      }
      agente_resposta_aprovar: {
        Args: {
          p_id: string
          p_texto_novo?: string
          p_usuario: string
          p_versao_vista: number
        }
        Returns: Json
      }
      agente_resposta_arquivar: {
        Args: { p_id: string; p_usuario: string }
        Returns: Json
      }
      agente_resposta_rascunho: {
        Args: { p_id: string; p_usuario: string }
        Returns: Json
      }
      agente_resposta_salvar: {
        Args: {
          p_familia: string
          p_frases: string[]
          p_id: string
          p_origem?: string
          p_pergunta: string
          p_produto_id: string
          p_ramos: Database["public"]["Enums"]["triagem_ramo"][]
          p_resposta: string
          p_tema: string
          p_usuario: string
          p_versao_vista?: number
        }
        Returns: Json
      }
      agente_resumo: { Args: { p_dias?: number }; Returns: Json }
      agente_varrer: { Args: Record<PropertyKey, never>; Returns: Json }
      ajustar_estoque_material: {
        Args: {
          p_material_id: string
          p_motivo: string
          p_quantidade_contada: number
        }
        Returns: Json
      }
      alerta_integridade_orcamentos: {
        Args: { p_enfileirar?: boolean }
        Returns: Json
      }
      anexar_arquivo_conta_pagar: {
        Args: {
          p_caminho: string
          p_conta_id: string
          p_nome_arquivo: string
          p_tipo: string
        }
        Returns: Json
      }
      anexar_comprovante_parcela: {
        Args: { p_comprovante_url: string; p_conta_id: string }
        Returns: Json
      }
      anexar_comprovante_recebido: {
        Args: {
          p_caminho: string
          p_conversa_id: string
          p_mime: string
          p_nome: string
          p_tamanho: number
        }
        Returns: Json
      }
      api_consultar: {
        Args: { p_filtros?: Json; p_recurso: string; p_token: string }
        Returns: Json
      }
      api_executar: {
        Args: {
          p_acao: string
          p_args?: Json
          p_confirmado?: boolean
          p_token: string
        }
        Returns: Json
      }
      aplicar_custo_hora_sugerido: {
        Args: { p_maquina_id: string }
        Returns: Json
      }
      aprovar_orcamento: {
        Args: {
          p_observacao?: string
          p_orcamento_id: string
          p_versao_id?: string
        }
        Returns: Json
      }
      arquivo_do_pdf_gerado: { Args: { p_caminho: string }; Returns: Json }
      arquivo_em_aprovacao_aberta: {
        Args: { p_caminho: string }
        Returns: boolean
      }
      arte_aprovada_da_os: { Args: { p_os_id: string }; Returns: boolean }
      automacao_condicao_ok: {
        Args: {
          p_condicao: Json
          p_contexto: Json
          p_gatilho: Database["public"]["Enums"]["automacao_gatilho"]
        }
        Returns: boolean
      }
      automacao_contexto_os: {
        Args: {
          p_os: Omit<
            Database["public"]["Tables"]["ordens_servico"]["Row"],
            Database["public"]["Tables"]["ordens_servico"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      autorizar_margem_baixa: {
        Args: { p_motivo: string; p_os_id: string }
        Returns: Json
      }
      autorizar_saldo_devedor: {
        Args: { p_motivo: string; p_os_id: string }
        Returns: Json
      }
      avancar_os_status: {
        Args: {
          novo_status: Database["public"]["Enums"]["status_os"]
          os_id: string
        }
        Returns: {
          briefing: string | null
          cliente_id: string
          condicao_pagamento: Json | null
          contato_id: string | null
          created_at: string
          created_by: string | null
          custo_previsto: number
          custo_real: number
          data_entrega_real: string | null
          data_fechamento: string | null
          desconto: number
          designer_id: string | null
          endereco_entrega: Json | null
          estoque_baixado: boolean
          estoque_baixado_em: string | null
          fechamento_estimado: boolean
          fechamento_estimativas: NonNullable<Json>
          finalidade: string
          id: string
          local_mostruario: string | null
          lucro_previsto: number
          lucro_real: number
          maquina_id: string | null
          margem_prevista: number | null
          margem_real: number | null
          motivo_interno: string | null
          numero: number
          numero_os: number | null
          observacoes: string | null
          operador_id: string | null
          orcamento_id: string | null
          ordem_kanban: number
          os_origem_id: string | null
          prazo_cliente: string | null
          prazo_entrega: string | null
          prazo_interno: string | null
          precisa_entrega: boolean
          precisa_instalacao: boolean
          prioridade: number
          produto_id: string | null
          responsavel_id: string | null
          setor_atual: string | null
          status: Database["public"]["Enums"]["status_os"]
          status_comercial: string
          status_financeiro: Database["public"]["Enums"]["status_pagamento"]
          status_geral: string
          status_logistica: string
          status_producao: string
          titulo: string
          updated_at: string
          valor_total: number
          valor_venda: number
          vendedor_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ordens_servico"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      avisar_manualmente: {
        Args: { p_id: string; p_observacao?: string }
        Returns: Json
      }
      aviso_cliente_existe: { Args: { p_id: string }; Returns: boolean }
      aviso_registro_existe: {
        Args: { p_entidade: string; p_id: string }
        Returns: boolean
      }
      baixar_estoque_os: {
        Args: { p_consumos?: Json; p_os_id: string }
        Returns: Json
      }
      baixar_parcela_compromisso: {
        Args: {
          p_comprovante_url?: string
          p_conta_bancaria_id?: string
          p_conta_id: string
          p_data_pagamento: string
          p_forma_pagamento?: string
          p_lancar_caixa?: boolean
        }
        Returns: Json
      }
      base_de_consumo_item: {
        Args: { p_area_cobrada: number; p_quantidade: number }
        Returns: number
      }
      bex_normalizar_texto: { Args: { p_texto: string }; Returns: string }
      bloco_da_tv: {
        Args: { p_status: Database["public"]["Enums"]["status_os"] }
        Returns: string
      }
      breakdown_3d: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: {
          cliente: string
          custo_acabamento: number
          custo_energia: number
          custo_indireto: number
          custo_mao_obra: number
          custo_maquina: number
          custo_maquina_real: number
          custo_material: number
          custo_material_real: number
          custo_operacional: number
          divergencia_material: number
          gramas_reais: number
          horas_reais: number
          margem: number
          markup: number
          orcamento_id: string
          preco: number
          produzido: boolean
          quantidade: number
          status: string
          titulo: string
          valor_unitario: number
        }[]
      }
      buscar_usuario_para_portal: {
        Args: { p_busca: string }
        Returns: {
          email: string
          id: string
          nome: string
        }[]
      }
      can_see_financials: { Args: { _user_id: string }; Returns: boolean }
      can_see_prices: { Args: { _user_id: string }; Returns: boolean }
      cancelar_aviso: {
        Args: { p_id: string; p_motivo?: string }
        Returns: Json
      }
      cancelar_avisos_orfaos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      cancelar_pedido_compra: {
        Args: { p_motivo: string; p_pedido_id: string }
        Returns: Json
      }
      capacidade_das_maquinas: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: Json
      }
      capacidade_das_pessoas: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: Json
      }
      carteira_pessoas: { Args: Record<PropertyKey, never>; Returns: Json }
      carteira_previa: { Args: { p_de: string }; Returns: Json }
      catalogo_adicionar_ao_orcamento: {
        Args: {
          p_cliente_id?: string
          p_item_id: string
          p_modalidade: string
          p_orcamento_id?: string
          p_quantidade: number
          p_titulo?: string
        }
        Returns: Json
      }
      catalogo_apontar_foto: {
        Args: { p_foto_id: string; p_item_id: string }
        Returns: Json
      }
      catalogo_cotacao_atender: {
        Args: { p_atendida?: boolean; p_id: string }
        Returns: Json
      }
      catalogo_cotacoes: { Args: Record<PropertyKey, never>; Returns: Json }
      catalogo_gerar_link: {
        Args: {
          p_catalogo_id: string
          p_cliente_id?: string
          p_dias?: number
          p_itens: string[]
          p_titulo: string
        }
        Returns: Json
      }
      catalogo_gerar_orcamento: {
        Args: { p_cliente_id?: string; p_itens: Json; p_titulo?: string }
        Returns: Json
      }
      catalogo_importar: {
        Args: { p_catalogo_id: string; p_plano: Json }
        Returns: Json
      }
      catalogo_link_abrir: { Args: { p_token_hash: string }; Returns: Json }
      catalogo_link_pedir_cotacao: {
        Args: {
          p_itens: Json
          p_nome: string
          p_origem_hash?: string
          p_telefone: string
          p_token_hash: string
        }
        Returns: Json
      }
      catalogo_links: { Args: { p_catalogo_id: string }; Returns: Json }
      catalogo_painel_de_precos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      catalogo_precos: { Args: { p_catalogo_id: string }; Returns: Json }
      catalogo_previa_regras: {
        Args: { p_catalogo_id: string; p_regras: Json }
        Returns: Json
      }
      catalogo_registrar_fotos: {
        Args: { p_catalogo_id: string; p_fotos: Json; p_substituir?: boolean }
        Returns: Json
      }
      catalogo_resolver_duvida: {
        Args: { p_item_id: string; p_nota: string; p_unidade_preco: string }
        Returns: Json
      }
      catalogo_resumo: { Args: Record<PropertyKey, never>; Returns: Json }
      catalogo_revogar_link: { Args: { p_link_id: string }; Returns: Json }
      catalogo_salvar_regras: {
        Args: { p_catalogo_id: string; p_regras: Json }
        Returns: Json
      }
      celular_br_valido: { Args: { p_chave: string }; Returns: boolean }
      cliente_retirou: { Args: { p_os_id: string }; Returns: Json }
      comecar_na_maquina: {
        Args: { p_maquina_id: string; p_os_id: string }
        Returns: Json
      }
      comentar_arte: {
        Args: { p_arquivo_id: string; p_comentario: string }
        Returns: Json
      }
      comissoes_gerar_contas: {
        Args: { p_ids: string[]; p_vencimento: string }
        Returns: Json
      }
      comissoes_pagar: { Args: { p_ids: string[] }; Returns: Json }
      comissoes_painel: {
        Args: Record<PropertyKey, never>
        Returns: {
          base: number
          cliente: string
          conta_pagar_id: string
          conta_vencimento: string
          id: string
          os_numero: number
          os_titulo: string
          pago_em: string
          pct: number
          quando: string
          status: string
          usuario_id: string
          usuario_nome: string
          valor: number
        }[]
      }
      comprovantes_para_conferir: {
        Args: { p_orcamento_id?: string }
        Returns: Json
      }
      conciliar_extrato_com_contas_pagas: {
        Args: { p_aplicar?: boolean }
        Returns: Json
      }
      conciliar_extrato_com_pagamentos: {
        Args: { p_aplicar?: boolean }
        Returns: Json
      }
      conciliar_transacao: {
        Args: { p_caixa_movimento_id: string; p_transacao_id: string }
        Returns: Json
      }
      concluir_notificacao: {
        Args: {
          p_erro?: string
          p_id: string
          p_ok: boolean
          p_provider_message_id?: string
        }
        Returns: undefined
      }
      concluir_tarefa_os: {
        Args: { p_concluir?: boolean; p_tarefa_id: string }
        Returns: {
          anexos: NonNullable<Json>
          bloqueia_dependentes: boolean
          checklist: NonNullable<Json>
          cliente_id: string | null
          comentarios: NonNullable<Json>
          completed_by: string | null
          created_at: string
          created_by: string | null
          dependencias: NonNullable<Json>
          descricao: string | null
          fim_previsto: string | null
          fim_real: string | null
          id: string
          inicio_previsto: string | null
          inicio_real: string | null
          lead_id: string | null
          local: string | null
          minutos_previstos: number
          minutos_realizados: number
          obrigatoria: boolean
          os_id: string | null
          os_item_id: string | null
          prazo: string | null
          prioridade: string
          responsavel_id: string | null
          setor: string | null
          status: string
          tipo: Database["public"]["Enums"]["tipo_tarefa"]
          titulo: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "os_tarefas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      conferir_comprovante_do_orcamento: {
        Args: { p_conferido?: boolean; p_id: string }
        Returns: Json
      }
      conferir_retirada_compra: {
        Args: { p_id: string; p_obs?: string }
        Returns: undefined
      }
      confirmar_custo_fixo: {
        Args: { p_codigo: string; p_confirmar?: boolean; p_valor: number }
        Returns: Json
      }
      confirmar_envio_documento: {
        Args: { p_envio_id: string; p_usuario: string }
        Returns: Json
      }
      confirmar_pagamento: {
        Args: {
          p_comprovante?: string
          p_data?: string
          p_meio: string
          p_parcela_id: string
          p_referencia_externa?: string
          p_taxa?: number
          p_valor: number
        }
        Returns: Json
      }
      confirmar_pagamento_registrado: {
        Args: {
          p_data?: string
          p_pagamento_id: string
          p_referencia_externa?: string
        }
        Returns: Json
      }
      contas_a_receber: {
        Args: { p_incluir_quitadas?: boolean }
        Returns: Json
      }
      conversa_recebe_whatsapp: {
        Args: { p_telefone: string }
        Returns: boolean
      }
      converter_aprovado_pelo_cliente: {
        Args: { p_orcamento_id: string }
        Returns: Json
      }
      converter_lead_em_cliente: {
        Args: { p_criar_orcamento?: boolean; p_dados: Json; p_lead_id: string }
        Returns: Json
      }
      converter_orcamento_3d_em_os: {
        Args: { p_orcamento_3d_id: string }
        Returns: Json
      }
      converter_orcamento_3d_em_os_guard: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      converter_orcamento_em_os: {
        Args: { p_opcoes?: Json; p_orcamento_id: string }
        Returns: Json
      }
      convite_de_parceiro: {
        Args: { p_codigo: string }
        Returns: {
          convidado_por: string
          valido: boolean
        }[]
      }
      corrigir_dados_fatura_consumo: {
        Args: {
          p_bandeira_taxas: number
          p_consumo: number
          p_conta_pagar_id: string
          p_iluminacao_publica: number
          p_numero_nf: string
        }
        Returns: Json
      }
      criar_api_token: {
        Args: { p_dias?: number; p_nome: string }
        Returns: Json
      }
      criar_eventos_automacoes_recorrentes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      criar_jobs_3d_da_os: {
        Args: { p_orcamento_3d_id: string; p_os_id: string }
        Returns: number
      }
      criar_link_aprovacao: {
        Args: { p_arquivo_id: string; p_dias?: number }
        Returns: Json
      }
      criar_os_interna: {
        Args: {
          p_altura?: number
          p_finalidade: string
          p_largura?: number
          p_local?: string
          p_motivo: string
          p_os_origem?: string
          p_produto_id: string
          p_quantidade: number
          p_titulo: string
        }
        Returns: Json
      }
      custo_cheio_do_produto: { Args: { p_produto_id: string }; Returns: Json }
      custo_do_acabamento: { Args: { p_acabamento: string }; Returns: Json }
      custo_do_acabamento_interno: {
        Args: { p_acabamento: string }
        Returns: Json
      }
      custo_hora_sugerido: { Args: { p_maquina_id: string }; Returns: Json }
      custo_real_por_peca: {
        Args: { p_os_id?: string }
        Returns: {
          custo_mao_obra: number
          custo_material: number
          custo_outros: number
          custo_perda: number
          custo_previsto_unitario: number
          custo_real_total: number
          custo_real_unitario: number
          descricao: string
          divergencia_unitaria: number
          margem_real: number
          numero: number
          os_id: string
          os_item_id: string
          preco_unitario: number
          quantidade: number
          titulo: string
        }[]
      }
      dashboard_caixa: { Args: Record<PropertyKey, never>; Returns: Json }
      ddd_do_brasil: { Args: { p_ddd: string }; Returns: boolean }
      decidir_arte_por_token: {
        Args: {
          p_canal: string
          p_comentario: string
          p_decisao: string
          p_token_id: string
          p_usuario_id: string
        }
        Returns: Json
      }
      definir_desconto_do_orcamento: {
        Args: { p_modo: string; p_orcamento_id: string; p_valor: number }
        Returns: Json
      }
      definir_excecao_permissao: {
        Args: {
          p_concede: boolean
          p_expira_em: string
          p_motivo: string
          p_permissao: string
          p_usuario_id: string
        }
        Returns: Json
      }
      definir_maquina_da_os: {
        Args: { p_maquina_id: string; p_os_id: string }
        Returns: Json
      }
      definir_operador_da_os: {
        Args: { p_operador_id: string; p_os_id: string }
        Returns: Json
      }
      delete_filamento_3d: {
        Args: { p_material_id: string }
        Returns: undefined
      }
      delete_impressora_3d: {
        Args: { p_maquina_id: string }
        Returns: undefined
      }
      desconto_avaliar: {
        Args: {
          p_credito: number
          p_desconto: number
          p_orcamento_id: string
          p_subtotal: number
        }
        Returns: Json
      }
      desconto_do_orcamento: {
        Args: { p_modo?: string; p_orcamento_id: string; p_valor?: number }
        Returns: Json
      }
      desconto_em_reais: {
        Args: {
          p_credito: number
          p_informado: number
          p_modo: string
          p_subtotal: number
        }
        Returns: number
      }
      desconto_erro_de_entrada: {
        Args: {
          p_credito: number
          p_informado: number
          p_modo: string
          p_subtotal: number
        }
        Returns: string
      }
      desconto_situacao_interna: {
        Args: { p_informado?: number; p_modo?: string; p_orcamento_id: string }
        Returns: Json
      }
      desfazer_transferencia_de_carteira: {
        Args: { p_registro: string }
        Returns: Json
      }
      eh_gestor: { Args: { p_usuario: string }; Returns: boolean }
      endereco_da_entrega: { Args: { p_os_id: string }; Returns: string }
      enfileirar_notificacao: {
        Args: {
          p_canal: string
          p_cliente_id: string
          p_destinatario: string
          p_entidade: string
          p_entidade_id: string
          p_evento: string
          p_idempotency_key: string
          p_template: string
          p_variaveis: Json
        }
        Returns: string
      }
      enqueue_automacoes: {
        Args: {
          p_contexto?: Json
          p_entidade: string
          p_entidade_id: string
          p_gatilho: Database["public"]["Enums"]["automacao_gatilho"]
        }
        Returns: number
      }
      equipe_da_producao: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          id: string
          nome: string
          papeis: string[]
          tem_whatsapp: boolean
        }[]
      }
      equipe_para_venda: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
          tem_comissao: boolean
        }[]
      }
      estimativas_sem_reais: { Args: { p_estimativas: Json }; Returns: Json }
      estornar_baixa_estoque_os: {
        Args: { p_motivo: string; p_movimentacao_origem_id: string }
        Returns: Json
      }
      estornar_conta_pagar: {
        Args: { p_conta_id: string; p_motivo: string }
        Returns: Json
      }
      estornar_pagamento: {
        Args: { p_motivo: string; p_pagamento_id: string }
        Returns: Json
      }
      etapa_da_os: {
        Args: { p_status: Database["public"]["Enums"]["status_os"] }
        Returns: string
      }
      excluir_compra_fornecedor: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      fechar_apontamento_interno: {
        Args: {
          p_apontamento_id: string
          p_observacoes: string
          p_quantidade: number
          p_usuario_id: string
        }
        Returns: Json
      }
      fechar_os: { Args: { os_id: string }; Returns: Json }
      finalizar_apontamento: {
        Args: {
          p_apontamento_id: string
          p_observacoes?: string
          p_quantidade?: number
        }
        Returns: Json
      }
      fmt_brl: { Args: { p: number }; Returns: string }
      forcar_transicao_os: {
        Args: { p_motivo: string; p_novo_status: string; p_os_id: string }
        Returns: Json
      }
      fornecedor_codigo_normalizado: {
        Args: { p_codigo: string }
        Returns: string
      }
      fornecedor_fator_unidade: { Args: { p_unidade: string }; Returns: number }
      fornecedor_ler_numero: {
        Args: {
          p_campo: string
          p_maximo: number
          p_minimo: number
          p_valor: Json
        }
        Returns: number
      }
      fornecedor_normalizar_regras: {
        Args: { p_catalogo_id: string; p_regras: Json }
        Returns: Json
      }
      fornecedor_preco_venda: {
        Args: {
          p_arredondamento: number
          p_custo: number
          p_fator: number
          p_frete_por_peca: number
          p_margem_pct: number
          p_preco_fixo: number
        }
        Returns: number
      }
      fornecedor_precos_interno: {
        Args: { p_catalogo_id: string; p_regras?: Json }
        Returns: {
          adicional_por_cor: number
          arredondamento: number
          custo: number
          frete_por_peca: number
          item_id: string
          margem_pct: number
          modalidade: string
          motivo: string
          posicao: number
          preco_fixo: number
          preco_venda: number
          regra: string
        }[]
      }
      fornecedor_rotulo_modalidade: {
        Args: { p_modalidade: string }
        Returns: string
      }
      fornecedor_sem_valores: { Args: { p_texto: string }; Returns: string }
      fornecedor_texto_para_cliente: {
        Args: { p_codigo: string; p_fornecedor: string; p_texto: string }
        Returns: string
      }
      funil_comercial: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: {
          atrasado: boolean
          campanha: string
          cliente: string
          cliente_id: string
          criado_em: string
          data_inicio: string
          dias_para_prazo: number
          dias_parado: number
          estagio: string
          etapa: string
          lead_id: string
          nome: string
          orcamentos: number
          orcamentos_aprovados: number
          ordens: number
          ordens_concluidas: number
          origem: string
          prazo: string
          status: string
          valor_fechado: number
          valor_orcado: number
          valor_potencial: number
        }[]
      }
      gerar_codigo_convite: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      gerar_materiais_previstos_os: {
        Args: { p_os_id: string }
        Returns: number
      }
      gerar_parcelas_compromisso: {
        Args: { p_ate?: string; p_compromisso_id: string }
        Returns: Json
      }
      get_relatorios_prioritarios: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: Json
      }
      grupo_equipe_destino: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_any_permission: { Args: { _user_id: string }; Returns: boolean }
      has_permission: {
        Args: { _permission: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hash_token_aprovacao: { Args: { p_token: string }; Returns: string }
      hoje_br: { Args: Record<PropertyKey, never>; Returns: string }
      hoje_local: { Args: Record<PropertyKey, never>; Returns: string }
      identificacao_legal_os: { Args: { p_os_id: string }; Returns: string }
      importar_extrato: {
        Args: { p_conta_id: string; p_linhas: Json }
        Returns: Json
      }
      importar_flexi_jobs: {
        Args: {
          p_linhas: Json
          p_maquina_id: string
          p_origem: string
          p_usuario: string
        }
        Returns: Json
      }
      iniciar_apontamento: {
        Args: { p_etapa?: string; p_maquina_id: string; p_os_id: string }
        Returns: {
          agenda_id: string | null
          created_at: string
          etapa: string
          finalizado_em: string | null
          id: string
          iniciado_em: string
          maquina_id: string | null
          observacoes: string | null
          operador_id: string | null
          os_id: string | null
          quantidade: number
          setor: string | null
        }
        SetofOptions: {
          from: "*"
          to: "apontamentos_producao"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      itens_que_impedem_a_os: {
        Args: { p_orcamento_id: string }
        Returns: string[]
      }
      jsonb_sem_custo: { Args: { p_json: Json }; Returns: Json }
      lancar_fatura_consumo: {
        Args: {
          p_bandeira_taxas?: number
          p_competencia: string
          p_consumo?: number
          p_iluminacao_publica?: number
          p_numero_nf?: string
          p_unidade_id: string
          p_valor: number
          p_vencimento: string
        }
        Returns: Json
      }
      lembrete_credito_vencendo: {
        Args: { p_enfileirar?: boolean }
        Returns: Json
      }
      lembrete_diario_de_custos: {
        Args: { p_enfileirar?: boolean; p_hoje?: string }
        Returns: Json
      }
      lembrete_orcamentos_aprovados_sem_os: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      lembrete_parceiros_sem_contato: {
        Args: { p_enfileirar?: boolean; p_hoje?: string }
        Returns: Json
      }
      lembretes_da_equipe: { Args: Record<PropertyKey, never>; Returns: Json }
      ler_item_3d: { Args: { p_orcamento_3d_id: string }; Returns: Json }
      liberar_reservas_da_os: {
        Args: { p_motivo: string; p_os_id: string }
        Returns: number
      }
      logo_do_cliente: { Args: { _cliente_id: string }; Returns: string }
      mandar_para_acabamento: {
        Args: { p_os_id: string; p_quantidade?: number }
        Returns: Json
      }
      mandar_para_fila_de_producao: {
        Args: { p_operador_id: string; p_os_id: string }
        Returns: Json
      }
      manutencao_cancelar: { Args: { p_id: string }; Returns: Json }
      manutencao_concluir: {
        Args: {
          p_fornecedor?: string
          p_gerar_conta?: boolean
          p_id: string
          p_valor: number
          p_vencimento?: string
        }
        Returns: Json
      }
      manutencao_iniciar: { Args: { p_id: string }; Returns: Json }
      manutencao_lancar_gasto: {
        Args: {
          p_fornecedor: string
          p_gerar_conta?: boolean
          p_id: string
          p_valor: number
          p_vencimento: string
        }
        Returns: Json
      }
      manutencao_salvar: {
        Args: {
          p_custo_previsto?: number
          p_fim: string
          p_id: string
          p_inicio: string
          p_maquina_id: string
          p_remarcar?: boolean
          p_tipo: string
          p_titulo: string
        }
        Returns: Json
      }
      maquina_do_status: {
        Args: { p_status: Database["public"]["Enums"]["status_os"] }
        Returns: string
      }
      maquina_padrao_da_os: { Args: { p_os_id: string }; Returns: string }
      maquinas_para_comecar: { Args: { p_os_id: string }; Returns: Json }
      marcar_lead_perdido: {
        Args: { p_lead_id: string; p_motivo: string }
        Returns: Json
      }
      marco_notificavel_os: {
        Args: { _status: Database["public"]["Enums"]["status_os"] }
        Returns: string
      }
      materiais_faltantes_da_os: { Args: { p_os_id: string }; Returns: string }
      materiais_faltantes_os: {
        Args: { p_os_id: string }
        Returns: {
          disponivel: number
          faltante: number
          material: string
          material_id: string
          necessario: number
          unidade: string
        }[]
      }
      meta_comemorada: { Args: { p_nivel: string }; Returns: Json }
      meta_definir: {
        Args: {
          p_diamante_em_pct?: number
          p_mes: string
          p_meta: number
          p_pct_diamante?: number
          p_pct_ouro?: number
          p_usuario_id: string
        }
        Returns: Json
      }
      meta_fechar_mes: { Args: { p_mes: string }; Returns: Json }
      meta_painel: { Args: { p_mes?: string }; Returns: Json }
      meta_por_produto: { Args: { p_mes?: string }; Returns: Json }
      minha_meta: { Args: Record<PropertyKey, never>; Returns: Json }
      minhas_comissoes: { Args: Record<PropertyKey, never>; Returns: Json }
      minhas_permissoes: { Args: Record<PropertyKey, never>; Returns: string[] }
      nome_do_cliente: { Args: { _cliente_id: string }; Returns: string }
      nomes_da_equipe: {
        Args: { p_ids?: string[] }
        Returns: {
          id: string
          nome: string
        }[]
      }
      normalize_document: { Args: { _doc: string }; Returns: string }
      normalize_email: { Args: { _email: string }; Returns: string }
      normalize_phone: { Args: { _phone: string }; Returns: string }
      normalize_whatsapp_phone: { Args: { _phone: string }; Returns: string }
      ocultar_senha_provisoria_do_parceiro: {
        Args: { p_parceiro: string }
        Returns: number
      }
      ocultar_senhas_provisorias_vencidas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      onde_o_trabalho_para: { Args: Record<PropertyKey, never>; Returns: Json }
      orcamento_aplicar_preco: {
        Args: { p_modo: string; p_orcamento: string; p_usuario: string }
        Returns: Json
      }
      orcamento_congelar_versao: {
        Args: {
          p_aprovando: boolean
          p_orc: Omit<
            Database["public"]["Tables"]["orcamentos"]["Row"],
            Database["public"]["Tables"]["orcamentos"]["ComputedFields"]
          >
          p_uid: string
        }
        Returns: string
      }
      orcamento_de_parceiro_ativo: {
        Args: { p_orcamento: string }
        Returns: boolean
      }
      orcamento_definir_quem_trouxe: {
        Args: { p_orcamento_id: string; p_usuario_id: string }
        Returns: Json
      }
      orcamento_diferenca_da_versao: {
        Args: { p_orcamento: string }
        Returns: Json
      }
      orcamento_do_pix_da_conversa: {
        Args: { p_conversa_id: string }
        Returns: Json
      }
      orcamento_hash_atual: { Args: { p_orcamento: string }; Returns: string }
      orcamento_historico_de_versoes: {
        Args: { p_orcamento: string }
        Returns: Json
      }
      orcamento_itens_para_versao: {
        Args: { p_orcamento: string }
        Returns: Json
      }
      orcamento_link_publico: {
        Args: { p_orcamento_id: string }
        Returns: string
      }
      orcamento_precos_parceiro: {
        Args: { p_orcamento: string }
        Returns: {
          desconto_pct: number
          faixas: Json
          nivel_nome: string
          origem: string
          preco_parceiro: number
          preco_referencia: number
          produto_id: string
        }[]
      }
      orcamento_precos_parceiro_interno: {
        Args: { p_parceiro: string; p_produto: string }
        Returns: {
          faixas: Json
          preco_parceiro: number
        }[]
      }
      orcamento_retrato_diferencas: {
        Args: { p_guardado: Json; p_vivo: Json }
        Returns: Json
      }
      orcamento_transicao_permitida: {
        Args: { p_de: string; p_para: string }
        Returns: boolean
      }
      origem_remover_palavra: { Args: { p_palavra: string }; Returns: Json }
      origem_salvar_anuncio: {
        Args: {
          p_anuncio_id: string
          p_ativo: boolean
          p_nome_interno: string
          p_produto: string
        }
        Returns: Json
      }
      origem_salvar_conjunto: {
        Args: {
          p_ativo: boolean
          p_campanha_id: string
          p_campanha_nome: string
          p_conjunto_id: string
          p_nome: string
          p_produto_padrao: string
          p_tipo: string
        }
        Returns: Json
      }
      origem_salvar_palavra: {
        Args: { p_ativo: boolean; p_palavra: string; p_tipo?: string }
        Returns: Json
      }
      origem_vincular_anuncio: {
        Args: { p_anuncio_id: string; p_conjunto_id: string }
        Returns: Json
      }
      os_bloqueios_do_quadro: {
        Args: Record<PropertyKey, never>
        Returns: {
          bloqueios: Json
          os_id: string
        }[]
      }
      os_bloqueios_para: {
        Args: {
          novo_status: Database["public"]["Enums"]["status_os"]
          os_id: string
        }
        Returns: Json
      }
      os_definir_quem_trouxe: {
        Args: { p_os_id: string; p_usuario_id: string }
        Returns: Json
      }
      os_e_impressao_3d: {
        Args: { p_orcamento_id: string; p_os_id: string }
        Returns: boolean
      }
      os_espera_validacao_do_gestor: {
        Args: { p_os_id: string }
        Returns: boolean
      }
      os_esta_encerrada: {
        Args: { p_status: Database["public"]["Enums"]["status_os"] }
        Returns: boolean
      }
      os_ids_de_venda: { Args: Record<PropertyKey, never>; Returns: string[] }
      os_material_sem_baixa: {
        Args: { p_os_id: string }
        Returns: {
          custo_unitario: number
          falta: number
          material: string
          material_id: string
          unidade: string
        }[]
      }
      os_material_sem_baixa_texto: {
        Args: { p_os_id: string }
        Returns: string
      }
      os_saiu_fisicamente: { Args: { p_os_id: string }; Returns: boolean }
      os_sem_colunas_privadas: {
        Args: {
          p_os: Omit<
            Database["public"]["Tables"]["ordens_servico"]["Row"],
            Database["public"]["Tables"]["ordens_servico"]["ComputedFields"]
          >
        }
        Returns: {
          briefing: string | null
          cliente_id: string
          condicao_pagamento: Json | null
          contato_id: string | null
          created_at: string
          created_by: string | null
          custo_previsto: number
          custo_real: number
          data_entrega_real: string | null
          data_fechamento: string | null
          desconto: number
          designer_id: string | null
          endereco_entrega: Json | null
          estoque_baixado: boolean
          estoque_baixado_em: string | null
          fechamento_estimado: boolean
          fechamento_estimativas: NonNullable<Json>
          finalidade: string
          id: string
          local_mostruario: string | null
          lucro_previsto: number
          lucro_real: number
          maquina_id: string | null
          margem_prevista: number | null
          margem_real: number | null
          motivo_interno: string | null
          numero: number
          numero_os: number | null
          observacoes: string | null
          operador_id: string | null
          orcamento_id: string | null
          ordem_kanban: number
          os_origem_id: string | null
          prazo_cliente: string | null
          prazo_entrega: string | null
          prazo_interno: string | null
          precisa_entrega: boolean
          precisa_instalacao: boolean
          prioridade: number
          produto_id: string | null
          responsavel_id: string | null
          setor_atual: string | null
          status: Database["public"]["Enums"]["status_os"]
          status_comercial: string
          status_financeiro: Database["public"]["Enums"]["status_pagamento"]
          status_geral: string
          status_logistica: string
          status_producao: string
          titulo: string
          updated_at: string
          valor_total: number
          valor_venda: number
          vendedor_id: string | null
        }
        SetofOptions: {
          from: "ordens_servico"
          to: "ordens_servico"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      pagar_conta_pagar: {
        Args: {
          p_conta_bancaria_id?: string
          p_conta_id: string
          p_data_pagamento: string
          p_forma_pagamento?: string
        }
        Returns: Json
      }
      painel_funil_orcamentos: { Args: { p_dias?: number }; Returns: Json }
      parceiro_ajustar_credito: {
        Args: { p_descricao: string; p_parceiro_id: string; p_valor: number }
        Returns: undefined
      }
      parceiro_aprovar: { Args: { p_parceiro_id: string }; Returns: Json }
      parceiro_apurar_campanhas: {
        Args: { p_parceiro_id: string }
        Returns: number
      }
      parceiro_ativo_do_cliente: {
        Args: { p_cliente: string }
        Returns: string
      }
      parceiro_aviso_enviar: {
        Args: { p_aviso: string; p_ids: string[] }
        Returns: Json
      }
      parceiro_aviso_historico: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      parceiro_aviso_publico: { Args: { p_publico: string }; Returns: Json }
      parceiro_aviso_salvar: {
        Args: { p_publico: string; p_texto: string; p_titulo: string }
        Returns: string
      }
      parceiro_avisos_preferencia: {
        Args: { p_parceiro: string; p_sair: boolean }
        Returns: undefined
      }
      parceiro_cadastrar_por_convite: {
        Args: {
          p_cidade?: string
          p_codigo: string
          p_comprovacao?: string
          p_documento?: string
          p_email?: string
          p_estado?: string
          p_marca_nome: string
          p_origem?: Json
          p_ramo?: string
          p_ramo_outro?: string
          p_telefone?: string
          p_usuario_id: string
        }
        Returns: Json
      }
      parceiro_cadastrar_rapido: {
        Args: {
          p_codigo: string
          p_email: string
          p_nome: string
          p_origem?: Json
          p_senha: string
          p_telefone: string
          p_usuario_id: string
        }
        Returns: Json
      }
      parceiro_catalogo: {
        Args: Record<PropertyKey, never>
        Returns: {
          area_minima: number
          categoria: string
          faixas: Json
          nome: string
          oferta_id: string
          oferta_titulo: string
          origem: string
          por_area: boolean
          preco_parceiro: number
          preco_referencia: number
          produto_id: string
          tamanhos: Json
          unidade: string
        }[]
      }
      parceiro_catalogo_extras: {
        Args: Record<PropertyKey, never>
        Returns: {
          descricao: string
          imagem_url: string
          produto_id: string
          tipo: string
        }[]
      }
      parceiro_completar_cadastro: { Args: { p_dados: Json }; Returns: Json }
      parceiro_compras: {
        Args: { p_fim: string; p_inicio: string; p_parceiro_id: string }
        Returns: {
          metragem: number
          pedidos: number
          valor: number
        }[]
      }
      parceiro_conquistas_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          alcancado_em: string
          campanha: string
          id: string
          parceiro_nome: string
          recompensa: string
          valor_apurado: number
        }[]
      }
      parceiro_criar: {
        Args: {
          p_cliente_id: string
          p_nivel_fixo_id: string
          p_responsavel_id: string
        }
        Returns: string
      }
      parceiro_dar_credito_de_entrada: {
        Args: { p_ids: string[] }
        Returns: Json
      }
      parceiro_do_usuario: { Args: Record<PropertyKey, never>; Returns: string }
      parceiro_entregar_conquista: {
        Args: { p_conquista_id: string; p_observacao: string }
        Returns: undefined
      }
      parceiro_enviar_pedido: {
        Args: { p_orcamento_id: string; p_usar_credito: number }
        Returns: Json
      }
      parceiro_expirar_creditos: {
        Args: { p_parceiro_id?: string }
        Returns: Json
      }
      parceiro_faixas_por_area: {
        Args: Record<PropertyKey, never>
        Returns: {
          acima_de_m2: number
          preco_acima: number
          produto_id: string
        }[]
      }
      parceiro_marcar_oferta_vista: {
        Args: { p_oferta_id: string }
        Returns: undefined
      }
      parceiro_marcar_teste: {
        Args: { p_parceiro: string; p_teste: boolean }
        Returns: undefined
      }
      parceiro_nivel: { Args: { p_parceiro_id: string }; Returns: Json }
      parceiro_painel: { Args: Record<PropertyKey, never>; Returns: Json }
      parceiro_precos: {
        Args: { p_parceiro_id: string }
        Returns: {
          area_minima: number
          categoria: string
          faixas: Json
          nome: string
          oferta_id: string
          oferta_titulo: string
          origem: string
          por_area: boolean
          preco_parceiro: number
          preco_referencia: number
          produto_id: string
          tamanhos: Json
          unidade: string
        }[]
      }
      parceiro_reabrir_chamado: { Args: { p_parceiro: string }; Returns: Json }
      parceiro_salvar_marca: { Args: { p_dados: Json }; Returns: undefined }
      parceiro_simular_niveis: {
        Args: { p_descontos?: Json }
        Returns: {
          desconto_pct: number
          ganho_medio_parceiro: number
          margem_media_bex: number
          menor_margem_bex: number
          nivel: string
          ordem: number
          produtos_com_custo: number
          produtos_sem_custo: number
          quais_travam: string
          travados_no_piso: number
        }[]
      }
      parceiro_validar: {
        Args: { p_nota: string; p_parceiro: string }
        Returns: undefined
      }
      parceiro_venda_direta: {
        Args: { p_itens: Json; p_observacao?: string; p_pagamento: string }
        Returns: Json
      }
      parceiro_vincular_usuario: {
        Args: { p_parceiro_id: string; p_usuario_id: string }
        Returns: Json
      }
      parceiros_atribuir_atendente_padrao: {
        Args: { p_ids: string[] }
        Returns: number
      }
      parceiros_contador_periodo: {
        Args: { p_fim: string; p_inicio: string }
        Returns: Json
      }
      parceiros_creditos_painel: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      parceiros_pendentes: {
        Args: Record<PropertyKey, never>
        Returns: {
          cidade: string
          convidado_por: string
          criado_em: string
          documento: string
          email: string
          estado: string
          id: string
          nome: string
          status: string
          telefone: string
          tem_login: boolean
        }[]
      }
      parceiros_resumo: {
        Args: Record<PropertyKey, never>
        Returns: {
          cliente_id: string
          cliente_nome: string
          compras_30d: number
          conquistas_a_entregar: number
          criado_em: string
          dias_sem_comprar: number
          id: string
          metragem_orcada_30d: number
          nivel: Json
          nome: string
          orcamentos_30d: number
          pedidos_30d: number
          responsavel_nome: string
          saldo_credito: number
          status: string
          ultima_compra: string
          ultimo_acesso_em: string
          usuario_email: string
        }[]
      }
      parceiros_sem_contato: { Args: Record<PropertyKey, never>; Returns: Json }
      pedir_aval_do_gestor: {
        Args: { p_assunto: string; p_os_id: string }
        Returns: Json
      }
      pendencias_de_custo: {
        Args: Record<PropertyKey, never>
        Returns: {
          codigo: string
          rotulo: string
          tipo: string
        }[]
      }
      pendencias_de_decisoes: {
        Args: Record<PropertyKey, never>
        Returns: {
          chave: string
          link: string
          o_que_fazer: string
          quantidade: number
          quem_resolve: string
          severidade: string
          titulo: string
          total: number
        }[]
      }
      pendencias_de_preenchimento: {
        Args: Record<PropertyKey, never>
        Returns: {
          chave: string
          link: string
          o_que_fazer: string
          quantidade: number
          quem_resolve: string
          severidade: string
          titulo: string
          total: number
        }[]
      }
      pendencias_do_sistema: {
        Args: Record<PropertyKey, never>
        Returns: {
          chave: string
          link: string
          o_que_fazer: string
          quantidade: number
          quem_resolve: string
          severidade: string
          titulo: string
          total: number
        }[]
      }
      permissoes_da_pessoa: { Args: { p_usuario_id: string }; Returns: Json }
      permissoes_uso_no_banco: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      pode_ver_custo: { Args: { _user_id: string }; Returns: boolean }
      pode_ver_custo_de_maquina: {
        Args: { _user_id: string }
        Returns: boolean
      }
      ponto_de_equilibrio: { Args: { p_mes?: string }; Returns: Json }
      portal_arquivo_visivel: {
        Args: { p_arquivo_id: string; p_cliente_id: string }
        Returns: boolean
      }
      portal_cliente_da_conta: {
        Args: { p_cliente_id: string }
        Returns: boolean
      }
      portal_conferir_comprovante: {
        Args: { p_id: string; p_nota?: string; p_situacao: string }
        Returns: Json
      }
      portal_decidir_arte: {
        Args: { p_arquivo_id: string; p_comentario: string; p_decisao: string }
        Returns: Json
      }
      portal_decidir_arte_do_cliente: {
        Args: {
          p_arquivo_id: string
          p_canal: string
          p_cliente_id: string
          p_comentario: string
          p_decisao: string
          p_link_id: string
          p_usuario_id: string
        }
        Returns: Json
      }
      portal_documento_visivel: {
        Args: { p_cliente_id: string; p_documento_id: string }
        Returns: boolean
      }
      portal_enviar_mensagem: {
        Args: {
          p_cliente_id: string
          p_mensagem: string
          p_os_id: string
          p_tipo: string
        }
        Returns: Json
      }
      portal_gerar_link: {
        Args: { p_cliente_id: string; p_dias?: number }
        Returns: Json
      }
      portal_gravar_envio: {
        Args: {
          p_caminho: string
          p_cliente_id: string
          p_link_id: string
          p_mensagem: string
          p_nome: string
          p_origem: string
          p_os_id: string
          p_tipo: string
          p_usuario_id: string
        }
        Returns: Json
      }
      portal_gravar_mensagem: {
        Args: {
          p_cliente_id: string
          p_link_id: string
          p_mensagem: string
          p_origem: string
          p_os_id: string
          p_tipo: string
          p_usuario_id: string
        }
        Returns: Json
      }
      portal_link_abrir: { Args: { p_token_hash: string }; Returns: Json }
      portal_link_abrir_envio: {
        Args: { p_os_id: string; p_tipo: string; p_token_hash: string }
        Returns: Json
      }
      portal_link_decidir_arte: {
        Args: {
          p_arquivo_id: string
          p_comentario: string
          p_decisao: string
          p_token_hash: string
        }
        Returns: Json
      }
      portal_link_enviar_mensagem: {
        Args: {
          p_mensagem: string
          p_os_id: string
          p_tipo: string
          p_token_hash: string
        }
        Returns: Json
      }
      portal_link_objeto: {
        Args: { p_id: string; p_tipo: string; p_token_hash: string }
        Returns: Json
      }
      portal_link_registrar_envio: {
        Args: {
          p_caminho: string
          p_mensagem: string
          p_nome: string
          p_os_id: string
          p_tipo: string
          p_token_hash: string
        }
        Returns: Json
      }
      portal_links_do_cliente: { Args: { p_cliente_id: string }; Returns: Json }
      portal_meu_objeto: {
        Args: { p_id: string; p_tipo: string }
        Returns: Json
      }
      portal_meu_painel: { Args: { p_cliente_id?: string }; Returns: Json }
      portal_objeto_do_cliente: {
        Args: { p_cliente_id: string; p_id: string; p_tipo: string }
        Returns: Json
      }
      portal_painel_do_cliente: {
        Args: { p_cliente_id: string }
        Returns: Json
      }
      portal_pode_enviar_objeto: {
        Args: { p_bucket: string; p_nome: string }
        Returns: boolean
      }
      portal_pode_ler_objeto: {
        Args: { p_bucket: string; p_nome: string }
        Returns: boolean
      }
      portal_registrar_envio: {
        Args: {
          p_caminho: string
          p_cliente_id: string
          p_mensagem: string
          p_nome: string
          p_os_id: string
          p_tipo: string
        }
        Returns: Json
      }
      portal_revogar_link: { Args: { p_link_id: string }; Returns: Json }
      portal_situacao_do_link: { Args: { p_token_hash: string }; Returns: Json }
      portal_validar_envio: {
        Args: { p_cliente_id: string; p_os_id: string; p_tipo: string }
        Returns: number
      }
      preco_da_faixa: {
        Args: { p_produto_id: string; p_quantidade: number }
        Returns: {
          dias_para_vencer: number
          economia_na_proxima: number
          preco_m2_referencia: number
          preco_unitario: number
          proxima_faixa: number
          quantidade_minima: number
          vigencia_fim: string
        }[]
      }
      preco_da_faixa_interno: {
        Args: { p_produto_id: string; p_quantidade: number }
        Returns: {
          dias_para_vencer: number
          economia_na_proxima: number
          preco_m2_referencia: number
          preco_unitario: number
          proxima_faixa: number
          quantidade_minima: number
          vigencia_fim: string
        }[]
      }
      preco_proposta_aprovar: { Args: { p_id: string }; Returns: Json }
      preco_proposta_criar: {
        Args: { p_motivo: string; p_preco: number; p_produto_id: string }
        Returns: string
      }
      preco_proposta_recusar: {
        Args: { p_id: string; p_nota: string }
        Returns: Json
      }
      previsoes_desatualizadas: {
        Args: Record<PropertyKey, never>
        Returns: {
          custo_atual: number
          custo_previsto: number
          diferenca: number
          material: string
          numero: number
          os_id: string
          quantidade: number
          titulo: string
        }[]
      }
      produtividade_3d: {
        Args: { p_fim?: string; p_inicio?: string }
        Returns: {
          custo_energia: number
          custo_hora: number
          custo_maquina: number
          custo_material: number
          custo_por_peca: number
          custo_total: number
          gramas_consumidas: number
          horas_impressas: number
          horas_previstas: number
          jobs_concluidos: number
          jobs_falha: number
          maquina: string
          maquina_id: string
          minutos_por_peca: number
          pecas_produzidas: number
          taxa_falha_pct: number
        }[]
      }
      produtos_com_custo_incompleto: {
        Args: Record<PropertyKey, never>
        Returns: {
          materiais: number
          materiais_sem_custo: string
          produto: string
          produto_id: string
        }[]
      }
      programa_parceiros_publico: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      proximo_horario_livre: {
        Args: {
          p_a_partir_de?: string
          p_maquina_id: string
          p_minutos: number
        }
        Returns: string
      }
      proximo_horario_livre_interno: {
        Args: {
          p_a_partir_de?: string
          p_maquina_id: string
          p_minutos: number
        }
        Returns: string
      }
      quitar_parcelas_ate: {
        Args: { p_ate: string; p_compromisso_id: string }
        Returns: Json
      }
      recalcular_custo_produto: {
        Args: { p_produto_id: string }
        Returns: undefined
      }
      recalcular_estoque_material: {
        Args: { p_material_id: string }
        Returns: undefined
      }
      recalcular_previsao_custos: { Args: { p_os_id?: string }; Returns: Json }
      recalcular_status_financeiro_os: {
        Args: { p_os_id: string }
        Returns: undefined
      }
      recalcular_taxa_prazo: { Args: { p_orc: string }; Returns: undefined }
      receber_item_compra: {
        Args: {
          p_custo_unitario?: number
          p_item_id: string
          p_nota?: string
          p_quantidade: number
        }
        Returns: Json
      }
      receber_pedido_compra: {
        Args: { p_itens: Json; p_nota?: string; p_pedido_id: string }
        Returns: Json
      }
      redistribuir_jobs_3d_da_os: {
        Args: { p_maquinas?: string[]; p_os_id: string }
        Returns: Json
      }
      reembolso_cancelar: { Args: { p_id: string }; Returns: Json }
      reembolso_decidir: {
        Args: { p_aprovar: boolean; p_id: string; p_motivo?: string }
        Returns: Json
      }
      reembolso_pedir: {
        Args: {
          p_categoria: string
          p_comprovante_path: string
          p_data_compra: string
          p_descricao: string
          p_destino: string
          p_fornecedor?: string
          p_os_id?: string
          p_os_item_id?: string
          p_valor: number
        }
        Returns: Json
      }
      reembolso_semaforo: {
        Args: { p_ignorar?: string; p_os_id: string; p_valor: number }
        Returns: Json
      }
      registrar_aceite_da_arte: {
        Args: { p_canal?: string; p_observacao?: string; p_os_id: string }
        Returns: Json
      }
      registrar_aprovacao_interna: {
        Args: {
          p_arquivo_id: string
          p_canal?: string
          p_cliente_contato_id?: string
          p_decisao: string
          p_observacao?: string
          p_os_id: string
        }
        Returns: Json
      }
      registrar_compra_fornecedor: { Args: { p: Json }; Returns: string }
      registrar_decisao_aprovacao: {
        Args: { p_comentario?: string; p_decisao: string; p_token: string }
        Returns: Json
      }
      registrar_entrada_material: {
        Args: {
          p_custo_unitario: number
          p_fornecedor?: string
          p_localizacao?: string
          p_material_id: string
          p_nota?: string
          p_observacao?: string
          p_quantidade: number
          p_validade?: string
        }
        Returns: Json
      }
      registrar_envio_documento: {
        Args: {
          p_canal: string
          p_conversa_id?: string
          p_documento_id?: string
          p_mensagem_id?: string
          p_referencia_id: string
          p_tipo: string
          p_usuario: string
        }
        Returns: Json
      }
      registrar_evento_os: {
        Args: {
          p_dados?: Json
          p_descricao?: string
          p_entidade: string
          p_entidade_id: string
          p_os_id: string
          p_tipo: string
          p_titulo: string
        }
        Returns: undefined
      }
      registrar_inspecao: {
        Args: {
          p_checklist_id?: string
          p_fotos?: Json
          p_observacao?: string
          p_os_id: string
          p_os_item_id?: string
          p_respostas?: Json
          p_resultado: string
        }
        Returns: {
          checklist_id: string | null
          created_at: string
          data: string
          fotos: NonNullable<Json>
          id: string
          observacao: string | null
          os_id: string
          os_item_id: string | null
          responsavel_id: string | null
          respostas: NonNullable<Json>
          resultado: string
          tarefa_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "qualidade_inspecoes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      registrar_saida_material: {
        Args: {
          p_material_id: string
          p_motivo: string
          p_observacao?: string
          p_quantidade: number
        }
        Returns: Json
      }
      remover_anexo_conta_pagar: {
        Args: { p_anexo_id: string; p_motivo?: string }
        Returns: Json
      }
      remover_excecao_permissao: {
        Args: { p_motivo: string; p_permissao: string; p_usuario_id: string }
        Returns: Json
      }
      remover_item_3d_do_orcamento: {
        Args: { p_orcamento_3d_id: string }
        Returns: undefined
      }
      remover_trofeu_do_orcamento: {
        Args: { p_item_id: string }
        Returns: Json
      }
      renovar_orcamento_vencido: {
        Args: { p_orcamento_id: string }
        Returns: Json
      }
      require_permission: { Args: { _permission: string }; Returns: string }
      reservar_materiais_os: { Args: { p_os_id: string }; Returns: Json }
      reservar_materiais_os_interno: {
        Args: { p_os_id: string; p_uid: string }
        Returns: Json
      }
      reservar_notificacoes: {
        Args: { p_limite?: number }
        Returns: {
          canal: string
          cliente_id: string | null
          created_at: string
          destinatario: string
          entidade: string
          entidade_id: string
          entregue_em: string | null
          enviado_em: string | null
          enviado_manualmente: boolean
          evento: string
          id: string
          idempotency_key: string
          lido_em: string | null
          max_tentativas: number
          observacao: string | null
          provider_message_id: string | null
          provider_status: string | null
          proxima_tentativa_em: string
          status: string
          template: string
          tentativas: number
          ultimo_erro: string | null
          updated_at: string
          variaveis: NonNullable<Json>
        }[]
        SetofOptions: {
          from: "*"
          to: "notificacoes_fila"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      resolver_decisao: {
        Args: { p_chave: string; p_resposta?: string }
        Returns: undefined
      }
      responder_orcamento_publico: {
        Args: {
          p_decisao: string
          p_ip: string
          p_nome: string
          p_observacao: string
          p_token: string
        }
        Returns: Json
      }
      revogar_api_token: { Args: { p_id: string }; Returns: undefined }
      rip_decidir_vinculo: {
        Args: {
          p_acao: string
          p_motivo: string
          p_orcamento_item_id: string
          p_rip_job_id: string
          p_usuario: string
        }
        Returns: Json
      }
      rip_gravar_sugestoes: {
        Args: { p_sugestoes: Json; p_usuario: string }
        Returns: Json
      }
      saldo_contas_bancarias: {
        Args: Record<PropertyKey, never>
        Returns: {
          agencia: string
          banco: string
          conta: string
          conta_id: string
          entradas: number
          lancamentos: number
          nao_conciliados: number
          nome: string
          saidas: number
          saldo_atual: number
          saldo_inicial: number
          saldo_inicial_data: string
          ultimo_lancamento: string
        }[]
      }
      salvar_fornecedor: {
        Args: {
          p_ativo: boolean
          p_categorias: string[]
          p_cnpj: string
          p_email: string
          p_endereco: string
          p_id: string
          p_nome: string
          p_observacoes: string
          p_razao_social: string
          p_site: string
          p_telefone: string
        }
        Returns: string
      }
      salvar_item_3d_no_orcamento: {
        Args: {
          p_custo_acabamento: number
          p_custo_energia: number
          p_custo_indireto: number
          p_custo_mao_obra: number
          p_custo_maquina: number
          p_custo_material: number
          p_custo_operacional: number
          p_custo_por_grama: number
          p_custo_risco: number
          p_foto_arquivo_id?: string
          p_gramas: number
          p_inputs: Json
          p_lucro: number
          p_maquina_id: string
          p_margem: number
          p_markup: number
          p_material_descricao?: string
          p_material_id: string
          p_orcamento_3d_id: string
          p_orcamento_id: string
          p_preco: number
          p_quantidade: number
          p_resultados: Json
          p_tempo_segundos: number
          p_titulo: string
        }
        Returns: Json
      }
      salvar_orcamento_3d: {
        Args: {
          p_arquivo_id: string
          p_cliente_id: string
          p_custo_acabamento: number
          p_custo_energia: number
          p_custo_indireto: number
          p_custo_mao_obra: number
          p_custo_maquina: number
          p_custo_material: number
          p_custo_operacional: number
          p_custo_por_grama: number
          p_custo_risco: number
          p_gramas: number
          p_inputs: Json
          p_lucro: number
          p_maquina_id: string
          p_margem: number
          p_markup: number
          p_material_id: string
          p_preco: number
          p_quantidade: number
          p_resultados: Json
          p_tempo_segundos: number
          p_titulo: string
        }
        Returns: string
      }
      salvar_pedido_compra: {
        Args: {
          p_enviar?: boolean
          p_fornecedor: string
          p_itens: Json
          p_observacoes?: string
          p_pedido_id: string
          p_previsao_entrega?: string
        }
        Returns: Json
      }
      salvar_trofeu_no_orcamento: {
        Args: {
          p_arte: Json
          p_custo_unitario: number
          p_descricao: string
          p_especificacao: string
          p_item_id: string
          p_modelo_id: string
          p_orcamento_id: string
          p_parametros: Json
          p_quantidade: number
          p_valor_unitario: number
        }
        Returns: Json
      }
      sincronizar_precificacao_do_produto: {
        Args: { p_produto_id: string }
        Returns: undefined
      }
      situacao_qualidade_os: { Args: { p_os_id: string }; Returns: Json }
      somar_dias_uteis: {
        Args: { p_data: string; p_dias: number }
        Returns: string
      }
      status_da_maquina: {
        Args: { p_tipo: string }
        Returns: Database["public"]["Enums"]["status_os"]
      }
      status_os_exige_validacoes_producao: {
        Args: { _status: Database["public"]["Enums"]["status_os"] }
        Returns: boolean
      }
      sugerir_compra_da_os: {
        Args: { p_os_id: string }
        Returns: {
          faltante: number
          fornecedor_sugerido: string
          material: string
          material_id: string
          ultimo_custo: number
          unidade: string
        }[]
      }
      tarefas_que_bloqueiam_os: { Args: { p_os_id: string }; Returns: number }
      telefone_estrangeiro: { Args: { p_telefone: string }; Returns: boolean }
      telefone_legivel: { Args: { p_telefone: string }; Returns: string }
      telefone_recebe_whatsapp: {
        Args: { p_telefone: string }
        Returns: boolean
      }
      terminar_na_maquina: {
        Args: { p_os_id: string; p_quantidade?: number }
        Returns: Json
      }
      terminar_so_esta_maquina: {
        Args: { p_maquina_id: string; p_os_id: string; p_quantidade?: number }
        Returns: Json
      }
      teto_do_apontamento: {
        Args: { p_iniciado_em: string; p_tipo: string }
        Returns: string
      }
      tg_dias_uteis: { Args: { p_ate: string; p_de: string }; Returns: number }
      tg_meta_montar: {
        Args: {
          m: Omit<
            Database["public"]["Tables"]["metas_vendas"]["Row"],
            Database["public"]["Tables"]["metas_vendas"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      tg_meta_nivel: {
        Args: { p_diamante_em: number; p_meta: number; p_pago: number }
        Returns: string
      }
      tg_meta_realizado: {
        Args: { p_mes: string; p_usuario: string }
        Returns: {
          os_vendidas: number
          pago: number
          vendido: number
        }[]
      }
      tipos_de_maquina: {
        Args: Record<PropertyKey, never>
        Returns: {
          etapa_padrao: string
          ordem: number
          status_producao: Database["public"]["Enums"]["status_os"]
          tipo: string
        }[]
      }
      transferir_carteira: {
        Args: { p_assinatura: string; p_de: string; p_para: string }
        Returns: Json
      }
      triagem_aplicar: {
        Args: { p_resultado: Json; p_triagem_id: string; p_versao: number }
        Returns: Json
      }
      triagem_config_salvar: {
        Args: { p_config: Json; p_usuario: string }
        Returns: Json
      }
      triagem_desligar: {
        Args: { p_motivo: string; p_usuario: string }
        Returns: Json
      }
      triagem_dono_da_conversa: {
        Args: { p_conversa_id: string }
        Returns: string
      }
      triagem_enviar: {
        Args: {
          p_atraso_s: number
          p_chave: string
          p_codigos: string[]
          p_ordem: number
          p_passo: string
          p_texto: string
          p_triagem_id: string
        }
        Returns: Json
      }
      triagem_gravar_no_cadastro: {
        Args: { p_triagem_id: string }
        Returns: Json
      }
      triagem_ler_ou_abrir: {
        Args: {
          p_contexto?: Json
          p_conversa_id: string
          p_mensagem_id: string
        }
        Returns: Json
      }
      triagem_passo_salvar: {
        Args: {
          p_ativo?: boolean
          p_codigo: string
          p_ramo: Database["public"]["Enums"]["triagem_ramo"]
          p_repeticao?: string
          p_texto: string
          p_usuario: string
          p_variantes?: string[]
        }
        Returns: Json
      }
      triagem_resposta_salvar: {
        Args: {
          p_ativo?: boolean
          p_casamento: Database["public"]["Enums"]["triagem_casamento"]
          p_frase: string
          p_intencao: Database["public"]["Enums"]["triagem_intencao"]
          p_passo: string
          p_usuario: string
        }
        Returns: Json
      }
      triagem_varrer: { Args: Record<PropertyKey, never>; Returns: Json }
      tv_aprovar_pareamento: {
        Args: { p_codigo: string; p_nome: string }
        Returns: Json
      }
      tv_conferir_dispositivo: { Args: { p_token_hash: string }; Returns: Json }
      tv_criar_pareamento: {
        Args: { p_codigo: string; p_retirada_hash: string }
        Returns: Json
      }
      tv_criar_pareamento_da_origem: {
        Args: {
          p_codigo: string
          p_origem_hash: string
          p_retirada_hash: string
        }
        Returns: Json
      }
      tv_definir_pin: { Args: { p_pin: string }; Returns: Json }
      tv_entrar_com_pin: {
        Args: { p_origem_hash: string; p_pin: string; p_token_hash: string }
        Returns: Json
      }
      tv_estado_do_pin: { Args: Record<PropertyKey, never>; Returns: Json }
      tv_hora_local: { Args: { p_quando: string }; Returns: string }
      tv_limpar_pedidos: { Args: Record<PropertyKey, never>; Returns: Json }
      tv_listar_dispositivos: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tv_painel_maquinas: { Args: Record<PropertyKey, never>; Returns: Json }
      tv_retirar_pareamento: {
        Args: {
          p_pareamento_id: string
          p_retirada_hash: string
          p_token_hash: string
        }
        Returns: Json
      }
      tv_revogar_dispositivo: { Args: { p_id: string }; Returns: Json }
      upsert_filamento_3d: {
        Args: {
          p_cor?: string
          p_custo_por_kg?: number
          p_densidade?: number
          p_diametro?: number
          p_fator_aproveitamento?: number
          p_marca?: string
          p_material_id: string
          p_nome: string
          p_peso_kg?: number
          p_tipo: string
        }
        Returns: string
      }
      upsert_impressora_3d: {
        Args: {
          p_custo_aquisicao?: number
          p_fabricante?: string
          p_manutencao_por_hora?: number
          p_maquina_id: string
          p_modelo?: string
          p_nome: string
          p_potencia_aquecimento_w?: number
          p_potencia_media_w?: number
          p_potencia_standby_w?: number
          p_tecnologia?: string
          p_valor_residual?: number
          p_vida_util_horas?: number
        }
        Returns: string
      }
      url_publica_do_sistema: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      uso_dos_assistentes: {
        Args: { p_dias?: number }
        Returns: {
          abandonadas: number
          aberturas: number
          concluidas: number
          mediana_segundos: number
          passo_mais_abandonado: number
          tela: string
        }[]
      }
      usuario_desativado: { Args: { _user_id: string }; Returns: boolean }
      validar_atendimento: {
        Args: { p_designer_id?: string; p_motivo?: string; p_os_id: string }
        Returns: Json
      }
      vencimentos_por_janela: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      veredito_qualidade_os: { Args: { p_os_id: string }; Returns: string }
      vincular_cliente_do_contato: {
        Args: { p_orcamento_id: string }
        Returns: string
      }
      vincular_usuario_ao_portal: {
        Args: { p_cliente_id: string; p_usuario_id: string }
        Returns: Json
      }
      whatsapp_aprender_lid: {
        Args: { p_chat_lid: string; p_conversa_id: string }
        Returns: boolean
      }
      whatsapp_assumir: {
        Args: { p_conversa_id: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_cobranca_equipe: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          nome: string
          papeis: string[]
          telefone: string
        }[]
      }
      whatsapp_cobranca_pendencias: {
        Args: { p_desde: string }
        Returns: {
          aberto_em: string
          atendimento_id: string
          cliente_nome: string
          cobrancas: Json
          conversa_id: string
          conversa_status: string
          dispensado_em: string
          envios_na_conversa: string[]
          fechado_em: string
          fila: string
          lead_status: string
          numero: string
          orcamentos: Json
          pediu_por_marca_em: string
          pediu_por_palavra_em: string
          resp_atendimento_id: string
          resp_conversa_id: string
        }[]
      }
      whatsapp_cobranca_registrar: {
        Args: {
          p_agrupada: boolean
          p_itens: Json
          p_mencionar: string[]
          p_modo: string
          p_texto: string
        }
        Returns: Json
      }
      whatsapp_cobranca_rodada_gravar: {
        Args: { p_erro: string; p_ok: boolean; p_parada: string }
        Returns: undefined
      }
      whatsapp_cobranca_salvar: {
        Args: { p_config: Json; p_usuario: string }
        Returns: Json
      }
      whatsapp_configurar_instancia: {
        Args: {
          p_nome: string
          p_numero: string
          p_trocar_segredo?: boolean
          p_webhook_secret_hash: string
          p_zapi_instance_id: string
        }
        Returns: string
      }
      whatsapp_contagem_por_fila: {
        Args: Record<PropertyKey, never>
        Returns: {
          abertas: number
          aguardando: number
          fila: Database["public"]["Enums"]["whatsapp_fila"]
        }[]
      }
      whatsapp_conversa_do_cliente: {
        Args: { p_cliente_id: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_conversa_do_lid: {
        Args: { p_chat_lid: string; p_instancia_id: string }
        Returns: {
          conversa_id: string
          telefone: string
        }[]
      }
      whatsapp_conversa_do_numero: {
        Args: { p_nome: string; p_telefone: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_conversa_do_telefone: {
        Args: { p_instancia_id: string; p_telefone: string }
        Returns: {
          conversa_id: string
          foto_atualizada_em: string
          foto_chave: string
          foto_path: string
          telefone: string
        }[]
      }
      whatsapp_definir_filas_usuario: {
        Args: { p_admin: string; p_filas: string[]; p_usuario_alvo: string }
        Returns: Json
      }
      whatsapp_definir_tipo_do_contato: {
        Args: { p_conversa_id: string; p_tipo: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_dentro_do_horario: {
        Args: { p_momento?: string }
        Returns: boolean
      }
      whatsapp_despachante_token_situacao: {
        Args: { p_token?: string }
        Returns: string
      }
      whatsapp_devolver_ia: {
        Args: { p_conversa_id: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_equipe: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          filas: Database["public"]["Enums"]["whatsapp_fila"][]
          id: string
          nome: string
          papeis: string[]
        }[]
      }
      whatsapp_feriado_salvar: {
        Args: {
          p_abre?: string
          p_data: string
          p_fecha?: string
          p_fechado?: boolean
          p_nome: string
          p_remover?: boolean
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_fotos_pendentes: {
        Args: { p_limite?: number }
        Returns: {
          conversa_id: string
          instancia_id: string
          telefone: string
          ultima_foto: string
        }[]
      }
      whatsapp_horario_em_texto: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      whatsapp_horario_salvar: {
        Args: {
          p_abre: string
          p_ativo: boolean
          p_dia: number
          p_fecha: string
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_ia_classificar: {
        Args: { p_conversa_id: string; p_fila: string; p_intencao: string }
        Returns: Json
      }
      whatsapp_ia_enviar: {
        Args: { p_conversa_id: string; p_payload: Json; p_texto: string }
        Returns: Json
      }
      whatsapp_ia_transferir: {
        Args: { p_conversa_id: string; p_motivo: string }
        Returns: Json
      }
      whatsapp_marcar_lida: {
        Args: { p_conversa_id: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_medidas_de_entrada: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      whatsapp_minhas_filas: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["whatsapp_fila"][]
      }
      whatsapp_mudar_status: {
        Args: { p_conversa_id: string; p_status: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_nao_lidas: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversa_id: string
          fila: Database["public"]["Enums"]["whatsapp_fila"]
          nao_lidas: number
        }[]
      }
      whatsapp_nota: {
        Args: { p_conversa_id: string; p_texto: string; p_usuario: string }
        Returns: Json
      }
      whatsapp_proximo_numero_atendimento: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      whatsapp_registrar_mensagem: {
        Args: {
          p_direcao: Database["public"]["Enums"]["whatsapp_mensagem_direcao"]
          p_instancia_id: string
          p_legenda?: string
          p_media_url?: string
          p_momento?: string
          p_nome_contato?: string
          p_origem?: string
          p_payload?: Json
          p_telefone: string
          p_texto?: string
          p_tipo: Database["public"]["Enums"]["whatsapp_mensagem_tipo"]
          p_zapi_message_id: string
        }
        Returns: Json
      }
      whatsapp_registrar_status: {
        Args: {
          p_ids: string[]
          p_instancia_id: string
          p_momento?: string
          p_status: Database["public"]["Enums"]["whatsapp_mensagem_status"]
        }
        Returns: Json
      }
      whatsapp_reprocessar_sistema: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      whatsapp_resolver: {
        Args: {
          p_conversa_id: string
          p_motivo: string
          p_nota?: string
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_responder: {
        Args: { p_conversa_id: string; p_texto: string }
        Returns: Json
      }
      whatsapp_responder_arquivo: {
        Args: {
          p_conversa_id: string
          p_legenda?: string
          p_nome_arquivo: string
          p_storage_path: string
          p_tipo: string
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_salvar_configuracoes: {
        Args: { p_config: Json; p_usuario: string }
        Returns: Json
      }
      whatsapp_transferir: {
        Args: {
          p_aviso?: string
          p_conversa_id: string
          p_para: string
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_transferir_fila: {
        Args: {
          p_aviso?: string
          p_conversa_id: string
          p_fila: string
          p_motivo: string
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_vincular_cliente: {
        Args: { p_cliente_id: string; p_conversa_id: string }
        Returns: Json
      }
      whatsapp_vincular_orcamento: {
        Args: {
          p_conversa_id: string
          p_orcamento_id: string
          p_usuario: string
        }
        Returns: Json
      }
      whatsapp_vincular_os: {
        Args: { p_conversa_id: string; p_os_id: string; p_usuario: string }
        Returns: Json
      }
    }
    Enums: {
      agente_resposta_status: "rascunho" | "aprovada" | "arquivada"
      app_role:
        | "admin"
        | "gestor"
        | "financeiro"
        | "vendedor"
        | "designer"
        | "operador"
        | "estoque"
        | "instalador"
        | "cliente"
        | "parceiro"
      automacao_acao: "whatsapp"
      automacao_execucao_status:
        | "pendente"
        | "processando"
        | "sucesso"
        | "erro"
        | "ignorado"
      automacao_gatilho:
        | "status_os_alterado"
        | "pagamento_atrasado"
        | "estoque_minimo"
        | "margem_abaixo_minimo"
        | "os_atrasada"
        | "os_concluida"
        | "orcamento_aprovado_sem_os"
        | "lembrete_financeiro"
        | "lembrete_operacao"
      canal_aprovacao:
        | "sistema"
        | "whatsapp"
        | "email"
        | "presencial"
        | "telefone"
      categoria_produto:
        | "impressao_grande_formato"
        | "adesivos"
        | "comunicacao_visual"
        | "brindes"
        | "acabamento"
        | "instalacao"
        | "servico"
        | "outros"
      motivo_perda:
        | "refile"
        | "erro_arte"
        | "falha_impressao"
        | "teste_cor"
        | "material_defeituoso"
        | "outro"
      status_arquivo:
        | "ativo"
        | "substituido"
        | "inativo"
        | "aprovado"
        | "rejeitado"
      status_conta_pagar: "aberta" | "paga" | "atrasada" | "cancelada"
      status_orcamento:
        | "rascunho"
        | "enviado"
        | "aprovado"
        | "rejeitado"
        | "expirado"
        | "convertido"
      status_os:
        | "entrada"
        | "aguardando_briefing"
        | "briefing_ok"
        | "design"
        | "aguardando_aprovacao_arte"
        | "arte_aprovada"
        | "arte_rejeitada"
        | "aguardando_producao"
        | "producao"
        | "em_producao"
        | "em_impressao"
        | "em_corte"
        | "em_acabamento"
        | "em_uv"
        | "em_laser_cnc"
        | "em_3d"
        | "controle_qualidade"
        | "aguardando_retirada"
        | "aguardando_entrega"
        | "em_entrega"
        | "em_instalacao"
        | "concluido"
        | "faturado"
        | "cancelado"
        | "retrabalho"
        | "pausado"
      status_pagamento:
        | "pendente"
        | "parcial"
        | "pago"
        | "atrasado"
        | "cancelado"
      tipo_aprovacao: "arte" | "orcamento" | "margem_baixa" | "desconto_alto"
      tipo_arquivo:
        | "arte"
        | "briefing"
        | "referencia"
        | "producao"
        | "orcamento"
        | "comprovante"
        | "outro"
      tipo_cliente: "pf" | "pj"
      tipo_item: "produto" | "servico"
      tipo_tarefa:
        | "tarefa"
        | "checklist"
        | "comentario"
        | "visita"
        | "reuniao"
        | "whatsapp"
        | "ligacao"
      triagem_casamento: "igual" | "comeca" | "contem"
      triagem_estado: "desligada" | "ensaio" | "teste" | "parcial" | "ligada"
      triagem_evento_tipo:
        | "entrada"
        | "interpretada"
        | "envio_enfileirado"
        | "envio_ensaio"
        | "pulou"
        | "pausa"
        | "texto_barrado"
        | "erro"
        | "gate"
        | "aviso_grupo"
        | "nome_nao_gravado"
        | "expirou"
        | "freio"
      triagem_intencao:
        | "sim"
        | "nao"
        | "mudar"
        | "primeira_vez"
        | "ja_cliente"
        | "pular"
        | "recusar"
        | "parar"
        | "falar_com_equipe"
        | "parceiro"
        | "pergunta_preco"
        | "saudacao"
        | "agradecimento"
        | "automatica"
        | "reclamacao"
        | "nao_sei"
      triagem_ramo: "cliente" | "parceiro"
      triagem_status:
        | "ativa"
        | "concluida"
        | "expirada"
        | "pausada_humano"
        | "pausada_desligada"
        | "parada_pelo_contato"
        | "entregue_equipe"
        | "pulada"
        | "ensaio"
      whatsapp_automacao_gatilho:
        | "mensagem_recebida"
        | "palavra_chave"
        | "fora_horario"
        | "primeiro_contato"
        | "status_conexao"
      whatsapp_conversa_status:
        | "aberta"
        | "pendente"
        | "resolvida"
        | "arquivada"
      whatsapp_fila: "comercial" | "producao" | "financeiro" | "administrativo"
      whatsapp_instancia_status:
        | "desconectada"
        | "conectando"
        | "conectada"
        | "erro"
      whatsapp_log_tipo:
        | "envio_texto"
        | "envio_imagem"
        | "envio_documento"
        | "webhook_mensagem"
        | "webhook_status"
        | "webhook_conexao"
        | "erro"
      whatsapp_mensagem_direcao: "entrada" | "saida"
      whatsapp_mensagem_status:
        | "recebida"
        | "pendente"
        | "enviada"
        | "entregue"
        | "lida"
        | "falha"
      whatsapp_mensagem_tipo:
        | "texto"
        | "imagem"
        | "documento"
        | "audio"
        | "video"
        | "sticker"
        | "localizacao"
        | "contato"
        | "sistema"
      whatsapp_modo: "auto" | "humano"
      whatsapp_motivo_resolucao:
        | "atendido"
        | "sem_resposta_necessaria"
        | "spam"
        | "duplicado"
        | "outro"
      whatsapp_origem_abertura: "mensagem_recebida" | "manual" | "reaberto"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      agente_resposta_status: ["rascunho", "aprovada", "arquivada"],
      app_role: [
        "admin",
        "gestor",
        "financeiro",
        "vendedor",
        "designer",
        "operador",
        "estoque",
        "instalador",
        "cliente",
        "parceiro",
      ],
      automacao_acao: ["whatsapp"],
      automacao_execucao_status: [
        "pendente",
        "processando",
        "sucesso",
        "erro",
        "ignorado",
      ],
      automacao_gatilho: [
        "status_os_alterado",
        "pagamento_atrasado",
        "estoque_minimo",
        "margem_abaixo_minimo",
        "os_atrasada",
        "os_concluida",
        "orcamento_aprovado_sem_os",
        "lembrete_financeiro",
        "lembrete_operacao",
      ],
      canal_aprovacao: [
        "sistema",
        "whatsapp",
        "email",
        "presencial",
        "telefone",
      ],
      categoria_produto: [
        "impressao_grande_formato",
        "adesivos",
        "comunicacao_visual",
        "brindes",
        "acabamento",
        "instalacao",
        "servico",
        "outros",
      ],
      motivo_perda: [
        "refile",
        "erro_arte",
        "falha_impressao",
        "teste_cor",
        "material_defeituoso",
        "outro",
      ],
      status_arquivo: [
        "ativo",
        "substituido",
        "inativo",
        "aprovado",
        "rejeitado",
      ],
      status_conta_pagar: ["aberta", "paga", "atrasada", "cancelada"],
      status_orcamento: [
        "rascunho",
        "enviado",
        "aprovado",
        "rejeitado",
        "expirado",
        "convertido",
      ],
      status_os: [
        "entrada",
        "aguardando_briefing",
        "briefing_ok",
        "design",
        "aguardando_aprovacao_arte",
        "arte_aprovada",
        "arte_rejeitada",
        "aguardando_producao",
        "producao",
        "em_producao",
        "em_impressao",
        "em_corte",
        "em_acabamento",
        "em_uv",
        "em_laser_cnc",
        "em_3d",
        "controle_qualidade",
        "aguardando_retirada",
        "aguardando_entrega",
        "em_entrega",
        "em_instalacao",
        "concluido",
        "faturado",
        "cancelado",
        "retrabalho",
        "pausado",
      ],
      status_pagamento: [
        "pendente",
        "parcial",
        "pago",
        "atrasado",
        "cancelado",
      ],
      tipo_aprovacao: ["arte", "orcamento", "margem_baixa", "desconto_alto"],
      tipo_arquivo: [
        "arte",
        "briefing",
        "referencia",
        "producao",
        "orcamento",
        "comprovante",
        "outro",
      ],
      tipo_cliente: ["pf", "pj"],
      tipo_item: ["produto", "servico"],
      tipo_tarefa: [
        "tarefa",
        "checklist",
        "comentario",
        "visita",
        "reuniao",
        "whatsapp",
        "ligacao",
      ],
      triagem_casamento: ["igual", "comeca", "contem"],
      triagem_estado: ["desligada", "ensaio", "teste", "parcial", "ligada"],
      triagem_evento_tipo: [
        "entrada",
        "interpretada",
        "envio_enfileirado",
        "envio_ensaio",
        "pulou",
        "pausa",
        "texto_barrado",
        "erro",
        "gate",
        "aviso_grupo",
        "nome_nao_gravado",
        "expirou",
        "freio",
      ],
      triagem_intencao: [
        "sim",
        "nao",
        "mudar",
        "primeira_vez",
        "ja_cliente",
        "pular",
        "recusar",
        "parar",
        "falar_com_equipe",
        "parceiro",
        "pergunta_preco",
        "saudacao",
        "agradecimento",
        "automatica",
        "reclamacao",
        "nao_sei",
      ],
      triagem_ramo: ["cliente", "parceiro"],
      triagem_status: [
        "ativa",
        "concluida",
        "expirada",
        "pausada_humano",
        "pausada_desligada",
        "parada_pelo_contato",
        "entregue_equipe",
        "pulada",
        "ensaio",
      ],
      whatsapp_automacao_gatilho: [
        "mensagem_recebida",
        "palavra_chave",
        "fora_horario",
        "primeiro_contato",
        "status_conexao",
      ],
      whatsapp_conversa_status: [
        "aberta",
        "pendente",
        "resolvida",
        "arquivada",
      ],
      whatsapp_fila: ["comercial", "producao", "financeiro", "administrativo"],
      whatsapp_instancia_status: [
        "desconectada",
        "conectando",
        "conectada",
        "erro",
      ],
      whatsapp_log_tipo: [
        "envio_texto",
        "envio_imagem",
        "envio_documento",
        "webhook_mensagem",
        "webhook_status",
        "webhook_conexao",
        "erro",
      ],
      whatsapp_mensagem_direcao: ["entrada", "saida"],
      whatsapp_mensagem_status: [
        "recebida",
        "pendente",
        "enviada",
        "entregue",
        "lida",
        "falha",
      ],
      whatsapp_mensagem_tipo: [
        "texto",
        "imagem",
        "documento",
        "audio",
        "video",
        "sticker",
        "localizacao",
        "contato",
        "sistema",
      ],
      whatsapp_modo: ["auto", "humano"],
      whatsapp_motivo_resolucao: [
        "atendido",
        "sem_resposta_necessaria",
        "spam",
        "duplicado",
        "outro",
      ],
      whatsapp_origem_abertura: ["mensagem_recebida", "manual", "reaberto"],
    },
  },
} as const

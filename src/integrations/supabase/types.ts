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
      auditoria_acessos: {
        Row: {
          acao: string
          alvo: string | null
          ator: string | null
          created_at: string
          id: number
        }
        Insert: {
          acao: string
          alvo?: string | null
          ator?: string | null
          created_at?: string
          id?: number
        }
        Update: {
          acao?: string
          alvo?: string | null
          ator?: string | null
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      consentimentos: {
        Row: {
          aceito_em: string
          documento: string
          id: string
          origem: string | null
          user_id: string
          versao: string
        }
        Insert: {
          aceito_em?: string
          documento: string
          id?: string
          origem?: string | null
          user_id: string
          versao: string
        }
        Update: {
          aceito_em?: string
          documento?: string
          id?: string
          origem?: string | null
          user_id?: string
          versao?: string
        }
        Relationships: []
      }
      solicitacoes_assinatura: {
        Row: {
          contratado_em: string | null
          created_at: string
          id: string
          observacao_admin: string | null
          plano: string
          reembolso_devido: boolean
          status: string
          tipo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          contratado_em?: string | null
          created_at?: string
          id?: string
          observacao_admin?: string | null
          plano: string
          reembolso_devido?: boolean
          status?: string
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          contratado_em?: string | null
          created_at?: string
          id?: string
          observacao_admin?: string | null
          plano?: string
          reembolso_devido?: boolean
          status?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      solicitacoes_lgpd: {
        Row: {
          created_at: string
          id: string
          mensagem: string | null
          prazo_resposta: string
          respondida_em: string | null
          resposta: string | null
          status: string
          tipo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          mensagem?: string | null
          prazo_resposta?: string
          respondida_em?: string | null
          resposta?: string | null
          status?: string
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mensagem?: string | null
          prazo_resposta?: string
          respondida_em?: string | null
          resposta?: string | null
          status?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          bairro: string | null
          cep: string | null
          cidade: string | null
          complemento: string | null
          cpf_cnpj: string
          created_at: string
          email: string | null
          estado: string | null
          id: string
          inscricao_estadual: string | null
          logradouro: string | null
          nome: string
          nome_fantasia: string | null
          numero: string | null
          observacoes: string | null
          responsavel: string | null
          telefone: string | null
          tipo_pessoa: string
          updated_at: string
          user_id: string
        }
        Insert: {
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          cpf_cnpj: string
          created_at?: string
          email?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          nome: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          responsavel?: string | null
          telefone?: string | null
          tipo_pessoa: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bairro?: string | null
          cep?: string | null
          cidade?: string | null
          complemento?: string | null
          cpf_cnpj?: string
          created_at?: string
          email?: string | null
          estado?: string | null
          id?: string
          inscricao_estadual?: string | null
          logradouro?: string | null
          nome?: string
          nome_fantasia?: string | null
          numero?: string | null
          observacoes?: string | null
          responsavel?: string | null
          telefone?: string | null
          tipo_pessoa?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      despesas: {
        Row: {
          categoria: string
          created_at: string
          data: string
          descricao: string
          forma_pagamento: string | null
          fornecedor: string | null
          id: string
          observacoes: string | null
          updated_at: string
          user_id: string
          valor: number
        }
        Insert: {
          categoria: string
          created_at?: string
          data: string
          descricao: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          observacoes?: string | null
          updated_at?: string
          user_id: string
          valor: number
        }
        Update: {
          categoria?: string
          created_at?: string
          data?: string
          descricao?: string
          forma_pagamento?: string | null
          fornecedor?: string | null
          id?: string
          observacoes?: string | null
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      guias_das: {
        Row: {
          competencia: string
          composicao: Json | null
          created_at: string
          data_limite_acolhimento: string | null
          data_pagamento: string | null
          data_vencimento: string
          gerada_em: string | null
          id: string
          numero_documento: string | null
          observacao: string | null
          origem: string
          pdf_base64: string | null
          status: string
          updated_at: string
          user_id: string
          valor: number
          valor_juros: number | null
          valor_multa: number | null
          valor_principal: number | null
        }
        Insert: {
          competencia: string
          composicao?: Json | null
          created_at?: string
          data_limite_acolhimento?: string | null
          data_pagamento?: string | null
          data_vencimento: string
          gerada_em?: string | null
          id?: string
          numero_documento?: string | null
          observacao?: string | null
          origem?: string
          pdf_base64?: string | null
          status?: string
          updated_at?: string
          user_id: string
          valor: number
          valor_juros?: number | null
          valor_multa?: number | null
          valor_principal?: number | null
        }
        Update: {
          competencia?: string
          composicao?: Json | null
          created_at?: string
          data_limite_acolhimento?: string | null
          data_pagamento?: string | null
          data_vencimento?: string
          gerada_em?: string | null
          id?: string
          numero_documento?: string | null
          observacao?: string | null
          origem?: string
          pdf_base64?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          valor?: number
          valor_juros?: number | null
          valor_multa?: number | null
          valor_principal?: number | null
        }
        Relationships: []
      }
      lembretes: {
        Row: {
          cor: string | null
          created_at: string
          data: string
          descricao: string | null
          hora: string | null
          id: string
          recorrencia: string | null
          tipo: string
          titulo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cor?: string | null
          created_at?: string
          data: string
          descricao?: string | null
          hora?: string | null
          id?: string
          recorrencia?: string | null
          tipo?: string
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cor?: string | null
          created_at?: string
          data?: string
          descricao?: string | null
          hora?: string | null
          id?: string
          recorrencia?: string | null
          tipo?: string
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      nfse_certificados: {
        Row: {
          cnpj: string
          conteudo_cifrado: string
          created_at: string
          nfe_serie: number
          nfe_ultimo_numero: number
          serie_dps: string
          titular: string | null
          ultimo_numero_dps: number
          updated_at: string
          user_id: string
          valido_ate: string
        }
        Insert: {
          cnpj: string
          conteudo_cifrado: string
          created_at?: string
          nfe_serie?: number
          nfe_ultimo_numero?: number
          serie_dps?: string
          titular?: string | null
          ultimo_numero_dps?: number
          updated_at?: string
          user_id: string
          valido_ate: string
        }
        Update: {
          cnpj?: string
          conteudo_cifrado?: string
          created_at?: string
          nfe_serie?: number
          nfe_ultimo_numero?: number
          serie_dps?: string
          titular?: string | null
          ultimo_numero_dps?: number
          updated_at?: string
          user_id?: string
          valido_ate?: string
        }
        Relationships: []
      }
      notas_fiscais: {
        Row: {
          ambiente: string | null
          chave_acesso: string | null
          cnpj_cpf_tomador: string | null
          codigo_servico: string | null
          created_at: string
          data_emissao: string
          descricao_servico: string
          destinatario: Json | null
          id: string
          id_dps: string | null
          itens: Json | null
          mensagem_erro: string | null
          numero_nf: string
          protocolo: string | null
          referencia_externa: string | null
          serie: string | null
          status: string
          tipo_nf: string
          tomador: string
          updated_at: string
          url_pdf: string | null
          url_xml: string | null
          user_id: string
          valor: number
          xml_nfse: string | null
        }
        Insert: {
          ambiente?: string | null
          chave_acesso?: string | null
          cnpj_cpf_tomador?: string | null
          codigo_servico?: string | null
          created_at?: string
          data_emissao: string
          descricao_servico: string
          destinatario?: Json | null
          id?: string
          id_dps?: string | null
          itens?: Json | null
          mensagem_erro?: string | null
          numero_nf: string
          protocolo?: string | null
          referencia_externa?: string | null
          serie?: string | null
          status?: string
          tipo_nf?: string
          tomador: string
          updated_at?: string
          url_pdf?: string | null
          url_xml?: string | null
          user_id: string
          valor: number
          xml_nfse?: string | null
        }
        Update: {
          ambiente?: string | null
          chave_acesso?: string | null
          cnpj_cpf_tomador?: string | null
          codigo_servico?: string | null
          created_at?: string
          data_emissao?: string
          descricao_servico?: string
          destinatario?: Json | null
          id?: string
          id_dps?: string | null
          itens?: Json | null
          mensagem_erro?: string | null
          numero_nf?: string
          protocolo?: string | null
          referencia_externa?: string | null
          serie?: string | null
          status?: string
          tipo_nf?: string
          tomador?: string
          updated_at?: string
          url_pdf?: string | null
          url_xml?: string | null
          user_id?: string
          valor?: number
          xml_nfse?: string | null
        }
        Relationships: []
      }
      produtos: {
        Row: {
          cfop: string | null
          codigo: string | null
          created_at: string
          descricao: string | null
          gtin: string | null
          id: string
          ncm: string | null
          nome: string
          unidade: string | null
          updated_at: string
          user_id: string
          valor: number | null
        }
        Insert: {
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          descricao?: string | null
          gtin?: string | null
          id?: string
          ncm?: string | null
          nome: string
          unidade?: string | null
          updated_at?: string
          user_id: string
          valor?: number | null
        }
        Update: {
          cfop?: string | null
          codigo?: string | null
          created_at?: string
          descricao?: string | null
          gtin?: string | null
          id?: string
          ncm?: string | null
          nome?: string
          unidade?: string | null
          updated_at?: string
          user_id?: string
          valor?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          atividade_principal: string | null
          cnpj: string | null
          codigo_municipio_ibge: string | null
          codigo_servico_padrao: string | null
          cpf: string | null
          created_at: string
          dados_cnpj: Json | null
          dados_cnpj_atualizado_em: string | null
          data_abertura: string | null
          email: string | null
          id: string
          inscricao_estadual: string | null
          inscricao_municipal: string | null
          logo_url: string | null
          nfse_certificado_valido_ate: string | null
          nfse_habilitada: boolean
          nome_completo: string | null
          nome_empresarial: string | null
          nome_fantasia: string | null
          telefone: string | null
          updated_at: string
        }
        Insert: {
          atividade_principal?: string | null
          cnpj?: string | null
          codigo_municipio_ibge?: string | null
          codigo_servico_padrao?: string | null
          cpf?: string | null
          created_at?: string
          dados_cnpj?: Json | null
          dados_cnpj_atualizado_em?: string | null
          data_abertura?: string | null
          email?: string | null
          id: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logo_url?: string | null
          nfse_certificado_valido_ate?: string | null
          nfse_habilitada?: boolean
          nome_completo?: string | null
          nome_empresarial?: string | null
          nome_fantasia?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          atividade_principal?: string | null
          cnpj?: string | null
          codigo_municipio_ibge?: string | null
          codigo_servico_padrao?: string | null
          cpf?: string | null
          created_at?: string
          dados_cnpj?: Json | null
          dados_cnpj_atualizado_em?: string | null
          data_abertura?: string | null
          email?: string | null
          id?: string
          inscricao_estadual?: string | null
          inscricao_municipal?: string | null
          logo_url?: string | null
          nfse_certificado_valido_ate?: string | null
          nfse_habilitada?: boolean
          nome_completo?: string | null
          nome_empresarial?: string | null
          nome_fantasia?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      receitas: {
        Row: {
          categoria: string
          cliente_id: string | null
          cliente_nome: string | null
          com_nota_fiscal: boolean
          created_at: string
          data: string
          descricao: string
          forma_pagamento: string | null
          id: string
          nota_fiscal_id: string | null
          observacoes: string | null
          updated_at: string
          user_id: string
          valor: number
        }
        Insert: {
          categoria: string
          cliente_id?: string | null
          cliente_nome?: string | null
          com_nota_fiscal?: boolean
          created_at?: string
          data: string
          descricao: string
          forma_pagamento?: string | null
          id?: string
          nota_fiscal_id?: string | null
          observacoes?: string | null
          updated_at?: string
          user_id: string
          valor: number
        }
        Update: {
          categoria?: string
          cliente_id?: string | null
          cliente_nome?: string | null
          com_nota_fiscal?: boolean
          created_at?: string
          data?: string
          descricao?: string
          forma_pagamento?: string | null
          id?: string
          nota_fiscal_id?: string | null
          observacoes?: string | null
          updated_at?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "receitas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receitas_nota_fiscal_id_fkey"
            columns: ["nota_fiscal_id"]
            isOneToOne: false
            referencedRelation: "notas_fiscais"
            referencedColumns: ["id"]
          },
        ]
      }
      servicos_cadastrados: {
        Row: {
          codigo_tributacao_nacional: string | null
          created_at: string
          descricao: string | null
          id: string
          nome: string
          updated_at: string
          user_id: string
          valor: number | null
        }
        Insert: {
          codigo_tributacao_nacional?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          updated_at?: string
          user_id: string
          valor?: number | null
        }
        Update: {
          codigo_tributacao_nacional?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          updated_at?: string
          user_id?: string
          valor?: number | null
        }
        Relationships: []
      }
      solicitacoes_servicos: {
        Row: {
          cnpj: string | null
          concluido_em: string | null
          created_at: string
          credenciais_govbr: string | null
          dados_extras: Json | null
          email: string
          id: string
          mensagem: string | null
          mensagem_cliente: string | null
          nome: string
          observacoes_admin: string | null
          servico_id: string
          servico_nome: string
          status: string
          telefone: string
          user_id: string
          valor: number | null
        }
        Insert: {
          cnpj?: string | null
          concluido_em?: string | null
          created_at?: string
          credenciais_govbr?: string | null
          dados_extras?: Json | null
          email: string
          id?: string
          mensagem?: string | null
          mensagem_cliente?: string | null
          nome: string
          observacoes_admin?: string | null
          servico_id: string
          servico_nome: string
          status?: string
          telefone: string
          user_id: string
          valor?: number | null
        }
        Update: {
          cnpj?: string | null
          concluido_em?: string | null
          created_at?: string
          credenciais_govbr?: string | null
          dados_extras?: Json | null
          email?: string
          id?: string
          mensagem?: string | null
          mensagem_cliente?: string | null
          nome?: string
          observacoes_admin?: string | null
          servico_id?: string
          servico_nome?: string
          status?: string
          telefone?: string
          user_id?: string
          valor?: number | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          id: string
          plano: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
          cancelado_em: string | null
          iniciado_em: string | null
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          plano?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
          cancelado_em?: string | null
          iniciado_em?: string | null
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          plano?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
          cancelado_em?: string | null
          iniciado_em?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      nfe_reservar_numero: {
        Args: { _user_id: string }
        Returns: {
          numero: number
          serie: number
        }[]
      }
      nfse_reservar_numero_dps: {
        Args: { _user_id: string }
        Returns: {
          numero: number
          serie: string
        }[]
      }
      obter_credenciais_govbr: {
        Args: { _solicitacao_id: string }
        Returns: Json
      }
      salvar_credenciais_govbr: {
        Args: { _payload: Json; _solicitacao_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const

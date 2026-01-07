// AVOID UPDATING THIS FILE DIRECTLY. It is automatically generated.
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
    PostgrestVersion: '14.1'
  }
  public: {
    Tables: {
      clients: {
        Row: {
          access_doc_link: string | null
          asaas_customer_id: string | null
          billing_cpf_cnpj: string | null
          billing_email: string | null
          billing_mobile_phone: string | null
          created_at: string
          general_drive_link: string | null
          id: string
          instagram: string | null
          name: string
          status: string
          type: string
          user_id: string | null
          visual_id_link: string | null
          website: string | null
        }
        Insert: {
          access_doc_link?: string | null
          asaas_customer_id?: string | null
          billing_cpf_cnpj?: string | null
          billing_email?: string | null
          billing_mobile_phone?: string | null
          created_at?: string
          general_drive_link?: string | null
          id?: string
          instagram?: string | null
          name: string
          status: string
          type: string
          user_id?: string | null
          visual_id_link?: string | null
          website?: string | null
        }
        Update: {
          access_doc_link?: string | null
          asaas_customer_id?: string | null
          billing_cpf_cnpj?: string | null
          billing_email?: string | null
          billing_mobile_phone?: string | null
          created_at?: string
          general_drive_link?: string | null
          id?: string
          instagram?: string | null
          name?: string
          status?: string
          type?: string
          user_id?: string | null
          visual_id_link?: string | null
          website?: string | null
        }
        Relationships: []
      }
      jobs: {
        Row: {
          client_id: string
          contract_link: string | null
          created_at: string
          delivery_date: string | null
          discount_percent: number | null
          has_discount: boolean | null
          id: string
          payment_type: string | null
          start_date: string
          status: string
          title: string
          type: string
          user_id: string | null
          value: number
        }
        Insert: {
          client_id: string
          contract_link?: string | null
          created_at?: string
          delivery_date?: string | null
          discount_percent?: number | null
          has_discount?: boolean | null
          id?: string
          payment_type?: string | null
          start_date: string
          status: string
          title: string
          type: string
          user_id?: string | null
          value?: number
        }
        Update: {
          client_id?: string
          contract_link?: string | null
          created_at?: string
          delivery_date?: string | null
          discount_percent?: number | null
          has_discount?: boolean | null
          id?: string
          payment_type?: string | null
          start_date?: string
          status?: string
          title?: string
          type?: string
          user_id?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: 'jobs_client_id_fkey'
            columns: ['client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['id']
          },
        ]
      }
      payments: {
        Row: {
          asaas_invoice_url: string | null
          asaas_payment_id: string
          billing_type: string
          client_id: string
          created_at: string | null
          description: string | null
          due_date: string
          id: string
          status: string
          user_id: string | null
          value: number
        }
        Insert: {
          asaas_invoice_url?: string | null
          asaas_payment_id: string
          billing_type: string
          client_id: string
          created_at?: string | null
          description?: string | null
          due_date: string
          id?: string
          status: string
          user_id?: string | null
          value: number
        }
        Update: {
          asaas_invoice_url?: string | null
          asaas_payment_id?: string
          billing_type?: string
          client_id?: string
          created_at?: string | null
          description?: string | null
          due_date?: string
          id?: string
          status?: string
          user_id?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: 'payments_client_id_fkey'
            columns: ['client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          client_id: string
          created_at: string
          description: string | null
          due_date: string
          id: string
          is_recurring: boolean | null
          recurrence_interval: number | null
          recurrence_type: string | null
          status: string
          title: string
          user_id: string | null
        }
        Insert: {
          client_id: string
          created_at?: string
          description?: string | null
          due_date: string
          id?: string
          is_recurring?: boolean | null
          recurrence_interval?: number | null
          recurrence_type?: string | null
          status?: string
          title: string
          user_id?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string
          description?: string | null
          due_date?: string
          id?: string
          is_recurring?: boolean | null
          recurrence_interval?: number | null
          recurrence_type?: string | null
          status?: string
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'tasks_client_id_fkey'
            columns: ['client_id']
            isOneToOne: false
            referencedRelation: 'clients'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

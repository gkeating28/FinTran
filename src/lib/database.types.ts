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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_point_providers: {
        Row: {
          active: boolean
          code: string
          environments: string[]
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          environments: string[]
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          environments?: string[]
          name?: string
        }
        Relationships: []
      }
      access_point_settings: {
        Row: {
          config: Json
          created_at: string
          created_by: string | null
          environment: string
          last_test_at: string | null
          last_test_result: string | null
          organisation_id: string
          participant_registered: boolean
          participant_registered_at: string | null
          provider_code: string
          status: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
          webhook_token: string
        }
        Insert: {
          config?: Json
          created_at?: string
          created_by?: string | null
          environment: string
          last_test_at?: string | null
          last_test_result?: string | null
          organisation_id: string
          participant_registered?: boolean
          participant_registered_at?: string | null
          provider_code: string
          status?: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          webhook_token: string
        }
        Update: {
          config?: Json
          created_at?: string
          created_by?: string | null
          environment?: string
          last_test_at?: string | null
          last_test_result?: string | null
          organisation_id?: string
          participant_registered?: boolean
          participant_registered_at?: string | null
          provider_code?: string
          status?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          webhook_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_point_settings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_point_settings_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: true
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_point_settings_provider_code_fkey"
            columns: ["provider_code"]
            isOneToOne: false
            referencedRelation: "access_point_providers"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "access_point_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_point_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_actions: {
        Row: {
          action: string
          at: string
          decided_at: string | null
          detail: string | null
          expires_at: string | null
          id: string
          organisation_id: string
          proposal: Json | null
          status: string
          summary: string
          target_id: string | null
          target_version: string | null
          tenant_id: string
          token_hash: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          at?: string
          decided_at?: string | null
          detail?: string | null
          expires_at?: string | null
          id?: string
          organisation_id: string
          proposal?: Json | null
          status?: string
          summary: string
          target_id?: string | null
          target_version?: string | null
          tenant_id: string
          token_hash?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          at?: string
          decided_at?: string | null
          detail?: string | null
          expires_at?: string | null
          id?: string
          organisation_id?: string
          proposal?: Json | null
          status?: string
          summary?: string
          target_id?: string | null
          target_version?: string | null
          tenant_id?: string
          token_hash?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_actions_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_actions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_actions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_feedback: {
        Row: {
          answer: string | null
          at: string
          comment: string | null
          id: string
          model: string | null
          organisation_id: string
          provider_code: string | null
          question: string | null
          rating: number
          tenant_id: string
          user_id: string | null
        }
        Insert: {
          answer?: string | null
          at?: string
          comment?: string | null
          id?: string
          model?: string | null
          organisation_id: string
          provider_code?: string | null
          question?: string | null
          rating: number
          tenant_id: string
          user_id?: string | null
        }
        Update: {
          answer?: string | null
          at?: string
          comment?: string | null
          id?: string
          model?: string | null
          organisation_id?: string
          provider_code?: string | null
          question?: string | null
          rating?: number
          tenant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_feedback_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_feedback_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_providers: {
        Row: {
          code: string
          name: string
          needs_base_url: boolean
        }
        Insert: {
          code: string
          name: string
          needs_base_url: boolean
        }
        Update: {
          code?: string
          name?: string
          needs_base_url?: boolean
        }
        Relationships: []
      }
      ai_settings: {
        Row: {
          actions_enabled: boolean
          answer_retention_days: number
          config: Json
          created_at: string
          created_by: string | null
          data_notice_accepted_at: string | null
          data_notice_accepted_by: string | null
          enabled: boolean
          log_answers: boolean
          log_notice_accepted_at: string | null
          log_notice_accepted_by: string | null
          model: string | null
          organisation_id: string
          organisation_monthly_limit: number | null
          provider_code: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
          user_hourly_limit: number
        }
        Insert: {
          actions_enabled?: boolean
          answer_retention_days?: number
          config?: Json
          created_at?: string
          created_by?: string | null
          data_notice_accepted_at?: string | null
          data_notice_accepted_by?: string | null
          enabled?: boolean
          log_answers?: boolean
          log_notice_accepted_at?: string | null
          log_notice_accepted_by?: string | null
          model?: string | null
          organisation_id: string
          organisation_monthly_limit?: number | null
          provider_code?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          user_hourly_limit?: number
        }
        Update: {
          actions_enabled?: boolean
          answer_retention_days?: number
          config?: Json
          created_at?: string
          created_by?: string | null
          data_notice_accepted_at?: string | null
          data_notice_accepted_by?: string | null
          enabled?: boolean
          log_answers?: boolean
          log_notice_accepted_at?: string | null
          log_notice_accepted_by?: string | null
          model?: string | null
          organisation_id?: string
          organisation_monthly_limit?: number | null
          provider_code?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          user_hourly_limit?: number
        }
        Relationships: [
          {
            foreignKeyName: "ai_settings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_settings_data_notice_accepted_by_fkey"
            columns: ["data_notice_accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_settings_log_notice_accepted_by_fkey"
            columns: ["log_notice_accepted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_settings_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: true
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_settings_provider_code_fkey"
            columns: ["provider_code"]
            isOneToOne: false
            referencedRelation: "ai_providers"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "ai_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_usage: {
        Row: {
          at: string
          id: number
          input_tokens: number
          model: string | null
          organisation_id: string
          outcome: string
          output_tokens: number
          provider_code: string | null
          tenant_id: string
          tool_calls: number
          user_id: string | null
        }
        Insert: {
          at?: string
          id?: never
          input_tokens?: number
          model?: string | null
          organisation_id: string
          outcome: string
          output_tokens?: number
          provider_code?: string | null
          tenant_id: string
          tool_calls?: number
          user_id?: string | null
        }
        Update: {
          at?: string
          id?: never
          input_tokens?: number
          model?: string | null
          organisation_id?: string
          outcome?: string
          output_tokens?: number
          provider_code?: string | null
          tenant_id?: string
          tool_calls?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_usage_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ai_usage_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      accounting_settings: {
        Row: {
          created_at: string
          created_by: string | null
          exchange_gl_code_id: string | null
          id: string
          organisation_id: string
          payables_gl_code_id: string | null
          receivables_gl_code_id: string | null
          rounding_gl_code_id: string | null
          start_date: string | null
          suspense_gl_code_id: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vat_purchases_gl_code_id: string | null
          vat_sales_gl_code_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          exchange_gl_code_id?: string | null
          id?: string
          organisation_id: string
          payables_gl_code_id?: string | null
          receivables_gl_code_id?: string | null
          rounding_gl_code_id?: string | null
          start_date?: string | null
          suspense_gl_code_id?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vat_purchases_gl_code_id?: string | null
          vat_sales_gl_code_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          exchange_gl_code_id?: string | null
          id?: string
          organisation_id?: string
          payables_gl_code_id?: string | null
          receivables_gl_code_id?: string | null
          rounding_gl_code_id?: string | null
          start_date?: string | null
          suspense_gl_code_id?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vat_purchases_gl_code_id?: string | null
          vat_sales_gl_code_id?: string | null
        }
        Relationships: []
      }
      allocations: {
        Row: {
          amount: number
          allocation_date: string
          created_at: string
          created_by: string | null
          exchange_difference: number
          home_amount_at_source_rate: number
          home_amount_at_target_rate: number
          id: string
          organisation_id: string
          pending: boolean
          removal_reason: string | null
          removed_at: string | null
          removed_by: string | null
          source_header_id: string | null
          source_payment_id: string | null
          target_header_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          amount: number
          allocation_date: string
          created_at?: string
          created_by?: string | null
          exchange_difference?: number
          home_amount_at_source_rate?: number
          home_amount_at_target_rate?: number
          id?: string
          organisation_id: string
          pending?: boolean
          removal_reason?: string | null
          removed_at?: string | null
          removed_by?: string | null
          source_header_id?: string | null
          source_payment_id?: string | null
          target_header_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          amount?: number
          allocation_date?: string
          created_at?: string
          created_by?: string | null
          exchange_difference?: number
          home_amount_at_source_rate?: number
          home_amount_at_target_rate?: number
          id?: string
          organisation_id?: string
          pending?: boolean
          removal_reason?: string | null
          removed_at?: string | null
          removed_by?: string | null
          source_header_id?: string | null
          source_payment_id?: string | null
          target_header_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "allocations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allocations_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allocations_removed_by_fkey"
            columns: ["removed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allocations_source_header_fkey"
            columns: ["organisation_id", "source_header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "allocations_source_payment_fkey"
            columns: ["organisation_id", "source_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "allocations_target_header_fkey"
            columns: ["organisation_id", "target_header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "allocations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "allocations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_rules: {
        Row: {
          active: boolean
          amount: number
          created_at: string
          created_by: string | null
          id: string
          organisation_id: string
          required_role: string
          tenant_id: string
          transaction_type_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          active?: boolean
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          organisation_id: string
          required_role: string
          tenant_id: string
          transaction_type_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          organisation_id?: string
          required_role?: string
          tenant_id?: string
          transaction_type_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approval_rules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_rules_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_rules_type_fkey"
            columns: ["organisation_id", "transaction_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "approval_rules_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string | null
          id: number
          new_values: Json | null
          old_values: Json | null
          organisation_id: string | null
          row_id: string
          table_name: string
          tenant_id: string
        }
        Insert: {
          action: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_values?: Json | null
          old_values?: Json | null
          organisation_id?: string | null
          row_id: string
          table_name: string
          tenant_id: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string | null
          id?: never
          new_values?: Json | null
          old_values?: Json | null
          organisation_id?: string | null
          row_id?: string
          table_name?: string
          tenant_id?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          active: boolean
          bic: string | null
          code: string
          created_at: string
          created_by: string | null
          currency_id: string
          gl_code_id: string
          iban: string
          id: string
          is_default: boolean
          name: string
          organisation_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          active?: boolean
          bic?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          currency_id: string
          gl_code_id?: string
          iban: string
          id?: string
          is_default?: boolean
          name: string
          organisation_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          bic?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          currency_id?: string
          gl_code_id?: string
          iban?: string
          id?: string
          is_default?: boolean
          name?: string
          organisation_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_accounts_currency_fkey"
            columns: ["organisation_id", "currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "bank_accounts_gl_code_fkey"
            columns: ["organisation_id", "gl_code_id"]
            isOneToOne: false
            referencedRelation: "gl_codes"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "bank_accounts_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_accounts_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cost_centres: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          organisation_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          organisation_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          organisation_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cost_centres_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_centres_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_centres_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cost_centres_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      currencies: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          id: string
          iso_code: string
          name: string
          organisation_id: string
          rate: number
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          iso_code: string
          name: string
          organisation_id: string
          rate: number
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          iso_code?: string
          name?: string
          organisation_id?: string
          rate?: number
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "currencies_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currencies_iso_code_fkey"
            columns: ["iso_code"]
            isOneToOne: false
            referencedRelation: "ref_currencies"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "currencies_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currencies_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currencies_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          address_line3: string | null
          address_needs_review: boolean
          city: string | null
          code: string
          company_number: string | null
          contact_details: string | null
          country_code: string
          county: string | null
          created_at: string
          created_by: string | null
          currency_id: string
          default_buyer_reference: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          organisation_id: string
          payment_terms_days: number | null
          peppol_id: string | null
          peppol_scheme: string | null
          phone: string | null
          post_code: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vat_number: string | null
          website: string | null
        }
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          address_line3?: string | null
          address_needs_review?: boolean
          city?: string | null
          code: string
          company_number?: string | null
          contact_details?: string | null
          country_code?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          currency_id: string
          default_buyer_reference?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          organisation_id: string
          payment_terms_days?: number | null
          peppol_id?: string | null
          peppol_scheme?: string | null
          phone?: string | null
          post_code?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          address_line3?: string | null
          address_needs_review?: boolean
          city?: string | null
          code?: string
          company_number?: string | null
          contact_details?: string | null
          country_code?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          currency_id?: string
          default_buyer_reference?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          organisation_id?: string
          payment_terms_days?: number | null
          peppol_id?: string | null
          peppol_scheme?: string | null
          phone?: string | null
          post_code?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "ref_countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "customers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_currency_id_fkey"
            columns: ["organisation_id", "currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "customers_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_peppol_scheme_fkey"
            columns: ["peppol_scheme"]
            isOneToOne: false
            referencedRelation: "ref_eas"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          organisation_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          organisation_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          organisation_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departments_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      e_document_contents: {
        Row: {
          e_document_id: string
          organisation_id: string
          xml: string
        }
        Insert: {
          e_document_id: string
          organisation_id: string
          xml: string
        }
        Update: {
          e_document_id?: string
          organisation_id?: string
          xml?: string
        }
        Relationships: [
          {
            foreignKeyName: "e_document_contents_e_document_id_fkey"
            columns: ["e_document_id"]
            isOneToOne: true
            referencedRelation: "e_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "e_document_contents_org_fk"
            columns: ["organisation_id", "e_document_id"]
            isOneToOne: false
            referencedRelation: "e_documents"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      e_document_events: {
        Row: {
          actor: string | null
          at: string
          detail: Json | null
          e_document_id: string
          from_status: Database["public"]["Enums"]["e_document_status"] | null
          id: string
          organisation_id: string
          to_status: Database["public"]["Enums"]["e_document_status"]
        }
        Insert: {
          actor?: string | null
          at?: string
          detail?: Json | null
          e_document_id: string
          from_status?: Database["public"]["Enums"]["e_document_status"] | null
          id?: string
          organisation_id: string
          to_status: Database["public"]["Enums"]["e_document_status"]
        }
        Update: {
          actor?: string | null
          at?: string
          detail?: Json | null
          e_document_id?: string
          from_status?: Database["public"]["Enums"]["e_document_status"] | null
          id?: string
          organisation_id?: string
          to_status?: Database["public"]["Enums"]["e_document_status"]
        }
        Relationships: [
          {
            foreignKeyName: "e_document_events_actor_fkey"
            columns: ["actor"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "e_document_events_e_document_id_fkey"
            columns: ["e_document_id"]
            isOneToOne: false
            referencedRelation: "e_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "e_document_events_org_fk"
            columns: ["organisation_id", "e_document_id"]
            isOneToOne: false
            referencedRelation: "e_documents"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      e_document_validation_results: {
        Row: {
          e_document_id: string
          id: string
          layer: string
          location: string | null
          message: string
          organisation_id: string
          rule_id: string
          severity: string
        }
        Insert: {
          e_document_id: string
          id?: string
          layer: string
          location?: string | null
          message: string
          organisation_id: string
          rule_id: string
          severity: string
        }
        Update: {
          e_document_id?: string
          id?: string
          layer?: string
          location?: string | null
          message?: string
          organisation_id?: string
          rule_id?: string
          severity?: string
        }
        Relationships: [
          {
            foreignKeyName: "e_document_results_org_fk"
            columns: ["organisation_id", "e_document_id"]
            isOneToOne: false
            referencedRelation: "e_documents"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "e_document_validation_results_e_document_id_fkey"
            columns: ["e_document_id"]
            isOneToOne: false
            referencedRelation: "e_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      e_documents: {
        Row: {
          amount_due: number | null
          buyer_name: string | null
          buyer_vat_number: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          currency_code: string | null
          customization_id: string | null
          direction: Database["public"]["Enums"]["e_document_direction"]
          document_number: string | null
          duplicate_of: string | null
          header_id: string | null
          id: string
          issue_date: string | null
          organisation_id: string
          profile_id: string | null
          receiver_id: string | null
          receiver_scheme: string | null
          rejection_reason: string | null
          rules_version: string | null
          seller_name: string | null
          seller_vat_number: string | null
          semantic: Json | null
          sender_id: string | null
          sender_scheme: string | null
          sha256: string
          source: string
          status: Database["public"]["Enums"]["e_document_status"]
          tenant_id: string
          total_amount: number | null
          ubl_root: string
          updated_at: string
          updated_by: string | null
          validated_at: string | null
          validator_version: string | null
        }
        Insert: {
          amount_due?: number | null
          buyer_name?: string | null
          buyer_vat_number?: string | null
          byte_size: number
          created_at?: string
          created_by?: string | null
          currency_code?: string | null
          customization_id?: string | null
          direction: Database["public"]["Enums"]["e_document_direction"]
          document_number?: string | null
          duplicate_of?: string | null
          header_id?: string | null
          id?: string
          issue_date?: string | null
          organisation_id: string
          profile_id?: string | null
          receiver_id?: string | null
          receiver_scheme?: string | null
          rejection_reason?: string | null
          rules_version?: string | null
          seller_name?: string | null
          seller_vat_number?: string | null
          semantic?: Json | null
          sender_id?: string | null
          sender_scheme?: string | null
          sha256: string
          source: string
          status: Database["public"]["Enums"]["e_document_status"]
          tenant_id: string
          total_amount?: number | null
          ubl_root: string
          updated_at?: string
          updated_by?: string | null
          validated_at?: string | null
          validator_version?: string | null
        }
        Update: {
          amount_due?: number | null
          buyer_name?: string | null
          buyer_vat_number?: string | null
          byte_size?: number
          created_at?: string
          created_by?: string | null
          currency_code?: string | null
          customization_id?: string | null
          direction?: Database["public"]["Enums"]["e_document_direction"]
          document_number?: string | null
          duplicate_of?: string | null
          header_id?: string | null
          id?: string
          issue_date?: string | null
          organisation_id?: string
          profile_id?: string | null
          receiver_id?: string | null
          receiver_scheme?: string | null
          rejection_reason?: string | null
          rules_version?: string | null
          seller_name?: string | null
          seller_vat_number?: string | null
          semantic?: Json | null
          sender_id?: string | null
          sender_scheme?: string | null
          sha256?: string
          source?: string
          status?: Database["public"]["Enums"]["e_document_status"]
          tenant_id?: string
          total_amount?: number | null
          ubl_root?: string
          updated_at?: string
          updated_by?: string | null
          validated_at?: string | null
          validator_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "e_documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "e_documents_duplicate_fk"
            columns: ["organisation_id", "duplicate_of"]
            isOneToOne: false
            referencedRelation: "e_documents"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "e_documents_header_fk"
            columns: ["organisation_id", "header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "e_documents_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "e_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "e_documents_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      email_outbox: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          error: string | null
          header_id: string | null
          id: string
          link_path: string
          organisation_id: string
          payment_id: string | null
          reason: string
          recipient_email: string
          recipient_id: string | null
          recipient_name: string
          run_id: string | null
          sent_at: string | null
          status: string
          subject: string
          tenant_id: string
        }
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          header_id?: string | null
          id?: string
          link_path: string
          organisation_id: string
          payment_id?: string | null
          reason: string
          recipient_email: string
          recipient_id?: string | null
          recipient_name?: string
          run_id?: string | null
          sent_at?: string | null
          status?: string
          subject: string
          tenant_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          error?: string | null
          header_id?: string | null
          id?: string
          link_path?: string
          organisation_id?: string
          payment_id?: string | null
          reason?: string
          recipient_email?: string
          recipient_id?: string | null
          recipient_name?: string
          run_id?: string | null
          sent_at?: string | null
          status?: string
          subject?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_outbox_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_header_id_fkey"
            columns: ["header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "payment_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_outbox_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      gl_codes: {
        Row: {
          account_type: string
          code: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          organisation_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
          system_role: string | null
          active: boolean
          external_code: string | null
          external_name: string | null
          report_group: string | null
        }
        Insert: {
          account_type: string
          code: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          organisation_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          system_role?: string | null
          active?: boolean
          external_code?: string | null
          external_name?: string | null
          report_group?: string | null
        }
        Update: {
          account_type?: string
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          organisation_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          system_role?: string | null
          active?: boolean
          external_code?: string | null
          external_name?: string | null
          report_group?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gl_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gl_codes_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gl_codes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gl_codes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_batch_lines: {
        Row: {
          account_code: string
          account_name: string
          batch_id: string
          cost_centre_code: string | null
          credit: number
          currency_code: string | null
          debit: number
          department_code: string | null
          description: string
          id: number
          journal_date: string
          journal_number: string
          line_number: number
          organisation_id: string
          party: string | null
          amount_in_currency: number | null
          source_id: string
          source_kind: string
          source_number: string | null
          source_ref: string
          stage: string
          tenant_id: string
        }
        Insert: {
          account_code: string
          account_name: string
          batch_id: string
          cost_centre_code?: string | null
          credit: number
          currency_code?: string | null
          debit: number
          department_code?: string | null
          description: string
          id?: number
          journal_date: string
          journal_number: string
          line_number: number
          organisation_id: string
          party?: string | null
          amount_in_currency?: number | null
          source_id: string
          source_kind: string
          source_number?: string | null
          source_ref: string
          stage: string
          tenant_id: string
        }
        Update: {
          account_code?: string
          account_name?: string
          batch_id?: string
          cost_centre_code?: string | null
          credit?: number
          currency_code?: string | null
          debit?: number
          department_code?: string | null
          description?: string
          id?: number
          journal_date?: string
          journal_number?: string
          line_number?: number
          organisation_id?: string
          party?: string | null
          amount_in_currency?: number | null
          source_id?: string | null
          source_kind?: string
          source_number?: string | null
          source_ref?: string | null
          stage?: string | null
          tenant_id?: string
        }
        Relationships: []
      }
      journal_batches: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          journal_count: number
          line_count: number
          number: number
          organisation_id: string
          tenant_id: string
          total_credit: number
          total_debit: number
          up_to: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          journal_count: number
          line_count: number
          number: number
          organisation_id: string
          tenant_id: string
          total_credit: number
          total_debit: number
          up_to: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          journal_count?: number
          line_count?: number
          number?: number
          organisation_id?: string
          tenant_id?: string
          total_credit?: number
          total_debit?: number
          up_to?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          id: string
          tenant_id: string
          organisation_id: string
          entry_number: number | null
          entry_date: string
          status: string
          source_type: string
          source_header_id: string | null
          source_payment_id: string | null
          source_allocation_id: string | null
          reverses_entry_id: string | null
          source_ref: string | null
          is_opening: boolean
          description: string
          backfilled: boolean
          posted_at: string | null
          posted_by: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          organisation_id: string
          entry_number?: number | null
          entry_date: string
          status?: string
          source_type: string
          source_header_id?: string | null
          source_payment_id?: string | null
          source_allocation_id?: string | null
          reverses_entry_id?: string | null
          source_ref?: string | null
          is_opening?: boolean
          description: string
          backfilled?: boolean
          posted_at?: string | null
          posted_by?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          organisation_id?: string
          entry_number?: number | null
          entry_date?: string
          status?: string
          source_type?: string
          source_header_id?: string | null
          source_payment_id?: string | null
          source_allocation_id?: string | null
          reverses_entry_id?: string | null
          source_ref?: string | null
          is_opening?: boolean
          description?: string
          backfilled?: boolean
          posted_at?: string | null
          posted_by?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      journal_exports: {
        Row: {
          batch_id: string
          id: number
          organisation_id: string
          source_id: string
          source_ref: string
          stage: string
          tenant_id: string
          entry_id: string | null
        }
        Insert: {
          batch_id: string
          id?: number
          organisation_id: string
          source_id: string
          source_ref: string
          stage: string
          tenant_id: string
          entry_id?: string | null
        }
        Update: {
          batch_id?: string
          id?: number
          organisation_id?: string
          source_id?: string
          source_ref?: string
          stage?: string
          tenant_id?: string
          entry_id?: string | null
        }
        Relationships: []
      }
      journal_lines: {
        Row: {
          id: string
          tenant_id: string
          organisation_id: string
          entry_id: string
          line_number: number
          gl_code_id: string
          department_id: string | null
          cost_centre_id: string | null
          debit: number
          credit: number
          currency_id: string
          exchange_rate: number
          foreign_amount: number
          customer_id: string | null
          supplier_id: string | null
          vat_category: string | null
          vat_percentage: number | null
          vat_taxable_home: number | null
          description: string | null
          created_at: string
          created_by: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: string
          tenant_id: string
          organisation_id: string
          entry_id: string
          line_number: number
          gl_code_id: string
          department_id?: string | null
          cost_centre_id?: string | null
          debit?: number
          credit?: number
          currency_id: string
          exchange_rate: number
          foreign_amount: number
          customer_id?: string | null
          supplier_id?: string | null
          vat_category?: string | null
          vat_percentage?: number | null
          vat_taxable_home?: number | null
          description?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          tenant_id?: string
          organisation_id?: string
          entry_id?: string
          line_number?: number
          gl_code_id?: string
          department_id?: string | null
          cost_centre_id?: string | null
          debit?: number
          credit?: number
          currency_id?: string
          exchange_rate?: number
          foreign_amount?: number
          customer_id?: string | null
          supplier_id?: string | null
          vat_category?: string | null
          vat_percentage?: number | null
          vat_taxable_home?: number | null
          description?: string | null
          created_at?: string
          created_by?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ledger_counters: {
        Row: {
          organisation_id: string
          tenant_id: string
          last_number: number
        }
        Insert: {
          organisation_id: string
          tenant_id: string
          last_number?: number
        }
        Update: {
          organisation_id?: string
          tenant_id?: string
          last_number?: number
        }
        Relationships: []
      }
      organisation_access: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          organisation_id: string
          role: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          organisation_id: string
          role: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          organisation_id?: string
          role?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organisation_access_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_access_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_access_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_access_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organisation_defaults: {
        Row: {
          bank_change_days: number | null
          approval_emails: boolean
          address_line1: string | null
          address_line2: string | null
          address_line3: string | null
          address_needs_review: boolean
          bank_account_name: string | null
          banking_details: string | null
          bic: string | null
          city: string | null
          company_number: string | null
          contact_email: string | null
          contact_name: string | null
          country_code: string
          county: string | null
          created_at: string
          created_by: string | null
          home_currency_id: string
          iban: string | null
          inbound_credit_note_type_id: string | null
          inbound_invoice_type_id: string | null
          lock_date: string | null
          logo_path: string | null
          organisation_id: string
          peppol_id: string | null
          peppol_scheme: string | null
          phone: string | null
          post_code: string | null
          price_tolerance_needs_approval: boolean
          price_tolerance_percent: number | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vat_number: string | null
          website: string | null
          ledger_mode: string
          ledger_start_date: string | null
          lock_exported: boolean
          exported_through: string | null
        }
        Insert: {
          bank_change_days?: number | null
          approval_emails?: boolean
          address_line1?: string | null
          address_line2?: string | null
          address_line3?: string | null
          address_needs_review?: boolean
          bank_account_name?: string | null
          banking_details?: string | null
          bic?: string | null
          city?: string | null
          company_number?: string | null
          contact_email?: string | null
          contact_name?: string | null
          country_code?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          home_currency_id: string
          iban?: string | null
          inbound_credit_note_type_id?: string | null
          inbound_invoice_type_id?: string | null
          lock_date?: string | null
          logo_path?: string | null
          organisation_id: string
          peppol_id?: string | null
          peppol_scheme?: string | null
          phone?: string | null
          post_code?: string | null
          price_tolerance_needs_approval?: boolean
          price_tolerance_percent?: number | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
          ledger_mode?: string
          ledger_start_date?: string | null
          lock_exported?: boolean
          exported_through?: string | null
        }
        Update: {
          bank_change_days?: number | null
          approval_emails?: boolean
          address_line1?: string | null
          address_line2?: string | null
          address_line3?: string | null
          address_needs_review?: boolean
          bank_account_name?: string | null
          banking_details?: string | null
          bic?: string | null
          city?: string | null
          company_number?: string | null
          contact_email?: string | null
          contact_name?: string | null
          country_code?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          home_currency_id?: string
          iban?: string | null
          inbound_credit_note_type_id?: string | null
          inbound_invoice_type_id?: string | null
          lock_date?: string | null
          logo_path?: string | null
          organisation_id?: string
          peppol_id?: string | null
          peppol_scheme?: string | null
          phone?: string | null
          post_code?: string | null
          price_tolerance_needs_approval?: boolean
          price_tolerance_percent?: number | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
          ledger_mode?: string
          ledger_start_date?: string | null
          lock_exported?: boolean
          exported_through?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisation_defaults_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "ref_countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "organisation_defaults_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_defaults_home_currency_id_fkey"
            columns: ["organisation_id", "home_currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "organisation_defaults_inbound_credit_note_type_fk"
            columns: ["organisation_id", "inbound_credit_note_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "organisation_defaults_inbound_invoice_type_fk"
            columns: ["organisation_id", "inbound_invoice_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "organisation_defaults_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: true
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_defaults_peppol_scheme_fkey"
            columns: ["peppol_scheme"]
            isOneToOne: false
            referencedRelation: "ref_eas"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "organisation_defaults_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_defaults_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organisation_secrets: {
        Row: {
          ciphertext: string
          created_at: string
          created_by: string | null
          hint: string | null
          kind: string
          organisation_id: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          ciphertext: string
          created_at?: string
          created_by?: string | null
          hint?: string | null
          kind: string
          organisation_id: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          ciphertext?: string
          created_at?: string
          created_by?: string | null
          hint?: string | null
          kind?: string
          organisation_id?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisation_secrets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_secrets_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_secrets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisation_secrets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organisations: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          tenant_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          slug: string
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          slug?: string
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organisations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organisations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_runs: {
        Row: {
          approval_decided_at: string | null
          approval_decided_by: string | null
          approval_hash: string | null
          approval_note: string | null
          approval_reason: string | null
          approval_requested_at: string | null
          approval_requested_by: string | null
          approval_required_role: string | null
          approval_self: boolean
          approval_status: string | null
          bank_account_id: string
          created_at: string
          created_by: string | null
          currency_id: string
          document_number: string
          id: string
          notes: string | null
          organisation_id: string
          payment_date: string
          posted_at: string | null
          posted_by: string | null
          reference: number
          status: string
          tenant_id: string
          transaction_type_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_hash?: string | null
          approval_note?: string | null
          approval_reason?: string | null
          approval_requested_at?: string | null
          approval_requested_by?: string | null
          approval_required_role?: string | null
          approval_self?: boolean
          approval_status?: string | null
          bank_account_id: string
          created_at?: string
          created_by?: string | null
          currency_id: string
          document_number: string
          id?: string
          notes?: string | null
          organisation_id: string
          payment_date: string
          posted_at?: string | null
          posted_by?: string | null
          reference: number
          status?: string
          tenant_id: string
          transaction_type_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_hash?: string | null
          approval_note?: string | null
          approval_reason?: string | null
          approval_requested_at?: string | null
          approval_requested_by?: string | null
          approval_required_role?: string | null
          approval_self?: boolean
          approval_status?: string | null
          bank_account_id?: string
          created_at?: string
          created_by?: string | null
          currency_id?: string
          document_number?: string
          id?: string
          notes?: string | null
          organisation_id?: string
          payment_date?: string
          posted_at?: string | null
          posted_by?: string | null
          reference?: number
          status?: string
          tenant_id?: string
          transaction_type_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_runs_approval_decided_by_fkey"
            columns: ["approval_decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_runs_approval_requested_by_fkey"
            columns: ["approval_requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_runs_bank_account_fkey"
            columns: ["organisation_id", "bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payment_runs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_runs_currency_fkey"
            columns: ["organisation_id", "currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payment_runs_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_runs_posted_by_fkey"
            columns: ["posted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_runs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_runs_type_fkey"
            columns: ["organisation_id", "transaction_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payment_runs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          approval_decided_at: string | null
          approval_decided_by: string | null
          approval_hash: string | null
          approval_note: string | null
          approval_reason: string | null
          approval_requested_at: string | null
          approval_requested_by: string | null
          approval_required_role: string | null
          approval_self: boolean
          approval_status: string | null
          allocated_amount: number
          amount: number
          bank_account_id: string | null
          bank_reference: string | null
          created_at: string
          created_by: string | null
          currency_id: string
          customer_id: string | null
          document_number: string | null
          exchange_rate: number
          home_amount: number
          home_unallocated_amount: number
          id: string
          notes: string | null
          organisation_id: string
          party_name: string
          payment_date: string
          payment_means_code: string
          payment_run_id: string | null
          posted_at: string | null
          posted_by: string | null
          reference: number | null
          source: string
          status: Database["public"]["Enums"]["document_status"]
          supplier_id: string | null
          tenant_id: string
          transaction_type_id: string
          unallocated_amount: number
          updated_at: string
          updated_by: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_hash?: string | null
          approval_note?: string | null
          approval_reason?: string | null
          approval_requested_at?: string | null
          approval_requested_by?: string | null
          approval_required_role?: string | null
          approval_self?: boolean
          approval_status?: string | null
          allocated_amount?: number
          amount: number
          bank_account_id?: string | null
          bank_reference?: string | null
          created_at?: string
          created_by?: string | null
          currency_id: string
          customer_id?: string | null
          document_number?: string | null
          exchange_rate: number
          home_amount?: number
          home_unallocated_amount?: number
          id?: string
          notes?: string | null
          organisation_id: string
          party_name: string
          payment_date: string
          payment_means_code?: string
          payment_run_id?: string | null
          posted_at?: string | null
          posted_by?: string | null
          reference?: number | null
          source?: string
          status?: Database["public"]["Enums"]["document_status"]
          supplier_id?: string | null
          tenant_id: string
          transaction_type_id: string
          unallocated_amount?: number
          updated_at?: string
          updated_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_hash?: string | null
          approval_note?: string | null
          approval_reason?: string | null
          approval_requested_at?: string | null
          approval_requested_by?: string | null
          approval_required_role?: string | null
          approval_self?: boolean
          approval_status?: string | null
          allocated_amount?: number
          amount?: number
          bank_account_id?: string | null
          bank_reference?: string | null
          created_at?: string
          created_by?: string | null
          currency_id?: string
          customer_id?: string | null
          document_number?: string | null
          exchange_rate?: number
          home_amount?: number
          home_unallocated_amount?: number
          id?: string
          notes?: string | null
          organisation_id?: string
          party_name?: string
          payment_date?: string
          payment_means_code?: string
          payment_run_id?: string | null
          posted_at?: string | null
          posted_by?: string | null
          reference?: number | null
          source?: string
          status?: Database["public"]["Enums"]["document_status"]
          supplier_id?: string | null
          tenant_id?: string
          transaction_type_id?: string
          unallocated_amount?: number
          updated_at?: string
          updated_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_payment_run_fkey"
            columns: ["organisation_id", "payment_run_id"]
            isOneToOne: false
            referencedRelation: "payment_runs"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payments_approval_decided_by_fkey"
            columns: ["approval_decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_approval_requested_by_fkey"
            columns: ["approval_requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_bank_account_fkey"
            columns: ["organisation_id", "bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_currency_fkey"
            columns: ["organisation_id", "currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payments_customer_fkey"
            columns: ["organisation_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payments_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payment_means_fkey"
            columns: ["payment_means_code"]
            isOneToOne: false
            referencedRelation: "ref_payment_means"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "payments_posted_by_fkey"
            columns: ["posted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_supplier_fkey"
            columns: ["organisation_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_transaction_type_fkey"
            columns: ["organisation_id", "transaction_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "payments_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          organisation_id: string
          purchase_gl_code_id: string
          purchase_price: number
          purchase_vat_code_id: string
          sales_gl_code_id: string
          sales_price: number
          sales_vat_code_id: string
          tenant_id: string
          unit_code: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          organisation_id: string
          purchase_gl_code_id: string
          purchase_price: number
          purchase_vat_code_id: string
          sales_gl_code_id: string
          sales_price: number
          sales_vat_code_id: string
          tenant_id: string
          unit_code?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          organisation_id?: string
          purchase_gl_code_id?: string
          purchase_price?: number
          purchase_vat_code_id?: string
          sales_gl_code_id?: string
          sales_price?: number
          sales_vat_code_id?: string
          tenant_id?: string
          unit_code?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_purchase_gl_code_id_fkey"
            columns: ["organisation_id", "purchase_gl_code_id"]
            isOneToOne: false
            referencedRelation: "gl_codes"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "products_purchase_vat_code_id_fkey"
            columns: ["organisation_id", "purchase_vat_code_id"]
            isOneToOne: false
            referencedRelation: "vat_rates"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "products_sales_gl_code_id_fkey"
            columns: ["organisation_id", "sales_gl_code_id"]
            isOneToOne: false
            referencedRelation: "gl_codes"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "products_sales_vat_code_id_fkey"
            columns: ["organisation_id", "sales_vat_code_id"]
            isOneToOne: false
            referencedRelation: "vat_rates"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_unit_code_fkey"
            columns: ["unit_code"]
            isOneToOne: false
            referencedRelation: "ref_units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "products_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
        }
        Insert: {
          created_at?: string
          display_name: string
          email: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
        }
        Relationships: []
      }
      ref_countries: {
        Row: {
          active: boolean
          code: string
          name: string
          vat_prefix_only: boolean
        }
        Insert: {
          active?: boolean
          code: string
          name: string
          vat_prefix_only?: boolean
        }
        Update: {
          active?: boolean
          code?: string
          name?: string
          vat_prefix_only?: boolean
        }
        Relationships: []
      }
      ref_currencies: {
        Row: {
          active: boolean
          code: string
          minor_units: number | null
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          minor_units?: number | null
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          minor_units?: number | null
          name?: string
        }
        Relationships: []
      }
      ref_eas: {
        Row: {
          active: boolean
          code: string
          name: string
          value_pattern: string | null
        }
        Insert: {
          active?: boolean
          code: string
          name: string
          value_pattern?: string | null
        }
        Update: {
          active?: boolean
          code?: string
          name?: string
          value_pattern?: string | null
        }
        Relationships: []
      }
      ref_payment_means: {
        Row: {
          active: boolean
          code: string
          common: boolean
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          common?: boolean
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          common?: boolean
          name?: string
        }
        Relationships: []
      }
      ref_units: {
        Row: {
          active: boolean
          code: string
          common: boolean
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          common?: boolean
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          common?: boolean
          name?: string
        }
        Relationships: []
      }
      ref_vat_categories: {
        Row: {
          active: boolean
          code: string
          name: string
          rate_must_be_zero: boolean
          requires_exemption_reason: boolean
        }
        Insert: {
          active?: boolean
          code: string
          name: string
          rate_must_be_zero: boolean
          requires_exemption_reason: boolean
        }
        Update: {
          active?: boolean
          code?: string
          name?: string
          rate_must_be_zero?: boolean
          requires_exemption_reason?: boolean
        }
        Relationships: []
      }
      ref_vatex: {
        Row: {
          active: boolean
          code: string
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          name?: string
        }
        Relationships: []
      }
      supplier_bank_changes: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_account_name: string | null
          new_bic: string | null
          new_iban: string | null
          old_account_name: string | null
          old_bic: string | null
          old_iban: string | null
          organisation_id: string
          supplier_id: string
          tenant_id: string
        }
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_account_name?: string | null
          new_bic?: string | null
          new_iban?: string | null
          old_account_name?: string | null
          old_bic?: string | null
          old_iban?: string | null
          organisation_id: string
          supplier_id: string
          tenant_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_account_name?: string | null
          new_bic?: string | null
          new_iban?: string | null
          old_account_name?: string | null
          old_bic?: string | null
          old_iban?: string | null
          organisation_id?: string
          supplier_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bank_changes_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bank_changes_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bank_changes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_bank_changes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          bank_account_name: string | null
          bic: string | null
          address_line1: string | null
          address_line2: string | null
          address_line3: string | null
          address_needs_review: boolean
          city: string | null
          code: string
          company_number: string | null
          contact_details: string | null
          country_code: string
          county: string | null
          created_at: string
          created_by: string | null
          currency_id: string
          email: string | null
          iban: string | null
          id: string
          name: string
          notes: string | null
          organisation_id: string
          payment_terms_days: number | null
          peppol_id: string | null
          peppol_scheme: string | null
          phone: string | null
          post_code: string | null
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vat_number: string | null
          website: string | null
        }
        Insert: {
          bank_account_name?: string | null
          bic?: string | null
          address_line1?: string | null
          address_line2?: string | null
          address_line3?: string | null
          address_needs_review?: boolean
          city?: string | null
          code: string
          company_number?: string | null
          contact_details?: string | null
          country_code?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          currency_id: string
          email?: string | null
          iban?: string | null
          id?: string
          name: string
          notes?: string | null
          organisation_id: string
          payment_terms_days?: number | null
          peppol_id?: string | null
          peppol_scheme?: string | null
          phone?: string | null
          post_code?: string | null
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
        }
        Update: {
          bank_account_name?: string | null
          bic?: string | null
          address_line1?: string | null
          address_line2?: string | null
          address_line3?: string | null
          address_needs_review?: boolean
          city?: string | null
          code?: string
          company_number?: string | null
          contact_details?: string | null
          country_code?: string
          county?: string | null
          created_at?: string
          created_by?: string | null
          currency_id?: string
          email?: string | null
          iban?: string | null
          id?: string
          name?: string
          notes?: string | null
          organisation_id?: string
          payment_terms_days?: number | null
          peppol_id?: string | null
          peppol_scheme?: string | null
          phone?: string | null
          post_code?: string | null
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vat_number?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "ref_countries"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "suppliers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_currency_id_fkey"
            columns: ["organisation_id", "currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "suppliers_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_peppol_scheme_fkey"
            columns: ["peppol_scheme"]
            isOneToOne: false
            referencedRelation: "ref_eas"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "suppliers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenants_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenants_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_forms: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          layout: Json
          organisation_id: string
          tenant_id: string
          transaction_type_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          layout: Json
          organisation_id: string
          tenant_id: string
          transaction_type_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          layout?: Json
          organisation_id?: string
          tenant_id?: string
          transaction_type_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_forms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_forms_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_forms_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_forms_transaction_type_id_fkey"
            columns: ["organisation_id", "transaction_type_id"]
            isOneToOne: true
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_forms_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_headers: {
        Row: {
          amount_due: number
          approval_decided_at: string | null
          approval_decided_by: string | null
          approval_hash: string | null
          approval_note: string | null
          approval_reason: string | null
          approval_requested_at: string | null
          approval_requested_by: string | null
          approval_required_role: string | null
          approval_self: boolean
          approval_status: string | null
          buyer_reference: string | null
          closed_by_system: boolean
          contact_details: string | null
          contract_reference: string | null
          created_at: string
          created_by: string | null
          currency_id: string
          customer_id: string | null
          document_number: string | null
          due_date: string | null
          exchange_rate: number
          flex1: string | null
          flex2: string | null
          flex3: string | null
          flex4: string | null
          flex5: string | null
          foreign_nett_amount: number
          foreign_total_amount: number
          foreign_vat_amount: number
          home_amount_due: number
          home_nett_amount: number
          home_total_amount: number
          home_vat_amount: number
          id: string
          invoice_period_end: string | null
          invoice_period_start: string | null
          issuer_snapshot: Json | null
          notes: string | null
          order_number: string | null
          organisation_id: string
          paid_amount: number
          paid_at_posting: number | null
          party_name: string
          party_snapshot: Json | null
          payment_means_code: string | null
          payment_terms: string | null
          posted_at: string | null
          posted_by: string | null
          preceding_date: string | null
          preceding_header_id: string | null
          preceding_reference: string | null
          reference: number | null
          rounding_amount: number
          sales_order_reference: string | null
          status: Database["public"]["Enums"]["document_status"]
          supplier_id: string | null
          supplier_stated_paid_amount: number | null
          supplier_reference: string | null
          supply_date: string | null
          tenant_id: string
          transaction_date: string
          transaction_type_id: string
          updated_at: string
          updated_by: string | null
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount_due: number
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_hash?: string | null
          approval_note?: string | null
          approval_reason?: string | null
          approval_requested_at?: string | null
          approval_requested_by?: string | null
          approval_required_role?: string | null
          approval_self?: boolean
          approval_status?: string | null
          buyer_reference?: string | null
          closed_by_system?: boolean
          contact_details?: string | null
          contract_reference?: string | null
          created_at?: string
          created_by?: string | null
          currency_id: string
          customer_id?: string | null
          document_number?: string | null
          due_date?: string | null
          exchange_rate: number
          flex1?: string | null
          flex2?: string | null
          flex3?: string | null
          flex4?: string | null
          flex5?: string | null
          foreign_nett_amount?: number
          foreign_total_amount?: number
          foreign_vat_amount?: number
          home_amount_due?: number
          home_nett_amount?: number
          home_total_amount?: number
          home_vat_amount?: number
          id?: string
          invoice_period_end?: string | null
          invoice_period_start?: string | null
          issuer_snapshot?: Json | null
          notes?: string | null
          order_number?: string | null
          organisation_id: string
          paid_amount?: number
          paid_at_posting?: number | null
          party_name: string
          party_snapshot?: Json | null
          payment_means_code?: string | null
          payment_terms?: string | null
          posted_at?: string | null
          posted_by?: string | null
          preceding_date?: string | null
          preceding_header_id?: string | null
          preceding_reference?: string | null
          reference?: number | null
          rounding_amount?: number
          sales_order_reference?: string | null
          status?: Database["public"]["Enums"]["document_status"]
          supplier_id?: string | null
          supplier_stated_paid_amount?: number | null
          supplier_reference?: string | null
          supply_date?: string | null
          tenant_id: string
          transaction_date: string
          transaction_type_id: string
          updated_at?: string
          updated_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount_due?: number
          approval_decided_at?: string | null
          approval_decided_by?: string | null
          approval_hash?: string | null
          approval_note?: string | null
          approval_reason?: string | null
          approval_requested_at?: string | null
          approval_requested_by?: string | null
          approval_required_role?: string | null
          approval_self?: boolean
          approval_status?: string | null
          buyer_reference?: string | null
          closed_by_system?: boolean
          contact_details?: string | null
          contract_reference?: string | null
          created_at?: string
          created_by?: string | null
          currency_id?: string
          customer_id?: string | null
          document_number?: string | null
          due_date?: string | null
          exchange_rate?: number
          flex1?: string | null
          flex2?: string | null
          flex3?: string | null
          flex4?: string | null
          flex5?: string | null
          foreign_nett_amount?: number
          foreign_total_amount?: number
          foreign_vat_amount?: number
          home_amount_due?: number
          home_nett_amount?: number
          home_total_amount?: number
          home_vat_amount?: number
          id?: string
          invoice_period_end?: string | null
          invoice_period_start?: string | null
          issuer_snapshot?: Json | null
          notes?: string | null
          order_number?: string | null
          organisation_id?: string
          paid_amount?: number
          paid_at_posting?: number | null
          party_name?: string
          party_snapshot?: Json | null
          payment_means_code?: string | null
          payment_terms?: string | null
          posted_at?: string | null
          posted_by?: string | null
          preceding_date?: string | null
          preceding_header_id?: string | null
          preceding_reference?: string | null
          reference?: number | null
          rounding_amount?: number
          sales_order_reference?: string | null
          status?: Database["public"]["Enums"]["document_status"]
          supplier_id?: string | null
          supplier_stated_paid_amount?: number | null
          supplier_reference?: string | null
          supply_date?: string | null
          tenant_id?: string
          transaction_date?: string
          transaction_type_id?: string
          updated_at?: string
          updated_by?: string | null
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_headers_approval_decided_by_fkey"
            columns: ["approval_decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_approval_requested_by_fkey"
            columns: ["approval_requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_currency_id_fkey"
            columns: ["organisation_id", "currency_id"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_headers_customer_id_fkey"
            columns: ["organisation_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_headers_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_payment_means_code_fkey"
            columns: ["payment_means_code"]
            isOneToOne: false
            referencedRelation: "ref_payment_means"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "transaction_headers_posted_by_fkey"
            columns: ["posted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_preceding_header_id_fkey"
            columns: ["organisation_id", "preceding_header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_headers_supplier_id_fkey"
            columns: ["organisation_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_headers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_transaction_type_id_fkey"
            columns: ["organisation_id", "transaction_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_headers_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_headers_voided_by_fkey"
            columns: ["voided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_lines: {
        Row: {
          cost_centre_id: string | null
          created_at: string
          created_by: string | null
          credited_line_id: string | null
          department_id: string | null
          description: string
          discount_amount: number
          exemption_code: string | null
          exemption_reason: string | null
          gl_code_id: string | null
          header_id: string
          id: string
          line_note: string | null
          line_number: number
          nett_amount: number
          order_line_reference: string | null
          organisation_id: string
          price: number
          product_id: string | null
          quantity: number
          returns_to_order: boolean
          seller_item_id: string | null
          source_line_id: string | null
          tenant_id: string
          transaction_type_id: string
          unit_code: string
          updated_at: string
          updated_by: string | null
          vat_amount: number
          vat_category: string
          vat_percentage: number
          vat_rate_id: string | null
        }
        Insert: {
          cost_centre_id?: string | null
          created_at?: string
          created_by?: string | null
          credited_line_id?: string | null
          department_id?: string | null
          description: string
          discount_amount?: number
          exemption_code?: string | null
          exemption_reason?: string | null
          gl_code_id?: string | null
          header_id: string
          id?: string
          line_note?: string | null
          line_number: number
          nett_amount: number
          order_line_reference?: string | null
          organisation_id: string
          price: number
          product_id?: string | null
          quantity: number
          returns_to_order?: boolean
          seller_item_id?: string | null
          source_line_id?: string | null
          tenant_id: string
          transaction_type_id: string
          unit_code?: string
          updated_at?: string
          updated_by?: string | null
          vat_amount: number
          vat_category?: string
          vat_percentage?: number
          vat_rate_id?: string | null
        }
        Update: {
          cost_centre_id?: string | null
          created_at?: string
          created_by?: string | null
          credited_line_id?: string | null
          department_id?: string | null
          description?: string
          discount_amount?: number
          exemption_code?: string | null
          exemption_reason?: string | null
          gl_code_id?: string | null
          header_id?: string
          id?: string
          line_note?: string | null
          line_number?: number
          nett_amount?: number
          order_line_reference?: string | null
          organisation_id?: string
          price?: number
          product_id?: string | null
          quantity?: number
          returns_to_order?: boolean
          seller_item_id?: string | null
          source_line_id?: string | null
          tenant_id?: string
          transaction_type_id?: string
          unit_code?: string
          updated_at?: string
          updated_by?: string | null
          vat_amount?: number
          vat_category?: string
          vat_percentage?: number
          vat_rate_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_lines_cost_centre_id_fkey"
            columns: ["organisation_id", "cost_centre_id"]
            isOneToOne: false
            referencedRelation: "cost_centres"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_lines_credited_line_id_fkey"
            columns: ["organisation_id", "credited_line_id"]
            isOneToOne: false
            referencedRelation: "order_line_usage"
            referencedColumns: ["organisation_id", "line_id"]
          },
          {
            foreignKeyName: "transaction_lines_credited_line_id_fkey"
            columns: ["organisation_id", "credited_line_id"]
            isOneToOne: false
            referencedRelation: "transaction_lines"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_department_id_fkey"
            columns: ["organisation_id", "department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_exemption_code_fkey"
            columns: ["exemption_code"]
            isOneToOne: false
            referencedRelation: "ref_vatex"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "transaction_lines_gl_code_id_fkey"
            columns: ["organisation_id", "gl_code_id"]
            isOneToOne: false
            referencedRelation: "gl_codes"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_header_id_fkey"
            columns: ["organisation_id", "header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_lines_product_id_fkey"
            columns: ["organisation_id", "product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_source_line_id_fkey"
            columns: ["source_line_id"]
            isOneToOne: false
            referencedRelation: "order_line_usage"
            referencedColumns: ["line_id"]
          },
          {
            foreignKeyName: "transaction_lines_source_line_id_fkey"
            columns: ["source_line_id"]
            isOneToOne: false
            referencedRelation: "transaction_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_lines_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_lines_transaction_type_id_fkey"
            columns: ["organisation_id", "transaction_type_id"]
            isOneToOne: false
            referencedRelation: "transaction_types"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_unit_code_fkey"
            columns: ["unit_code"]
            isOneToOne: false
            referencedRelation: "ref_units"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "transaction_lines_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_lines_vat_category_fkey"
            columns: ["vat_category"]
            isOneToOne: false
            referencedRelation: "ref_vat_categories"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "transaction_lines_vat_rate_id_fkey"
            columns: ["organisation_id", "vat_rate_id"]
            isOneToOne: false
            referencedRelation: "vat_rates"
            referencedColumns: ["organisation_id", "id"]
          },
        ]
      }
      transaction_types: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string
          document_kind: Database["public"]["Enums"]["document_kind"]
          flex1_label: string | null
          flex2_label: string | null
          flex3_label: string | null
          flex4_label: string | null
          flex5_label: string | null
          id: string
          is_system: boolean
          last_reference: number
          numbering: Database["public"]["Enums"]["numbering_rule"]
          organisation_id: string
          reference_padding: number
          reference_prefix: string | null
          tenant_id: string
          type: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description: string
          document_kind?: Database["public"]["Enums"]["document_kind"]
          flex1_label?: string | null
          flex2_label?: string | null
          flex3_label?: string | null
          flex4_label?: string | null
          flex5_label?: string | null
          id?: string
          is_system?: boolean
          last_reference: number
          numbering?: Database["public"]["Enums"]["numbering_rule"]
          organisation_id: string
          reference_padding?: number
          reference_prefix?: string | null
          tenant_id: string
          type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          document_kind?: Database["public"]["Enums"]["document_kind"]
          flex1_label?: string | null
          flex2_label?: string | null
          flex3_label?: string | null
          flex4_label?: string | null
          flex5_label?: string | null
          id?: string
          is_system?: boolean
          last_reference?: number
          numbering?: Database["public"]["Enums"]["numbering_rule"]
          organisation_id?: string
          reference_padding?: number
          reference_prefix?: string | null
          tenant_id?: string
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_types_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_types_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_types_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transaction_types_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      transaction_vat_breakdown: {
        Row: {
          exemption_code: string | null
          exemption_reason: string | null
          header_id: string
          organisation_id: string
          taxable_amount: number
          tenant_id: string
          vat_amount: number
          vat_category: string
          vat_percentage: number
        }
        Insert: {
          exemption_code?: string | null
          exemption_reason?: string | null
          header_id: string
          organisation_id: string
          taxable_amount: number
          tenant_id: string
          vat_amount: number
          vat_category: string
          vat_percentage: number
        }
        Update: {
          exemption_code?: string | null
          exemption_reason?: string | null
          header_id?: string
          organisation_id?: string
          taxable_amount?: number
          tenant_id?: string
          vat_amount?: number
          vat_category?: string
          vat_percentage?: number
        }
        Relationships: [
          {
            foreignKeyName: "transaction_vat_breakdown_exemption_code_fkey"
            columns: ["exemption_code"]
            isOneToOne: false
            referencedRelation: "ref_vatex"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "transaction_vat_breakdown_organisation_id_header_id_fkey"
            columns: ["organisation_id", "header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_vat_breakdown_vat_category_fkey"
            columns: ["vat_category"]
            isOneToOne: false
            referencedRelation: "ref_vat_categories"
            referencedColumns: ["code"]
          },
        ]
      }
      vat_rates: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string
          exemption_code: string | null
          exemption_reason: string | null
          id: string
          organisation_id: string
          rate: number
          tenant_id: string
          updated_at: string
          updated_by: string | null
          vat_category: string
          vat_type: string
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description: string
          exemption_code?: string | null
          exemption_reason?: string | null
          id?: string
          organisation_id: string
          rate: number
          tenant_id: string
          updated_at?: string
          updated_by?: string | null
          vat_category: string
          vat_type: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string
          exemption_code?: string | null
          exemption_reason?: string | null
          id?: string
          organisation_id?: string
          rate?: number
          tenant_id?: string
          updated_at?: string
          updated_by?: string | null
          vat_category?: string
          vat_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "vat_rates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vat_rates_exemption_code_fkey"
            columns: ["exemption_code"]
            isOneToOne: false
            referencedRelation: "ref_vatex"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "vat_rates_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vat_rates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vat_rates_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vat_rates_vat_category_fkey"
            columns: ["vat_category"]
            isOneToOne: false
            referencedRelation: "ref_vat_categories"
            referencedColumns: ["code"]
          },
        ]
      }
    }
    Views: {
      order_line_usage: {
        Row: {
          header_id: string | null
          invoiced: number | null
          line_id: string | null
          organisation_id: string | null
          quantity: number | null
          remaining: number | null
          reserved: number | null
        }
        Relationships: [
          {
            foreignKeyName: "transaction_lines_header_id_fkey"
            columns: ["organisation_id", "header_id"]
            isOneToOne: false
            referencedRelation: "transaction_headers"
            referencedColumns: ["organisation_id", "id"]
          },
          {
            foreignKeyName: "transaction_lines_organisation_id_fkey"
            columns: ["organisation_id"]
            isOneToOne: false
            referencedRelation: "organisations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      ai_usage_allowance: {
        Args: { p_organisation_id: string }
        Returns: {
          organisation_month: number
          user_hour: number
        }[]
      }
      allocate: {
        Args: { p_amount: number; p_date?: string; p_source: Json; p_target_header_id: string }
        Returns: string
      }
      allocate_lines: {
        Args: { p_lines: Json; p_source: Json }
        Returns: number
      }
      allocate_oldest_first: {
        Args: { p_source: Json }
        Returns: number
      }
      approval_queue: {
        Args: { p_organisation_id: string }
        Returns: {
          amount: number
          decided_at: string
          decided_by_name: string
          document_number: string
          header_id: string
          item_kind: string
          note: string
          party: string
          requested_at: string
          requested_by_name: string
          state: string
          type_code: string
        }[]
      }
      approval_status: {
        Args: { p_header_ids: string[] }
        Returns: {
          can_decide: boolean
          decided_at: string
          decided_by_name: string
          header_id: string
          note: string
          price_over: boolean
          reason: string
          requested_at: string
          requested_by_name: string
          required_role: string
          self: boolean
          state: string
        }[]
      }
      approve_document: {
        Args: { p_header_id: string; p_note?: string }
        Returns: undefined
      }
      clear_organisation_secret: {
        Args: { p_kind: string; p_organisation_id: string }
        Returns: undefined
      }
      confirm_ai_action: {
        Args: { p_organisation_id: string; p_token_hash: string }
        Returns: string
      }
      create_from_order: {
        Args: { p_header_id: string; p_type_id: string }
        Returns: string
      }
      create_organisation: {
        Args: {
          organisation_name: string
          p_home_currency?: string
          p_tenant_id: string
        }
        Returns: string
      }
      create_journal_batch: {
        Args: { p_organisation_id: string; p_up_to: string }
        Returns: string
      }
      journal_batch_lines_for: {
        Args: { p_batch_id: string }
        Returns: {
          account_code: string
          account_name: string
          amount_in_currency: number
          batch_number: string
          cost_centre_code: string
          credit: number
          currency_code: string
          debit: number
          department_code: string
          description: string
          journal_date: string
          journal_number: string
          party: string
          source_kind: string
          source_number: string
        }[]
      }
      journal_preview: {
        Args: { p_organisation_id: string; p_up_to: string }
        Returns: {
          account_code: string
          account_name: string
          account_role: string
          amount_in_currency: number
          cost_centre_code: string
          credit: number
          currency_code: string
          debit: number
          department_code: string
          description: string
          journal_date: string
          journal_number: number
          line_number: number
          party: string
          source_id: string
          source_kind: string
          source_number: string
          source_ref: string
          stage: string
        }[]
      }
      journal_problems: {
        Args: { p_organisation_id: string; p_up_to: string }
        Returns: {
          message: string
          party: string
          source_id: string
          source_kind: string
          source_number: string
          source_ref: string
        }[]
      }
      create_tenant: {
        Args: {
          organisation_name: string
          p_home_currency?: string
          tenant_name: string
        }
        Returns: Json
      }
      delete_organisation: {
        Args: { p_organisation_id: string }
        Returns: undefined
      }
      e_document_xml: { Args: { p_id: string }; Returns: string }
      en16931_amount: { Args: { p_value: number }; Returns: string }
      en16931_document: { Args: { p_header_id: string }; Returns: Json }
      en16931_price: { Args: { p_value: number }; Returns: string }
      delete_payment: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      en16931_readiness: {
        Args: { p_header_id: string }
        Returns: {
          business_term: string
          message: string
          rule_id: string
          severity: string
        }[]
      }
      en16931_source: { Args: { p_header_id: string }; Returns: Json }
      finish_ai_action: {
        Args: {
          p_detail: string
          p_ok: boolean
          p_summary: string
          p_token_hash: string
        }
        Returns: undefined
      }
      grant_organisation_access: {
        Args: { p_email: string; p_organisation_id: string; p_role: string }
        Returns: undefined
      }
      import_e_document: {
        Args: { p_choices: Json; p_id: string }
        Returns: string
      }
      ledger_backfill: {
        Args: { p_organisation_id: string }
        Returns: string
      }
      ledger_exported_postings: {
        Args: { p_organisation_id: string }
        Returns: {
          description: string
          entry_date: string
          entry_id: string
          entry_number: number
          source_ref: string
        }[]
      }
      trial_balance: {
        Args: {
          p_cost_centre_id?: string
          p_department_id?: string
          p_from: string
          p_organisation_id: string
          p_to: string
        }
        Returns: {
          account_type: string
          closing: number
          code: string
          credit: number
          debit: number
          description: string
          gl_code_id: string
          opening: number
        }[]
      }
      account_enquiry: {
        Args: {
          p_cost_centre_id?: string
          p_department_id?: string
          p_from: string
          p_gl_code_id: string
          p_organisation_id: string
          p_to: string
        }
        Returns: {
          balance: number
          credit: number
          debit: number
          description: string
          entry_date: string
          entry_id: string
          entry_number: number
          source_ref: string
        }[]
      }
      account_opening: {
        Args: {
          p_cost_centre_id?: string
          p_department_id?: string
          p_from: string
          p_gl_code_id: string
          p_organisation_id: string
        }
        Returns: number
      }
      aged_lines: {
        Args: {
          p_as_of: string
          p_basis?: string
          p_direction: string
          p_organisation_id: string
          p_party_key: string
        }
        Returns: {
          amount: number
          band: string
          days: number
          doc_date: string
          doc_number: string
          due_date: string | null
          id: string
          kind: string
          party_name: string
          type_code: string
        }[]
      }
      aged_report: {
        Args: { p_as_of: string; p_basis?: string; p_direction: string; p_organisation_id: string }
        Returns: {
          band_current: number
          band_d30: number
          band_d60: number
          band_d90: number
          band_over: number
          on_account: number
          party_key: string
          party_name: string
          total: number
        }[]
      }
      party_transactions: {
        Args: {
          p_from: string
          p_limit?: number
          p_offset?: number
          p_organisation_id: string
          p_party_id: string
          p_party_kind: string
          p_to: string
        }
        Returns: {
          balance: number
          credit: number | null
          debit: number | null
          description: string
          entry_date: string | null
          entry_id: string | null
          entry_number: number | null
          row_kind: string
          source_header_id: string | null
          source_payment_id: string | null
          source_ref: string | null
          source_type: string | null
          total_lines: number
          type_code: string | null
        }[]
      }
      ledger_readiness: {
        Args: { p_header_id: string }
        Returns: {
          business_term: string
          message: string
          rule_id: string
          severity: string
        }[]
      }
      ledger_journals: {
        Args: {
          p_from?: string
          p_gl_code_id?: string
          p_limit?: number
          p_offset?: number
          p_organisation_id: string
          p_source?: string
          p_to?: string
        }
        Returns: {
          description: string
          entry_date: string
          entry_id: string
          entry_number: number
          is_opening: boolean
          open_id: string
          reversed: boolean
          reverses_entry_id: string
          source_ref: string
          source_type: string
          status: string
          total: number
          total_count: number
          type_code: string
        }[]
      }
      ledger_reconciliation: {
        Args: { p_organisation_id: string }
        Returns: {
          check_name: string
          difference: number
          ledger_amount: number
          subledger_amount: number
        }[]
      }
      ledger_suspense_lines: {
        Args: { p_organisation_id: string }
        Returns: {
          credit: number
          debit: number
          description: string
          entry_date: string
          entry_id: string
          entry_number: number
          source_ref: string
          source_type: string
        }[]
      }
      organisation_secret_ciphertext: {
        Args: { p_kind: string; p_organisation_id: string }
        Returns: string
      }
      organisation_secret_status: {
        Args: { p_organisation_id: string }
        Returns: {
          hint: string
          kind: string
          updated_at: string
          updated_by: string
        }[]
      }
      delete_manual_journal: { Args: { p_entry_id: string }; Returns: undefined }
      post_document: {
        Args: { p_header_id: string; p_logo_path?: string }
        Returns: undefined
      }
      post_manual_journal: { Args: { p_entry_id: string }; Returns: undefined }
      post_opening_journal: { Args: { p_journal: Json }; Returns: string }
      post_payment: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      price_checks: {
        Args: { p_header_id: string }
        Returns: {
          description: string
          difference_percent: number
          invoice_price: number
          invoice_unit_net: number
          line_id: string
          line_number: number
          order_price: number
          order_unit_net: number
          over: boolean
        }[]
      }
      propose_ai_action: {
        Args: {
          p_action: string
          p_organisation_id: string
          p_proposal: Json
          p_summary: string
          p_target_id: string
          p_token_hash: string
        }
        Returns: string
      }
      approve_payment: {
        Args: { p_note?: string; p_payment_id: string }
        Returns: undefined
      }
      payment_approval_status: {
        Args: { p_payment_ids: string[] }
        Returns: {
          can_decide: boolean
          decided_at: string
          decided_by_name: string
          note: string
          payment_id: string
          reason: string
          requested_at: string
          requested_by_name: string
          required_role: string
          state: string
        }[]
      }
      queued_payment_emails: {
        Args: { p_payment_id: string }
        Returns: {
          body: string
          id: string
          link_path: string
          recipient_email: string
          recipient_name: string
          subject: string
        }[]
      }
      reject_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: undefined
      }
      request_payment_approval: {
        Args: { p_note?: string; p_payment_id: string }
        Returns: undefined
      }
      approve_run: {
        Args: { p_note?: string; p_run_id: string }
        Returns: undefined
      }
      cancel_payment_run: {
        Args: { p_run_id: string }
        Returns: undefined
      }
      create_payment_run: {
        Args: { p_run: Json }
        Returns: string
      }
      payment_run_approval_status: {
        Args: { p_run_ids: string[] }
        Returns: {
          bank_suppliers: string
          can_decide: boolean
          decided_at: string
          decided_by_name: string
          home_total: number
          note: string
          reason: string
          requested_at: string
          requested_by_name: string
          required_role: string
          run_id: string
          state: string
        }[]
      }
      post_payment_run: {
        Args: { p_run_id: string }
        Returns: undefined
      }
      queued_run_emails: {
        Args: { p_run_id: string }
        Returns: {
          body: string
          id: string
          link_path: string
          recipient_email: string
          recipient_name: string
          subject: string
        }[]
      }
      reject_run: {
        Args: { p_reason: string; p_run_id: string }
        Returns: undefined
      }
      remove_run_payment: {
        Args: { p_payment_id: string }
        Returns: undefined
      }
      request_run_approval: {
        Args: { p_note?: string; p_run_id: string }
        Returns: undefined
      }
      queued_emails: {
        Args: { p_header_id: string }
        Returns: {
          body: string
          id: string
          link_path: string
          recipient_email: string
          recipient_name: string
          subject: string
        }[]
      }
      record_email_result: {
        Args: { p_error?: string; p_id: string }
        Returns: undefined
      }
      record_ai_feedback: {
        Args: {
          p_answer: string
          p_comment: string
          p_organisation_id: string
          p_question: string
          p_rating: number
        }
        Returns: undefined
      }
      record_ai_usage: {
        Args: {
          p_input_tokens: number
          p_model: string
          p_organisation_id: string
          p_outcome: string
          p_output_tokens: number
          p_provider_code: string
          p_tool_calls: number
        }
        Returns: undefined
      }
      reject_document: {
        Args: { p_header_id: string; p_reason: string }
        Returns: undefined
      }
      reject_e_document: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
      release_duplicate_e_document: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
      remove_allocation: {
        Args: { p_allocation_id: string; p_reason: string }
        Returns: undefined
      }
      rename_organisation: {
        Args: { p_name: string; p_organisation_id: string }
        Returns: undefined
      }
      replace_pending_allocations: {
        Args: { p_lines: Json; p_payment_id: string }
        Returns: undefined
      }
      request_approval: {
        Args: { p_header_id: string; p_note?: string }
        Returns: undefined
      }
      revoke_organisation_access: {
        Args: { p_organisation_id: string; p_user_id: string }
        Returns: undefined
      }
      reverse_journal: {
        Args: { p_date: string; p_description?: string; p_entry_id: string }
        Returns: string
      }
      save_manual_journal: { Args: { p_journal: Json }; Returns: string }
      set_ledger_mode: {
        Args: { p_mode: string; p_organisation_id: string; p_reason: string }
        Returns: undefined
      }
      save_document: { Args: { p_document: Json }; Returns: string }
      save_payment: {
        Args: { p_payment: Json }
        Returns: string
      }
      set_order_status: {
        Args: { p_action: string; p_header_id: string }
        Returns: undefined
      }
      set_system_role: {
        Args: { p_gl_code_id: string; p_organisation_id: string; p_role: string }
        Returns: undefined
      }
      set_system_roles: {
        Args: { p_organisation_id: string; p_roles: Json }
        Returns: undefined
      }
      set_organisation_secret: {
        Args: {
          p_ciphertext: string
          p_hint: string
          p_kind: string
          p_organisation_id: string
        }
        Returns: undefined
      }
      store_e_document: {
        Args: { p_envelope: Json; p_signature: string; p_xml: string }
        Returns: string
      }
      void_document: {
        Args: { p_header_id: string; p_reason: string }
        Returns: undefined
      }
      void_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: undefined
      }
    }
    Enums: {
      document_kind:
        | "invoice"
        | "credit_note"
        | "order"
        | "requisition"
        | "payment"
        | "receipt"
      document_status:
        | "draft"
        | "posted"
        | "void"
        | "open"
        | "closed"
        | "cancelled"
      e_document_direction: "outbound" | "inbound"
      e_document_status:
        | "generated"
        | "received"
        | "invalid"
        | "valid"
        | "duplicate"
        | "imported"
        | "rejected"
      numbering_rule: "on_insert" | "on_post"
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
      document_kind: [
        "invoice",
        "credit_note",
        "order",
        "requisition",
        "payment",
        "receipt",
      ],
      document_status: [
        "draft",
        "posted",
        "void",
        "open",
        "closed",
        "cancelled",
      ],
      e_document_direction: ["outbound", "inbound"],
      e_document_status: [
        "generated",
        "received",
        "invalid",
        "valid",
        "duplicate",
        "imported",
        "rejected",
      ],
      numbering_rule: ["on_insert", "on_post"],
    },
  },
} as const

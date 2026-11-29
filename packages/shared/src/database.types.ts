export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      api_idempotency: {
        Row: {
          created_at: string
          idem_key: string
          key_id: string
          operation: string
          request_hash: string
          response: Json | null
          status: number | null
        }
        Insert: {
          created_at?: string
          idem_key: string
          key_id: string
          operation: string
          request_hash: string
          response?: Json | null
          status?: number | null
        }
        Update: {
          created_at?: string
          idem_key?: string
          key_id?: string
          operation?: string
          request_hash?: string
          response?: Json | null
          status?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_idempotency_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_key_events: {
        Row: {
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          host_id: string
          id: number
          key_id: string
          kind: string
        }
        Insert: {
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          host_id: string
          id?: never
          key_id: string
          kind: string
        }
        Update: {
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          host_id?: string
          id?: never
          key_id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_key_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_key_events_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_key_events_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string | null
          host_id: string
          id: string
          key_digest: string | null
          kind: string
          last_used_at: string | null
          name: string
          oauth_client_id: string | null
          oauth_client_name: string | null
          oauth_redirect_uri: string | null
          prefix: string | null
          preset: string
          property_ids: number[] | null
          revoked_at: string | null
          revoked_by: string | null
          scopes: string[]
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          expires_at?: string | null
          host_id: string
          id?: string
          key_digest?: string | null
          kind?: string
          last_used_at?: string | null
          name: string
          oauth_client_id?: string | null
          oauth_client_name?: string | null
          oauth_redirect_uri?: string | null
          prefix?: string | null
          preset: string
          property_ids?: number[] | null
          revoked_at?: string | null
          revoked_by?: string | null
          scopes?: string[]
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string | null
          host_id?: string
          id?: string
          key_digest?: string | null
          kind?: string
          last_used_at?: string | null
          name?: string
          oauth_client_id?: string | null
          oauth_client_name?: string | null
          oauth_redirect_uri?: string | null
          prefix?: string | null
          preset?: string
          property_ids?: number[] | null
          revoked_at?: string | null
          revoked_by?: string | null
          scopes?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "api_keys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_keys_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      api_rate_windows: {
        Row: {
          bucket: string
          hits: number
          window_start: string
        }
        Insert: {
          bucket: string
          hits?: number
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          window_start?: string
        }
        Relationships: []
      }
      api_request_log: {
        Row: {
          created_at: string
          duration_ms: number | null
          host_id: string | null
          id: number
          key_id: string | null
          method: string
          object_id: string | null
          operation: string
          request_id: string | null
          status: number
        }
        Insert: {
          created_at?: string
          duration_ms?: number | null
          host_id?: string | null
          id?: never
          key_id?: string | null
          method: string
          object_id?: string | null
          operation: string
          request_id?: string | null
          status: number
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          host_id?: string | null
          id?: never
          key_id?: string | null
          method?: string
          object_id?: string | null
          operation?: string
          request_id?: string | null
          status?: number
        }
        Relationships: [
          {
            foreignKeyName: "api_request_log_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_request_log_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      api_scopes: {
        Row: {
          action: string
          id: string
          operator: boolean
          scope_group: string
          sensitivity: string
          status: string
        }
        Insert: {
          action: string
          id: string
          operator?: boolean
          scope_group: string
          sensitivity: string
          status: string
        }
        Update: {
          action?: string
          id?: string
          operator?: boolean
          scope_group?: string
          sensitivity?: string
          status?: string
        }
        Relationships: []
      }
      board_tab_orders: {
        Row: {
          host_id: string
          profile_id: string
          tab_ids: string[]
          updated_at: string
        }
        Insert: {
          host_id?: string
          profile_id?: string
          tab_ids?: string[]
          updated_at?: string
        }
        Update: {
          host_id?: string
          profile_id?: string
          tab_ids?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "board_tab_orders_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "board_tab_orders_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          author_id: string | null
          author_name: string | null
          author_role: Database["public"]["Enums"]["app_role"]
          body: string
          created_at: string
          host_id: string
          id: string
          media_expected: number
          thread_id: string
        }
        Insert: {
          author_id?: string | null
          author_name?: string | null
          author_role: Database["public"]["Enums"]["app_role"]
          body?: string
          created_at?: string
          host_id?: string
          id: string
          media_expected?: number
          thread_id: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          author_role?: Database["public"]["Enums"]["app_role"]
          body?: string
          created_at?: string
          host_id?: string
          id?: string
          media_expected?: number
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reads: {
        Row: {
          host_id: string
          last_read_at: string
          profile_id: string
          thread_id: string
          updated_at: string
        }
        Insert: {
          host_id?: string
          last_read_at: string
          profile_id: string
          thread_id: string
          updated_at?: string
        }
        Update: {
          host_id?: string
          last_read_at?: string
          profile_id?: string
          thread_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reads_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reads_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_reads_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          created_at: string
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["chat_thread_kind"]
          last_author_id: string | null
          last_message_at: string | null
          message_count: number
          problem_id: string | null
          profile_id: string | null
          task_id: string | null
        }
        Insert: {
          created_at?: string
          host_id?: string
          id?: string
          kind: Database["public"]["Enums"]["chat_thread_kind"]
          last_author_id?: string | null
          last_message_at?: string | null
          message_count?: number
          problem_id?: string | null
          profile_id?: string | null
          task_id?: string | null
        }
        Update: {
          created_at?: string
          host_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["chat_thread_kind"]
          last_author_id?: string | null
          last_message_at?: string | null
          message_count?: number
          problem_id?: string | null
          profile_id?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_threads_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_last_author_id_fkey"
            columns: ["last_author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_threads_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_items: {
        Row: {
          created_at: string
          host_id: string
          id: string
          is_optional: boolean
          module_id: string
          sort_order: number
          title: string
          title_i18n: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          host_id?: string
          id?: string
          is_optional?: boolean
          module_id: string
          sort_order: number
          title: string
          title_i18n?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          host_id?: string
          id?: string
          is_optional?: boolean
          module_id?: string
          sort_order?: number
          title?: string
          title_i18n?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_items_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_items_host_id_module_id_fkey"
            columns: ["host_id", "module_id"]
            isOneToOne: false
            referencedRelation: "checklist_modules"
            referencedColumns: ["host_id", "id"]
          },
          {
            foreignKeyName: "checklist_items_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "checklist_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_modules: {
        Row: {
          created_at: string
          host_id: string
          id: string
          property_id: number
          sort_order: number
          title: string
          title_i18n: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          host_id?: string
          id?: string
          property_id: number
          sort_order: number
          title: string
          title_i18n?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          host_id?: string
          id?: string
          property_id?: number
          sort_order?: number
          title?: string
          title_i18n?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_modules_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_modules_host_id_property_id_fkey"
            columns: ["host_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
      closing_marks: {
        Row: {
          host_id: string
          id: number
          marked_at: string
          marked_by: string
          person_id: string
          problem_id: string | null
          task_id: string | null
        }
        Insert: {
          host_id: string
          id?: never
          marked_at?: string
          marked_by: string
          person_id: string
          problem_id?: string | null
          task_id?: string | null
        }
        Update: {
          host_id?: string
          id?: never
          marked_at?: string
          marked_by?: string
          person_id?: string
          problem_id?: string | null
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "closing_marks_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closing_marks_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closing_marks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "closing_marks_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_signals: {
        Row: {
          analysed_at: string | null
          analysed_version: string | null
          analysis_attempts: number
          analysis_error: string | null
          arrival_date: string | null
          category_comments: Json | null
          category_ratings: Json
          channel: Database["public"]["Enums"]["signal_channel"]
          conversation_key: string | null
          created_at: string
          departure_date: string | null
          external_id: string | null
          external_key: string
          external_listing_id: string
          external_reservation_id: string | null
          external_unit_id: string | null
          external_updated_at: string | null
          has_host_reply: boolean
          has_private_text: boolean
          has_public_text: boolean
          host_id: string
          id: string
          is_hidden: boolean
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          language: string | null
          private_text: string | null
          property_id: number | null
          provider: Database["public"]["Enums"]["signal_provider"]
          public_text: string | null
          rating: number | null
          reservation_id: number | null
          room_id: number | null
          rules_version: string | null
          stay_after_notice: boolean | null
          stay_exact: boolean
          stay_phase: string | null
          submitted_at: string
          text_purge_after: string | null
          text_truncated: boolean
          updated_at: string
        }
        Insert: {
          analysed_at?: string | null
          analysed_version?: string | null
          analysis_attempts?: number
          analysis_error?: string | null
          arrival_date?: string | null
          category_comments?: Json | null
          category_ratings?: Json
          channel: Database["public"]["Enums"]["signal_channel"]
          conversation_key?: string | null
          created_at?: string
          departure_date?: string | null
          external_id?: string | null
          external_key: string
          external_listing_id: string
          external_reservation_id?: string | null
          external_unit_id?: string | null
          external_updated_at?: string | null
          has_host_reply?: boolean
          has_private_text?: boolean
          has_public_text?: boolean
          host_id: string
          id?: string
          is_hidden?: boolean
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          language?: string | null
          private_text?: string | null
          property_id?: number | null
          provider: Database["public"]["Enums"]["signal_provider"]
          public_text?: string | null
          rating?: number | null
          reservation_id?: number | null
          room_id?: number | null
          rules_version?: string | null
          stay_after_notice?: boolean | null
          stay_exact?: boolean
          stay_phase?: string | null
          submitted_at: string
          text_purge_after?: string | null
          text_truncated?: boolean
          updated_at?: string
        }
        Update: {
          analysed_at?: string | null
          analysed_version?: string | null
          analysis_attempts?: number
          analysis_error?: string | null
          arrival_date?: string | null
          category_comments?: Json | null
          category_ratings?: Json
          channel?: Database["public"]["Enums"]["signal_channel"]
          conversation_key?: string | null
          created_at?: string
          departure_date?: string | null
          external_id?: string | null
          external_key?: string
          external_listing_id?: string
          external_reservation_id?: string | null
          external_unit_id?: string | null
          external_updated_at?: string | null
          has_host_reply?: boolean
          has_private_text?: boolean
          has_public_text?: boolean
          host_id?: string
          id?: string
          is_hidden?: boolean
          kind?: Database["public"]["Enums"]["guest_signal_kind"]
          language?: string | null
          private_text?: string | null
          property_id?: number | null
          provider?: Database["public"]["Enums"]["signal_provider"]
          public_text?: string | null
          rating?: number | null
          reservation_id?: number | null
          room_id?: number | null
          rules_version?: string | null
          stay_after_notice?: boolean | null
          stay_exact?: boolean
          stay_phase?: string | null
          submitted_at?: string
          text_purge_after?: string | null
          text_truncated?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_signals_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_signals_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_signals_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_signals_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_signals_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_signals_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      hosts: {
        Row: {
          created_at: string
          default_language: Database["public"]["Enums"]["app_language"]
          gallery_allowed: boolean
          id: string
          kb_techs_read_all: boolean
          name: string
          parallel_start_allowed: boolean
          problem_report_mode: string
          property_cases_since: string | null
          quality_areas_on: string | null
          quality_city_groups: boolean
          quality_comments_on: boolean
          updated_at: string
          video_bitrate_kbps: number
          video_max_mb: number
          video_max_sec: number
        }
        Insert: {
          created_at?: string
          default_language?: Database["public"]["Enums"]["app_language"]
          gallery_allowed?: boolean
          id?: string
          kb_techs_read_all?: boolean
          name: string
          parallel_start_allowed?: boolean
          problem_report_mode?: string
          property_cases_since?: string | null
          quality_areas_on?: string | null
          quality_city_groups?: boolean
          quality_comments_on?: boolean
          updated_at?: string
          video_bitrate_kbps?: number
          video_max_mb?: number
          video_max_sec?: number
        }
        Update: {
          created_at?: string
          default_language?: Database["public"]["Enums"]["app_language"]
          gallery_allowed?: boolean
          id?: string
          kb_techs_read_all?: boolean
          name?: string
          parallel_start_allowed?: boolean
          problem_report_mode?: string
          property_cases_since?: string | null
          quality_areas_on?: string | null
          quality_city_groups?: boolean
          quality_comments_on?: boolean
          updated_at?: string
          video_bitrate_kbps?: number
          video_max_mb?: number
          video_max_sec?: number
        }
        Relationships: []
      }
      issue_facts: {
        Row: {
          channel: Database["public"]["Enums"]["signal_channel"] | null
          confidence: number | null
          conversation_key: string | null
          created_at: string
          detector: string
          finding_id: string | null
          history_slice: string | null
          host_id: string
          id: string
          layer: Database["public"]["Enums"]["issue_layer"]
          month: string
          origin: string
          problem_id: string | null
          property_id: number
          severity: Database["public"]["Enums"]["problem_priority"]
          signal_id: string | null
          task_step_id: string | null
          theme: string
          week: string | null
        }
        Insert: {
          channel?: Database["public"]["Enums"]["signal_channel"] | null
          confidence?: number | null
          conversation_key?: string | null
          created_at?: string
          detector: string
          finding_id?: string | null
          history_slice?: string | null
          host_id: string
          id?: string
          layer: Database["public"]["Enums"]["issue_layer"]
          month: string
          origin: string
          problem_id?: string | null
          property_id: number
          severity?: Database["public"]["Enums"]["problem_priority"]
          signal_id?: string | null
          task_step_id?: string | null
          theme: string
          week?: string | null
        }
        Update: {
          channel?: Database["public"]["Enums"]["signal_channel"] | null
          confidence?: number | null
          conversation_key?: string | null
          created_at?: string
          detector?: string
          finding_id?: string | null
          history_slice?: string | null
          host_id?: string
          id?: string
          layer?: Database["public"]["Enums"]["issue_layer"]
          month?: string
          origin?: string
          problem_id?: string | null
          property_id?: number
          severity?: Database["public"]["Enums"]["problem_priority"]
          signal_id?: string | null
          task_step_id?: string | null
          theme?: string
          week?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "issue_facts_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "signal_findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "guest_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_task_step_id_fkey"
            columns: ["task_step_id"]
            isOneToOne: false
            referencedRelation: "task_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "issue_facts_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      issue_theme_words: {
        Row: {
          pattern: string
          rank: number
          theme: string
        }
        Insert: {
          pattern: string
          rank: number
          theme: string
        }
        Update: {
          pattern?: string
          rank?: number
          theme?: string
        }
        Relationships: [
          {
            foreignKeyName: "issue_theme_words_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      issue_themes: {
        Row: {
          code: string
          is_seasonal: boolean
          replaced_by: string | null
          sort_order: number
          theme_group: string
        }
        Insert: {
          code: string
          is_seasonal?: boolean
          replaced_by?: string | null
          sort_order: number
          theme_group: string
        }
        Update: {
          code?: string
          is_seasonal?: boolean
          replaced_by?: string | null
          sort_order?: number
          theme_group?: string
        }
        Relationships: [
          {
            foreignKeyName: "issue_themes_replaced_by_fkey"
            columns: ["replaced_by"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      kb_article_revisions: {
        Row: {
          article_id: string
          body: string
          created_at: string
          edited_by: string | null
          host_id: string
          language: Database["public"]["Enums"]["app_language"]
          rev: number
          title: string
          translations: Json
        }
        Insert: {
          article_id: string
          body: string
          created_at?: string
          edited_by?: string | null
          host_id: string
          language: Database["public"]["Enums"]["app_language"]
          rev: number
          title: string
          translations?: Json
        }
        Update: {
          article_id?: string
          body?: string
          created_at?: string
          edited_by?: string | null
          host_id?: string
          language?: Database["public"]["Enums"]["app_language"]
          rev?: number
          title?: string
          translations?: Json
        }
        Relationships: [
          {
            foreignKeyName: "kb_article_revisions_edited_by_fkey"
            columns: ["edited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_article_revisions_host_id_article_id_fkey"
            columns: ["host_id", "article_id"]
            isOneToOne: false
            referencedRelation: "kb_articles"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
      kb_article_targets: {
        Row: {
          article_id: string
          host_id: string
          property_id: number
        }
        Insert: {
          article_id: string
          host_id: string
          property_id: number
        }
        Update: {
          article_id?: string
          host_id?: string
          property_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "kb_article_targets_host_id_article_id_fkey"
            columns: ["host_id", "article_id"]
            isOneToOne: false
            referencedRelation: "kb_articles"
            referencedColumns: ["host_id", "id"]
          },
          {
            foreignKeyName: "kb_article_targets_host_id_property_id_fkey"
            columns: ["host_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
      kb_article_translations: {
        Row: {
          article_id: string
          body: string
          host_id: string
          language: Database["public"]["Enums"]["app_language"]
          title: string
          updated_at: string
        }
        Insert: {
          article_id: string
          body?: string
          host_id: string
          language: Database["public"]["Enums"]["app_language"]
          title: string
          updated_at?: string
        }
        Update: {
          article_id?: string
          body?: string
          host_id?: string
          language?: Database["public"]["Enums"]["app_language"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_article_translations_host_id_article_id_fkey"
            columns: ["host_id", "article_id"]
            isOneToOne: false
            referencedRelation: "kb_articles"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
      kb_articles: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          host_id: string
          id: string
          language: Database["public"]["Enums"]["app_language"]
          published_at: string | null
          rev: number
          rev_stamp: string | null
          scope: Database["public"]["Enums"]["kb_scope"]
          status: Database["public"]["Enums"]["kb_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          body?: string
          created_at?: string
          created_by?: string | null
          host_id: string
          id: string
          language: Database["public"]["Enums"]["app_language"]
          published_at?: string | null
          rev?: number
          rev_stamp?: string | null
          scope: Database["public"]["Enums"]["kb_scope"]
          status?: Database["public"]["Enums"]["kb_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          host_id?: string
          id?: string
          language?: Database["public"]["Enums"]["app_language"]
          published_at?: string | null
          rev?: number
          rev_stamp?: string | null
          scope?: Database["public"]["Enums"]["kb_scope"]
          status?: Database["public"]["Enums"]["kb_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_articles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_articles_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_articles_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_board_cards: {
        Row: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          archived_by?: string | null
          assignee_id?: string | null
          board_id: string
          color?: string | null
          column_id: string
          column_key?: string
          created_at?: string
          created_by: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          due_on?: string | null
          host_id: string
          id: string
          moved_at?: string
          property_id?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          archived_by?: string | null
          assignee_id?: string | null
          board_id?: string
          color?: string | null
          column_id?: string
          column_key?: string
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          deleted_by?: string | null
          description?: string
          due_on?: string | null
          host_id?: string
          id?: string
          moved_at?: string
          property_id?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_board_cards_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "manager_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "manager_board_columns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_cards_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_board_columns: {
        Row: {
          board_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          host_id: string
          id: string
          is_done: boolean
          legacy_key: string
          position: number
          preset: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          board_id: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          host_id: string
          id: string
          is_done?: boolean
          legacy_key: string
          position: number
          preset?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          board_id?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          host_id?: string
          id?: string
          is_done?: boolean
          legacy_key?: string
          position?: number
          preset?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_board_columns_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "manager_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_columns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_columns_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_columns_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_board_entries: {
        Row: {
          author_id: string | null
          body: string | null
          card_id: string
          created_at: string
          edited_at: string | null
          facts: Json
          host_id: string
          id: string
          kind: string
        }
        Insert: {
          author_id?: string | null
          body?: string | null
          card_id: string
          created_at?: string
          edited_at?: string | null
          facts?: Json
          host_id: string
          id: string
          kind: string
        }
        Update: {
          author_id?: string | null
          body?: string | null
          card_id?: string
          created_at?: string
          edited_at?: string | null
          facts?: Json
          host_id?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_board_entries_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_entries_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "manager_board_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_entries_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_board_steps: {
        Row: {
          body: string
          card_id: string
          created_at: string
          created_by: string
          done_at: string | null
          done_by: string | null
          host_id: string
          id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          body: string
          card_id: string
          created_at?: string
          created_by: string
          done_at?: string | null
          done_by?: string | null
          host_id: string
          id: string
          sort_order: number
          updated_at?: string
        }
        Update: {
          body?: string
          card_id?: string
          created_at?: string
          created_by?: string
          done_at?: string | null
          done_by?: string | null
          host_id?: string
          id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_board_steps_card_id_fkey"
            columns: ["card_id"]
            isOneToOne: false
            referencedRelation: "manager_board_cards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_steps_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_steps_done_by_fkey"
            columns: ["done_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_steps_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_board_transfers: {
        Row: {
          board_id: string
          by_id: string | null
          created_at: string
          from_id: string | null
          host_id: string
          id: string
          to_id: string | null
        }
        Insert: {
          board_id: string
          by_id?: string | null
          created_at?: string
          from_id?: string | null
          host_id: string
          id?: string
          to_id?: string | null
        }
        Update: {
          board_id?: string
          by_id?: string | null
          created_at?: string
          from_id?: string | null
          host_id?: string
          id?: string
          to_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "manager_board_transfers_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "manager_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_transfers_by_id_fkey"
            columns: ["by_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_transfers_from_id_fkey"
            columns: ["from_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_transfers_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_board_transfers_to_id_fkey"
            columns: ["to_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manager_boards: {
        Row: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          host_id: string
          id: string
          owner_id: string
          shared: boolean
          title: string
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          host_id: string
          id: string
          owner_id: string
          shared?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          archived_by?: string | null
          created_at?: string
          host_id?: string
          id?: string
          owner_id?: string
          shared?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_boards_archived_by_fkey"
            columns: ["archived_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_boards_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_boards_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      oauth_clients: {
        Row: {
          client_id: string
          client_name: string | null
          created_at: string
          ip_hash: string | null
          last_used_at: string | null
          redirect_uris: string[]
        }
        Insert: {
          client_id: string
          client_name?: string | null
          created_at?: string
          ip_hash?: string | null
          last_used_at?: string | null
          redirect_uris: string[]
        }
        Update: {
          client_id?: string
          client_name?: string | null
          created_at?: string
          ip_hash?: string | null
          last_used_at?: string | null
          redirect_uris?: string[]
        }
        Relationships: []
      }
      oauth_codes: {
        Row: {
          client_id: string
          client_name: string | null
          code_challenge: string
          code_digest: string
          created_at: string
          created_by: string
          expires_at: string
          host_id: string
          key_expires_at: string | null
          key_id: string | null
          name: string
          preset: string
          property_ids: number[] | null
          redirect_uri: string
          resource: string
          scopes: string[]
          used_at: string | null
        }
        Insert: {
          client_id: string
          client_name?: string | null
          code_challenge: string
          code_digest: string
          created_at?: string
          created_by: string
          expires_at: string
          host_id: string
          key_expires_at?: string | null
          key_id?: string | null
          name: string
          preset: string
          property_ids?: number[] | null
          redirect_uri: string
          resource: string
          scopes: string[]
          used_at?: string | null
        }
        Update: {
          client_id?: string
          client_name?: string | null
          code_challenge?: string
          code_digest?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          host_id?: string
          key_expires_at?: string | null
          key_id?: string | null
          name?: string
          preset?: string
          property_ids?: number[] | null
          redirect_uri?: string
          resource?: string
          scopes?: string[]
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "oauth_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oauth_codes_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oauth_codes_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      oauth_tokens: {
        Row: {
          created_at: string
          digest: string
          expires_at: string
          key_id: string
          kind: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          digest: string
          expires_at: string
          key_id: string
          kind: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          digest?: string
          expires_at?: string
          key_id?: string
          kind?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "oauth_tokens_key_id_fkey"
            columns: ["key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_additions: {
        Row: {
          author_id: string | null
          author_name: string | null
          created_at: string
          host_id: string
          id: string
          message_id: string | null
          problem_id: string
          published_at: string | null
          stage: string | null
        }
        Insert: {
          author_id?: string | null
          author_name?: string | null
          created_at?: string
          host_id: string
          id: string
          message_id?: string | null
          problem_id: string
          published_at?: string | null
          stage?: string | null
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          created_at?: string
          host_id?: string
          id?: string
          message_id?: string | null
          problem_id?: string
          published_at?: string | null
          stage?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "problem_additions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_additions_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_additions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_additions_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_categories: {
        Row: {
          archived_at: string | null
          created_at: string
          critical: boolean
          host_id: string
          id: string
          name: string
          name_i18n: Json
          not_quality: boolean
          priority: Database["public"]["Enums"]["problem_priority"]
          sort_order: number
          synonyms: string[]
          theme: string | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          critical?: boolean
          host_id?: string
          id?: string
          name: string
          name_i18n?: Json
          not_quality?: boolean
          priority: Database["public"]["Enums"]["problem_priority"]
          sort_order?: number
          synonyms?: string[]
          theme?: string | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          critical?: boolean
          host_id?: string
          id?: string
          name?: string
          name_i18n?: Json
          not_quality?: boolean
          priority?: Database["public"]["Enums"]["problem_priority"]
          sort_order?: number
          synonyms?: string[]
          theme?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_categories_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_categories_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      problem_events: {
        Row: {
          actor_id: string | null
          created_at: string
          host_id: string
          id: number
          kind: Database["public"]["Enums"]["problem_event_kind"]
          params: Json
          problem_id: string
          task_id: string | null
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          host_id: string
          id?: never
          kind: Database["public"]["Enums"]["problem_event_kind"]
          params?: Json
          problem_id: string
          task_id?: string | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          host_id?: string
          id?: never
          kind?: Database["public"]["Enums"]["problem_event_kind"]
          params?: Json
          problem_id?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "problem_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_events_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_events_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_events_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_events_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_themes: {
        Row: {
          detector: string
          problem_id: string
          source: string
          theme: string
          updated_at: string
        }
        Insert: {
          detector: string
          problem_id: string
          source: string
          theme: string
          updated_at?: string
        }
        Update: {
          detector?: string
          problem_id?: string
          source?: string
          theme?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_themes_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: true
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problem_themes_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      problems: {
        Row: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          category_id?: string | null
          closed_at?: string | null
          closed_by?: string | null
          closed_cause?: string | null
          closed_how?: string | null
          completed_by?: string | null
          completed_by_source?: string | null
          created_at?: string
          critical?: boolean
          description?: string | null
          due_on?: string | null
          host_id?: string
          id: string
          priority?: Database["public"]["Enums"]["problem_priority"]
          property_id?: number | null
          reported_by?: string | null
          resolved_at?: string | null
          source?: Database["public"]["Enums"]["problem_source"]
          source_facts?: Json | null
          status?: Database["public"]["Enums"]["problem_status"]
          task_id?: string | null
          title: string
          title_i18n?: Json | null
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          cancel_reason?: string | null
          cancelled_at?: string | null
          category_id?: string | null
          closed_at?: string | null
          closed_by?: string | null
          closed_cause?: string | null
          closed_how?: string | null
          completed_by?: string | null
          completed_by_source?: string | null
          created_at?: string
          critical?: boolean
          description?: string | null
          due_on?: string | null
          host_id?: string
          id?: string
          priority?: Database["public"]["Enums"]["problem_priority"]
          property_id?: number | null
          reported_by?: string | null
          resolved_at?: string | null
          source?: Database["public"]["Enums"]["problem_source"]
          source_facts?: Json | null
          status?: Database["public"]["Enums"]["problem_status"]
          task_id?: string | null
          title?: string
          title_i18n?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "problems_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "problem_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problems_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problems_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problems_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problems_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problems_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "problems_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          host_id: string
          id: string
          is_active: boolean
          phone: string | null
          preferred_language: Database["public"]["Enums"]["app_language"] | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          host_id?: string
          id: string
          is_active?: boolean
          phone?: string | null
          preferred_language?:
            | Database["public"]["Enums"]["app_language"]
            | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          host_id?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          preferred_language?:
            | Database["public"]["Enums"]["app_language"]
            | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      properties: {
        Row: {
          address: string | null
          bathrooms: number | null
          bedrooms: number | null
          check_in_time: string | null
          check_out_time: string | null
          city: string | null
          cleaner_notes: string | null
          country_code: string | null
          created_at: string
          host_id: string
          hostaway_unit_id: number | null
          id: number
          max_guests: number | null
          name: string
          parent_id: number | null
          status: Database["public"]["Enums"]["property_status"]
          synced_at: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          city?: string | null
          cleaner_notes?: string | null
          country_code?: string | null
          created_at?: string
          host_id?: string
          hostaway_unit_id?: number | null
          id: number
          max_guests?: number | null
          name: string
          parent_id?: number | null
          status?: Database["public"]["Enums"]["property_status"]
          synced_at?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          bathrooms?: number | null
          bedrooms?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          city?: string | null
          cleaner_notes?: string | null
          country_code?: string | null
          created_at?: string
          host_id?: string
          hostaway_unit_id?: number | null
          id?: number
          max_guests?: number | null
          name?: string
          parent_id?: number | null
          status?: Database["public"]["Enums"]["property_status"]
          synced_at?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "properties_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_case_events: {
        Row: {
          actor_id: string | null
          at: string
          backfill: boolean
          case_id: string
          host_id: string
          id: number
          kind: Database["public"]["Enums"]["property_case_event_kind"]
          params: Json
          recorded_at: string
        }
        Insert: {
          actor_id?: string | null
          at: string
          backfill?: boolean
          case_id: string
          host_id: string
          id?: never
          kind: Database["public"]["Enums"]["property_case_event_kind"]
          params?: Json
          recorded_at?: string
        }
        Update: {
          actor_id?: string | null
          at?: string
          backfill?: boolean
          case_id?: string
          host_id?: string
          id?: never
          kind?: Database["public"]["Enums"]["property_case_event_kind"]
          params?: Json
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_case_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "property_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_events_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      property_case_links: {
        Row: {
          case_id: string
          caused_return: boolean
          excluded: boolean
          host_id: string
          id: number
          is_signal: boolean
          is_work: boolean
          issue_fact_id: string | null
          link_source: string
          linked_at: string
          linked_by: string | null
          plan_step_id: string | null
          problem_id: string | null
          signal_id: string | null
          signal_on: string | null
          task_step_id: string | null
          unit_kind: string
        }
        Insert: {
          case_id: string
          caused_return?: boolean
          excluded?: boolean
          host_id: string
          id?: never
          is_signal: boolean
          is_work: boolean
          issue_fact_id?: string | null
          link_source: string
          linked_at?: string
          linked_by?: string | null
          plan_step_id?: string | null
          problem_id?: string | null
          signal_id?: string | null
          signal_on?: string | null
          task_step_id?: string | null
          unit_kind: string
        }
        Update: {
          case_id?: string
          caused_return?: boolean
          excluded?: boolean
          host_id?: string
          id?: never
          is_signal?: boolean
          is_work?: boolean
          issue_fact_id?: string | null
          link_source?: string
          linked_at?: string
          linked_by?: string | null
          plan_step_id?: string | null
          problem_id?: string | null
          signal_id?: string | null
          signal_on?: string | null
          task_step_id?: string | null
          unit_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_case_links_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "property_cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_issue_fact_id_fkey"
            columns: ["issue_fact_id"]
            isOneToOne: false
            referencedRelation: "issue_facts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_linked_by_fkey"
            columns: ["linked_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_plan_step_id_fkey"
            columns: ["plan_step_id"]
            isOneToOne: false
            referencedRelation: "resolution_plan_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "guest_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_case_links_task_step_id_fkey"
            columns: ["task_step_id"]
            isOneToOne: false
            referencedRelation: "task_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      property_cases: {
        Row: {
          area: Database["public"]["Enums"]["property_case_area"]
          backfill: boolean
          category_id: string | null
          created_at: string
          critical: boolean
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          decision_reason:
            | Database["public"]["Enums"]["property_case_reason"]
            | null
          evaluated_at: string
          family_id: number
          first_action_at: string | null
          first_signal_on: string
          fix_evidence: string | null
          fixed_at: string | null
          host_id: string
          id: string
          is_current: boolean
          last_returned_at: string | null
          office_note: string | null
          opened_at: string
          opened_by_rule: string
          owner_id: string | null
          resolved_at: string | null
          resolved_note: string | null
          returns: number
          review_on: string | null
          seasonal: boolean
          severity: Database["public"]["Enums"]["problem_priority"]
          state: Database["public"]["Enums"]["property_case_state"]
          theme: string | null
          updated_at: string
          watch_days: number | null
          watch_extended: boolean
          watch_stays_needed: number | null
          watch_stays_seen: number
          watch_until: string | null
        }
        Insert: {
          area: Database["public"]["Enums"]["property_case_area"]
          backfill?: boolean
          category_id?: string | null
          created_at?: string
          critical?: boolean
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          decision_reason?:
            | Database["public"]["Enums"]["property_case_reason"]
            | null
          evaluated_at: string
          family_id: number
          first_action_at?: string | null
          first_signal_on: string
          fix_evidence?: string | null
          fixed_at?: string | null
          host_id: string
          id?: string
          is_current?: boolean
          last_returned_at?: string | null
          office_note?: string | null
          opened_at: string
          opened_by_rule: string
          owner_id?: string | null
          resolved_at?: string | null
          resolved_note?: string | null
          returns?: number
          review_on?: string | null
          seasonal?: boolean
          severity?: Database["public"]["Enums"]["problem_priority"]
          state?: Database["public"]["Enums"]["property_case_state"]
          theme?: string | null
          updated_at?: string
          watch_days?: number | null
          watch_extended?: boolean
          watch_stays_needed?: number | null
          watch_stays_seen?: number
          watch_until?: string | null
        }
        Update: {
          area?: Database["public"]["Enums"]["property_case_area"]
          backfill?: boolean
          category_id?: string | null
          created_at?: string
          critical?: boolean
          decided_at?: string | null
          decided_by?: string | null
          decision?: string | null
          decision_reason?:
            | Database["public"]["Enums"]["property_case_reason"]
            | null
          evaluated_at?: string
          family_id?: number
          first_action_at?: string | null
          first_signal_on?: string
          fix_evidence?: string | null
          fixed_at?: string | null
          host_id?: string
          id?: string
          is_current?: boolean
          last_returned_at?: string | null
          office_note?: string | null
          opened_at?: string
          opened_by_rule?: string
          owner_id?: string | null
          resolved_at?: string | null
          resolved_note?: string | null
          returns?: number
          review_on?: string | null
          seasonal?: boolean
          severity?: Database["public"]["Enums"]["problem_priority"]
          state?: Database["public"]["Enums"]["property_case_state"]
          theme?: string | null
          updated_at?: string
          watch_days?: number | null
          watch_extended?: boolean
          watch_stays_needed?: number | null
          watch_stays_seen?: number
          watch_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "property_cases_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "problem_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cases_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cases_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cases_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cases_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cases_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cases_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      property_cleaners: {
        Row: {
          cleaner_id: string
          created_at: string
          host_id: string
          mode: Database["public"]["Enums"]["assignment_mode"]
          priority: number
          property_id: number
          updated_at: string
        }
        Insert: {
          cleaner_id: string
          created_at?: string
          host_id?: string
          mode?: Database["public"]["Enums"]["assignment_mode"]
          priority?: number
          property_id: number
          updated_at?: string
        }
        Update: {
          cleaner_id?: string
          created_at?: string
          host_id?: string
          mode?: Database["public"]["Enums"]["assignment_mode"]
          priority?: number
          property_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_cleaners_cleaner_id_fkey"
            columns: ["cleaner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cleaners_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cleaners_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_cleaners_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_internal_notes: {
        Row: {
          host_id: string
          notes: string
          property_id: number
          updated_at: string
        }
        Insert: {
          host_id?: string
          notes: string
          property_id: number
          updated_at?: string
        }
        Update: {
          host_id?: string
          notes?: string
          property_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_internal_notes_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_internal_notes_host_id_property_id_fkey"
            columns: ["host_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
      property_month_stats: {
        Row: {
          channel: Database["public"]["Enums"]["signal_channel"]
          host_id: string
          month: string
          nights: number
          property_id: number
          stays: number
          updated_at: string
        }
        Insert: {
          channel: Database["public"]["Enums"]["signal_channel"]
          host_id: string
          month: string
          nights: number
          property_id: number
          stays: number
          updated_at?: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["signal_channel"]
          host_id?: string
          month?: string
          nights?: number
          property_id?: number
          stays?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_month_stats_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_month_stats_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_month_stats_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      push_preferences: {
        Row: {
          host_id: string
          muted: Database["public"]["Enums"]["push_kind"][]
          profile_id: string
          updated_at: string
        }
        Insert: {
          host_id: string
          muted?: Database["public"]["Enums"]["push_kind"][]
          profile_id: string
          updated_at?: string
        }
        Update: {
          host_id?: string
          muted?: Database["public"]["Enums"]["push_kind"][]
          profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_preferences_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_preferences_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          app_version: string | null
          created_at: string
          host_id: string
          language: Database["public"]["Enums"]["app_language"] | null
          platform: string
          profile_id: string
          token: string
          updated_at: string
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          host_id: string
          language?: Database["public"]["Enums"]["app_language"] | null
          platform: string
          profile_id: string
          token: string
          updated_at?: string
        }
        Update: {
          app_version?: string | null
          created_at?: string
          host_id?: string
          language?: Database["public"]["Enums"]["app_language"] | null
          platform?: string
          profile_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_tokens_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      quality_area_members: {
        Row: {
          basis: string
          computed_on: string
          episodes: number
          host_id: string
          property_id: number
          stays: number
          theme: string
          window_code: string
        }
        Insert: {
          basis: string
          computed_on: string
          episodes: number
          host_id: string
          property_id: number
          stays: number
          theme: string
          window_code: string
        }
        Update: {
          basis?: string
          computed_on?: string
          episodes?: number
          host_id?: string
          property_id?: number
          stays?: number
          theme?: string
          window_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "quality_area_members_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_area_members_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_area_members_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quality_area_members_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      reservation_units: {
        Row: {
          created_at: string
          host_id: string
          property_id: number
          reservation_id: number
        }
        Insert: {
          created_at?: string
          host_id?: string
          property_id: number
          reservation_id: number
        }
        Update: {
          created_at?: string
          host_id?: string
          property_id?: number
          reservation_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "reservation_units_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservation_units_host_id_property_id_fkey"
            columns: ["host_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["host_id", "id"]
          },
          {
            foreignKeyName: "reservation_units_host_id_reservation_id_fkey"
            columns: ["host_id", "reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
      reservations: {
        Row: {
          arrival_date: string
          channel_id: number | null
          check_in_time: string | null
          check_out_time: string | null
          created_at: string
          departure_date: string
          guest_name: string | null
          guests_count: number | null
          host_id: string
          id: number
          is_block: boolean
          property_id: number
          status: string
          synced_at: string | null
          total_price: number | null
          updated_at: string
        }
        Insert: {
          arrival_date: string
          channel_id?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          departure_date: string
          guest_name?: string | null
          guests_count?: number | null
          host_id?: string
          id: number
          is_block?: boolean
          property_id: number
          status: string
          synced_at?: string | null
          total_price?: number | null
          updated_at?: string
        }
        Update: {
          arrival_date?: string
          channel_id?: number | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          departure_date?: string
          guest_name?: string | null
          guests_count?: number | null
          host_id?: string
          id?: number
          is_block?: boolean
          property_id?: number
          status?: string
          synced_at?: string | null
          total_price?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      resolution_plan_steps: {
        Row: {
          assignee_id: string | null
          created_at: string
          critical: boolean
          decided_at: string | null
          decided_by: string | null
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["plan_step_kind"]
          launched_at: string | null
          linked_problem_id: string | null
          plan_id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          sort_order: number
          theme: string
          title: string
          title_i18n: Json
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          created_at?: string
          critical?: boolean
          decided_at?: string | null
          decided_by?: string | null
          description?: string | null
          due_on?: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["plan_step_kind"]
          launched_at?: string | null
          linked_problem_id?: string | null
          plan_id: string
          priority?: Database["public"]["Enums"]["problem_priority"]
          sort_order: number
          theme: string
          title: string
          title_i18n?: Json
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          created_at?: string
          critical?: boolean
          decided_at?: string | null
          decided_by?: string | null
          description?: string | null
          due_on?: string | null
          host_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["plan_step_kind"]
          launched_at?: string | null
          linked_problem_id?: string | null
          plan_id?: string
          priority?: Database["public"]["Enums"]["problem_priority"]
          sort_order?: number
          theme?: string
          title?: string
          title_i18n?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resolution_plan_steps_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plan_steps_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plan_steps_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plan_steps_linked_problem_id_fkey"
            columns: ["linked_problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plan_steps_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "resolution_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plan_steps_theme_fkey"
            columns: ["theme"]
            isOneToOne: false
            referencedRelation: "issue_themes"
            referencedColumns: ["code"]
          },
        ]
      }
      resolution_plans: {
        Row: {
          baseline: Json | null
          cancelled_at: string | null
          created_at: string
          created_by: string
          host_id: string
          id: string
          launched_at: string | null
          launched_by: string | null
          property_id: number
          rev: number
          status: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at: string
        }
        Insert: {
          baseline?: Json | null
          cancelled_at?: string | null
          created_at?: string
          created_by: string
          host_id: string
          id: string
          launched_at?: string | null
          launched_by?: string | null
          property_id: number
          rev?: number
          status?: Database["public"]["Enums"]["plan_status"]
          title: string
          updated_at?: string
        }
        Update: {
          baseline?: Json | null
          cancelled_at?: string | null
          created_at?: string
          created_by?: string
          host_id?: string
          id?: string
          launched_at?: string | null
          launched_by?: string | null
          property_id?: number
          rev?: number
          status?: Database["public"]["Enums"]["plan_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resolution_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plans_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plans_launched_by_fkey"
            columns: ["launched_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plans_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resolution_plans_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
      review_cleaning_links: {
        Row: {
          area: string
          candidates: number
          channel: Database["public"]["Enums"]["signal_channel"]
          family_id: number | null
          gap_days: number | null
          host_id: string
          keep_until: string
          link_kind: Database["public"]["Enums"]["review_cleaning_link_kind"]
          linked_at: string
          ratings: Json
          signal_id: string
          task_id: string | null
        }
        Insert: {
          area?: string
          candidates?: number
          channel: Database["public"]["Enums"]["signal_channel"]
          family_id?: number | null
          gap_days?: number | null
          host_id: string
          keep_until: string
          link_kind: Database["public"]["Enums"]["review_cleaning_link_kind"]
          linked_at?: string
          ratings?: Json
          signal_id: string
          task_id?: string | null
        }
        Update: {
          area?: string
          candidates?: number
          channel?: Database["public"]["Enums"]["signal_channel"]
          family_id?: number | null
          gap_days?: number | null
          host_id?: string
          keep_until?: string
          link_kind?: Database["public"]["Enums"]["review_cleaning_link_kind"]
          linked_at?: string
          ratings?: Json
          signal_id?: string
          task_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "review_cleaning_links_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_cleaning_links_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_cleaning_links_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_cleaning_links_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: true
            referencedRelation: "guest_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_cleaning_links_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_cleaning_links_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_feedback: {
        Row: {
          confidence: number | null
          decided_at: string
          decided_by: string | null
          detector: string
          finding_id: string | null
          host_id: string
          id: number
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_action: string | null
          provider: Database["public"]["Enums"]["signal_provider"]
          signal_kind: Database["public"]["Enums"]["guest_signal_kind"]
          subject: string
          verdict: Database["public"]["Enums"]["signal_verdict"]
        }
        Insert: {
          confidence?: number | null
          decided_at?: string
          decided_by?: string | null
          detector: string
          finding_id?: string | null
          host_id: string
          id?: never
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_action?: string | null
          provider: Database["public"]["Enums"]["signal_provider"]
          signal_kind: Database["public"]["Enums"]["guest_signal_kind"]
          subject: string
          verdict: Database["public"]["Enums"]["signal_verdict"]
        }
        Update: {
          confidence?: number | null
          decided_at?: string
          decided_by?: string | null
          detector?: string
          finding_id?: string | null
          host_id?: string
          id?: never
          kind?: Database["public"]["Enums"]["signal_finding_kind"]
          problem_action?: string | null
          provider?: Database["public"]["Enums"]["signal_provider"]
          signal_kind?: Database["public"]["Enums"]["guest_signal_kind"]
          subject?: string
          verdict?: Database["public"]["Enums"]["signal_verdict"]
        }
        Relationships: [
          {
            foreignKeyName: "signal_feedback_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_feedback_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "signal_findings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_feedback_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_findings: {
        Row: {
          confidence: number | null
          conversation_link_ends: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_mode: string | null
          detector: string
          evidence: string | null
          evidence_source: string | null
          external_conversation_id: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id: string | null
          property_id: number | null
          reject_reason:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id: string
          status: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant: string
          subject: string
          summary: string
          summary_i18n: Json
          task_link_ends: string | null
          updated_at: string
          urgency: Database["public"]["Enums"]["problem_priority"]
        }
        Insert: {
          confidence?: number | null
          conversation_link_ends?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_mode?: string | null
          detector: string
          evidence?: string | null
          evidence_source?: string | null
          external_conversation_id?: string | null
          host_id: string
          id?: string
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id?: string | null
          property_id?: number | null
          reject_reason?:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id: string
          status?: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant?: string
          subject: string
          summary: string
          summary_i18n: Json
          task_link_ends?: string | null
          updated_at?: string
          urgency?: Database["public"]["Enums"]["problem_priority"]
        }
        Update: {
          confidence?: number | null
          conversation_link_ends?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decided_mode?: string | null
          detector?: string
          evidence?: string | null
          evidence_source?: string | null
          external_conversation_id?: string | null
          host_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id?: string | null
          property_id?: number | null
          reject_reason?:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id?: string
          status?: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant?: string
          subject?: string
          summary?: string
          summary_i18n?: Json
          task_link_ends?: string | null
          updated_at?: string
          urgency?: Database["public"]["Enums"]["problem_priority"]
        }
        Relationships: [
          {
            foreignKeyName: "signal_findings_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_findings_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_findings_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_findings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_findings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_findings_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "guest_signals"
            referencedColumns: ["id"]
          },
        ]
      }
      signal_settings: {
        Row: {
          auto_kinds: string[]
          daily_auto_cap: number
          daily_model_cap: number
          history_budget_micro_usd: number
          history_daily_cap: number
          history_depth_months: number
          history_enabled: boolean
          history_follow: boolean
          history_include_private: boolean
          host_id: string
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          message_daily_budget_micro_usd: number
          message_month_budget_micro_usd: number
          messages_enabled: boolean
          messages_enabled_at: string | null
          min_confidence: number
          model_enabled: boolean
          model_since: string | null
          notice_published_at: string | null
          sync_enabled: boolean
          tasks_enabled: boolean
          texts_enabled: boolean
          texts_enabled_at: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          auto_kinds?: string[]
          daily_auto_cap?: number
          daily_model_cap?: number
          history_budget_micro_usd?: number
          history_daily_cap?: number
          history_depth_months?: number
          history_enabled?: boolean
          history_follow?: boolean
          history_include_private?: boolean
          host_id: string
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          message_daily_budget_micro_usd?: number
          message_month_budget_micro_usd?: number
          messages_enabled?: boolean
          messages_enabled_at?: string | null
          min_confidence?: number
          model_enabled?: boolean
          model_since?: string | null
          notice_published_at?: string | null
          sync_enabled?: boolean
          tasks_enabled?: boolean
          texts_enabled?: boolean
          texts_enabled_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_kinds?: string[]
          daily_auto_cap?: number
          daily_model_cap?: number
          history_budget_micro_usd?: number
          history_daily_cap?: number
          history_depth_months?: number
          history_enabled?: boolean
          history_follow?: boolean
          history_include_private?: boolean
          host_id?: string
          kind?: Database["public"]["Enums"]["guest_signal_kind"]
          message_daily_budget_micro_usd?: number
          message_month_budget_micro_usd?: number
          messages_enabled?: boolean
          messages_enabled_at?: string | null
          min_confidence?: number
          model_enabled?: boolean
          model_since?: string | null
          notice_published_at?: string | null
          sync_enabled?: boolean
          tasks_enabled?: boolean
          texts_enabled?: boolean
          texts_enabled_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "signal_settings_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "signal_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      supply_catalog_items: {
        Row: {
          archived_at: string | null
          created_at: string
          host_id: string
          id: string
          name: string
          name_i18n: Json
          sort_order: number
          unit: Database["public"]["Enums"]["supply_unit"]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          host_id?: string
          id?: string
          name: string
          name_i18n?: Json
          sort_order?: number
          unit?: Database["public"]["Enums"]["supply_unit"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          host_id?: string
          id?: string
          name?: string
          name_i18n?: Json
          sort_order?: number
          unit?: Database["public"]["Enums"]["supply_unit"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supply_catalog_items_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
        ]
      }
      supply_request_items: {
        Row: {
          catalog_item_id: string | null
          comment: string | null
          host_id: string
          id: string
          name: string
          quantity: number
          request_id: string
          sort_order: number
          unit: Database["public"]["Enums"]["supply_unit"]
        }
        Insert: {
          catalog_item_id?: string | null
          comment?: string | null
          host_id: string
          id?: string
          name: string
          quantity: number
          request_id: string
          sort_order: number
          unit?: Database["public"]["Enums"]["supply_unit"]
        }
        Update: {
          catalog_item_id?: string | null
          comment?: string | null
          host_id?: string
          id?: string
          name?: string
          quantity?: number
          request_id?: string
          sort_order?: number
          unit?: Database["public"]["Enums"]["supply_unit"]
        }
        Relationships: [
          {
            foreignKeyName: "supply_request_items_catalog_item_id_fkey"
            columns: ["catalog_item_id"]
            isOneToOne: false
            referencedRelation: "supply_catalog_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_request_items_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_request_items_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "supply_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      supply_requests: {
        Row: {
          created_at: string
          fulfilled_at: string | null
          host_id: string
          id: string
          needed_by: string | null
          note: string | null
          priority: Database["public"]["Enums"]["supply_priority"]
          property_id: number | null
          reject_reason: string | null
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["supply_request_status"]
          task_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          fulfilled_at?: string | null
          host_id?: string
          id: string
          needed_by?: string | null
          note?: string | null
          priority?: Database["public"]["Enums"]["supply_priority"]
          property_id?: number | null
          reject_reason?: string | null
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["supply_request_status"]
          task_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          fulfilled_at?: string | null
          host_id?: string
          id?: string
          needed_by?: string | null
          note?: string | null
          priority?: Database["public"]["Enums"]["supply_priority"]
          property_id?: number | null
          reject_reason?: string | null
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["supply_request_status"]
          task_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supply_requests_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supply_requests_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_closings: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          closer_source: string | null
          completed_by: string | null
          host_id: string
          marked_at: string | null
          marked_by: string | null
          task_id: string
          worker_source: string | null
        }
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          closed_cause?: string | null
          closed_how?: string | null
          closer_source?: string | null
          completed_by?: string | null
          host_id: string
          marked_at?: string | null
          marked_by?: string | null
          task_id: string
          worker_source?: string | null
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          closed_cause?: string | null
          closed_how?: string | null
          closer_source?: string | null
          completed_by?: string | null
          host_id?: string
          marked_at?: string | null
          marked_by?: string | null
          task_id?: string
          worker_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_closings_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_closings_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_closings_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: true
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_events: {
        Row: {
          actor_id: string | null
          at: string
          cause: string | null
          host_id: string
          id: number
          kind: Database["public"]["Enums"]["task_event_kind"]
          params: Json
          task_id: string
        }
        Insert: {
          actor_id?: string | null
          at?: string
          cause?: string | null
          host_id: string
          id?: never
          kind: Database["public"]["Enums"]["task_event_kind"]
          params?: Json
          task_id: string
        }
        Update: {
          actor_id?: string | null
          at?: string
          cause?: string | null
          host_id?: string
          id?: never
          kind?: Database["public"]["Enums"]["task_event_kind"]
          params?: Json
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_events_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_events_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_events_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_media: {
        Row: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        Insert: {
          addition_id?: string | null
          byte_size: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          device_taken_at?: string | null
          duration_sec?: number | null
          height?: number | null
          host_id: string
          id?: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id?: string | null
          mime_type: string
          problem_id?: string | null
          purged_at?: string | null
          source?: Database["public"]["Enums"]["media_source"]
          step_id?: string | null
          storage_path: string
          task_id?: string | null
          uploaded_at?: string | null
          width?: number | null
        }
        Update: {
          addition_id?: string | null
          byte_size?: number
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          device_taken_at?: string | null
          duration_sec?: number | null
          height?: number | null
          host_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["media_kind"]
          message_id?: string | null
          mime_type?: string
          problem_id?: string | null
          purged_at?: string | null
          source?: Database["public"]["Enums"]["media_source"]
          step_id?: string | null
          storage_path?: string
          task_id?: string | null
          uploaded_at?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "task_media_addition_id_fkey"
            columns: ["addition_id"]
            isOneToOne: false
            referencedRelation: "problem_additions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "task_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_media_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_off_notes: {
        Row: {
          at: string
          author_id: string | null
          host_id: string
          id: number
          kind: string
          reason: string
          task_id: string
        }
        Insert: {
          at?: string
          author_id?: string | null
          host_id: string
          id?: never
          kind: string
          reason: string
          task_id: string
        }
        Update: {
          at?: string
          author_id?: string | null
          host_id?: string
          id?: never
          kind?: string
          reason?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_off_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_off_notes_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_off_notes_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_off_notes_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_steps: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          config?: Json
          created_at?: string
          device_completed_at?: string | null
          host_id?: string
          id?: string
          instructions?: string | null
          instructions_i18n?: Json
          max_photos?: number | null
          max_video_sec?: number | null
          min_photos?: number | null
          payload?: Json
          required: boolean
          skip_reason?: string | null
          skipped_at?: string | null
          sort_order: number
          started_at?: string | null
          task_id: string
          template_step_id?: string | null
          title?: string | null
          title_i18n?: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at?: string
          waive_reason?: string | null
          waived_at?: string | null
          waived_by?: string | null
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          config?: Json
          created_at?: string
          device_completed_at?: string | null
          host_id?: string
          id?: string
          instructions?: string | null
          instructions_i18n?: Json
          max_photos?: number | null
          max_video_sec?: number | null
          min_photos?: number | null
          payload?: Json
          required?: boolean
          skip_reason?: string | null
          skipped_at?: string | null
          sort_order?: number
          started_at?: string | null
          task_id?: string
          template_step_id?: string | null
          title?: string | null
          title_i18n?: Json
          type?: Database["public"]["Enums"]["workflow_step_type"]
          updated_at?: string
          waive_reason?: string | null
          waived_at?: string | null
          waived_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "task_steps_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_steps_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_steps_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "expired_tasks_review"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_steps_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_steps_template_step_id_fkey"
            columns: ["template_step_id"]
            isOneToOne: false
            referencedRelation: "workflow_steps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "task_steps_waived_by_fkey"
            columns: ["waived_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        Insert: {
          assignee_id?: string | null
          cancel_departure?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          cancelled_closing?: Json | null
          cancelled_from?: Database["public"]["Enums"]["task_status"] | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_at?: string | null
          duration_override_min?: number | null
          guests_count?: number | null
          host_id?: string
          id?: string
          is_parallel?: boolean
          is_short_measurement?: boolean | null
          manual_time_lost_on?: string | null
          manual_time_on?: string | null
          measured_minutes?: number | null
          notes?: string | null
          pinned_arrival?: string | null
          pinned_departure?: string | null
          pinned_rooms?: number[] | null
          priority?: number
          problem_id?: string | null
          property_id: number
          release_kind?: string | null
          released_at?: string | null
          released_by?: string | null
          reservation_id?: number | null
          scheduled_date: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          time_from?: string | null
          time_to?: string | null
          title?: string | null
          title_i18n?: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at?: string
        }
        Update: {
          assignee_id?: string | null
          cancel_departure?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          cancelled_closing?: Json | null
          cancelled_from?: Database["public"]["Enums"]["task_status"] | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          due_at?: string | null
          duration_override_min?: number | null
          guests_count?: number | null
          host_id?: string
          id?: string
          is_parallel?: boolean
          is_short_measurement?: boolean | null
          manual_time_lost_on?: string | null
          manual_time_on?: string | null
          measured_minutes?: number | null
          notes?: string | null
          pinned_arrival?: string | null
          pinned_departure?: string | null
          pinned_rooms?: number[] | null
          priority?: number
          problem_id?: string | null
          property_id?: number
          release_kind?: string | null
          released_at?: string | null
          released_by?: string | null
          reservation_id?: number | null
          scheduled_date?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["task_status"]
          time_from?: string | null
          time_to?: string | null
          title?: string | null
          title_i18n?: Json
          type?: Database["public"]["Enums"]["task_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_problem_id_fkey"
            columns: ["problem_id"]
            isOneToOne: false
            referencedRelation: "problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_released_by_fkey"
            columns: ["released_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_steps: {
        Row: {
          applies_when: Json | null
          config: Json
          created_at: string
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          required: boolean
          sort_order: number
          template_id: string
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
        }
        Insert: {
          applies_when?: Json | null
          config?: Json
          created_at?: string
          host_id?: string
          id?: string
          instructions?: string | null
          instructions_i18n?: Json
          max_photos?: number | null
          max_video_sec?: number | null
          min_photos?: number | null
          required?: boolean
          sort_order: number
          template_id: string
          title?: string | null
          title_i18n?: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at?: string
        }
        Update: {
          applies_when?: Json | null
          config?: Json
          created_at?: string
          host_id?: string
          id?: string
          instructions?: string | null
          instructions_i18n?: Json
          max_photos?: number | null
          max_video_sec?: number | null
          min_photos?: number | null
          required?: boolean
          sort_order?: number
          template_id?: string
          title?: string | null
          title_i18n?: Json
          type?: Database["public"]["Enums"]["workflow_step_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workflow_steps_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_steps_host_id_template_id_fkey"
            columns: ["host_id", "template_id"]
            isOneToOne: false
            referencedRelation: "workflow_templates"
            referencedColumns: ["host_id", "id"]
          },
          {
            foreignKeyName: "workflow_steps_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "workflow_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_templates: {
        Row: {
          created_at: string
          enforce_order: boolean
          host_id: string
          id: string
          is_active: boolean
          name: string
          property_id: number | null
          scope: Database["public"]["Enums"]["workflow_scope"]
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          enforce_order?: boolean
          host_id?: string
          id?: string
          is_active?: boolean
          name: string
          property_id?: number | null
          scope: Database["public"]["Enums"]["workflow_scope"]
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          enforce_order?: boolean
          host_id?: string
          id?: string
          is_active?: boolean
          name?: string
          property_id?: number | null
          scope?: Database["public"]["Enums"]["workflow_scope"]
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "workflow_templates_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "hosts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_templates_host_id_property_id_fkey"
            columns: ["host_id", "property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["host_id", "id"]
          },
        ]
      }
    }
    Views: {
      expired_tasks_review: {
        Row: {
          assignee_id: string | null
          assignee_name: string | null
          due_at: string | null
          expired_at: string | null
          id: string | null
          parent_name: string | null
          priority: number | null
          property_id: number | null
          property_name: string | null
          reservation_id: number | null
          scheduled_date: string | null
          task_notes: string | null
          unit_id: number | null
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assignee_id_fkey"
            columns: ["assignee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_reservation_id_fkey"
            columns: ["reservation_id"]
            isOneToOne: false
            referencedRelation: "reservations"
            referencedColumns: ["id"]
          },
        ]
      }
      report_properties: {
        Row: {
          hostaway_unit_id: number | null
          id: number | null
          name: string | null
          parent_id: number | null
          parent_name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "properties_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "report_properties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_message_media: {
        Args: {
          p_byte_size: number
          p_device_taken_at?: string
          p_height?: number
          p_id: string
          p_message_id: string
          p_mime_type: string
          p_source?: Database["public"]["Enums"]["media_source"]
          p_width?: number
        }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_office_media: {
        Args: {
          p_addition_id: string
          p_byte_size: number
          p_device_taken_at?: string
          p_duration_sec?: number
          p_height?: number
          p_id: string
          p_kind: Database["public"]["Enums"]["media_kind"]
          p_mime_type: string
          p_problem_id: string
          p_source?: Database["public"]["Enums"]["media_source"]
          p_width?: number
        }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_problem_media: {
        Args: {
          p_byte_size: number
          p_device_taken_at?: string
          p_height?: number
          p_id: string
          p_mime_type: string
          p_problem_id: string
          p_source?: Database["public"]["Enums"]["media_source"]
          p_width?: number
        }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_signal_finding: {
        Args: {
          p_assignee_id?: string
          p_critical?: boolean
          p_description?: string
          p_kind: Database["public"]["Enums"]["signal_finding_kind"]
          p_priority?: Database["public"]["Enums"]["problem_priority"]
          p_scheduled_date?: string
          p_signal_id: string
          p_subject: string
          p_title: string
        }
        Returns: {
          confidence: number | null
          conversation_link_ends: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_mode: string | null
          detector: string
          evidence: string | null
          evidence_source: string | null
          external_conversation_id: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id: string | null
          property_id: number | null
          reject_reason:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id: string
          status: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant: string
          subject: string
          summary: string
          summary_i18n: Json
          task_link_ends: string | null
          updated_at: string
          urgency: Database["public"]["Enums"]["problem_priority"]
        }
        SetofOptions: {
          from: "*"
          to: "signal_findings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_task_media: {
        Args: {
          p_byte_size: number
          p_device_taken_at?: string
          p_duration_sec?: number
          p_height?: number
          p_id: string
          p_kind: Database["public"]["Enums"]["media_kind"]
          p_mime_type: string
          p_source?: Database["public"]["Enums"]["media_source"]
          p_step_id: string
          p_width?: number
        }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      analytics_checkout_rows: {
        Args: {
          p_from: string
          p_hide_archived: boolean
          p_host: string
          p_include_test: boolean
          p_property_ids: number[]
          p_to: string
        }
        Returns: {
          departure_date: string
          listing_id: number
          reservation_id: number
          rooms: number
        }[]
      }
      analytics_checkouts_by_property: {
        Args: {
          p_assignee_ids?: string[]
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_limit?: number
          p_offset?: number
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          available_nights: number
          checkouts: number
          listing_id: number
          listing_name: string
          occupancy: number
          occupied_nights: number
          rooms_released: number
          total_count: number
        }[]
      }
      analytics_cleaning_rows: {
        Args: {
          p_assignee_ids: string[]
          p_from: string
          p_hide_archived: boolean
          p_host: string
          p_include_test: boolean
          p_property_ids: number[]
          p_task_statuses: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          assignee_id: string
          completed_by: string
          done_day: string
          has_photo: boolean
          listing_id: number
          minutes: number
          scheduled_date: string
          status: Database["public"]["Enums"]["task_status"]
          task_id: string
          type: Database["public"]["Enums"]["task_type"]
        }[]
      }
      analytics_cleanings_by_cleaner: {
        Args: {
          p_assignee_ids?: string[]
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_limit?: number
          p_offset?: number
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          done: number
          done_midstay: number
          full_name: string
          listings: number
          minutes_avg: number
          minutes_median: number
          person_id: string
          photo_share: number
          planned: number
          total_count: number
        }[]
      }
      analytics_cleanings_by_property: {
        Args: {
          p_assignee_ids?: string[]
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_limit?: number
          p_offset?: number
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          cancelled: number
          done: number
          done_midstay: number
          expired: number
          listing_id: number
          listing_name: string
          minutes_avg: number
          minutes_median: number
          photo_share: number
          planned: number
          total_count: number
        }[]
      }
      analytics_guard: {
        Args: { p_from: string; p_to: string }
        Returns: string
      }
      analytics_is_test_listing: { Args: { p_id: number }; Returns: boolean }
      analytics_occupancy_rows: {
        Args: {
          p_from: string
          p_host: string
          p_include_test: boolean
          p_property_ids: number[]
          p_to: string
        }
        Returns: {
          available_nights: number
          listing_id: number
          occupied_nights: number
        }[]
      }
      analytics_problem_rows: {
        Args: {
          p_assignee_ids: string[]
          p_cancelled: boolean
          p_from: string
          p_hide_archived: boolean
          p_host: string
          p_include_test: boolean
          p_levels?: string[]
          p_priorities: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses: Database["public"]["Enums"]["problem_status"][]
          p_property_ids: number[]
          p_to: string
        }
        Returns: {
          archived_day: string
          cancelled_day: string
          created_day: string
          hours_to_resolve: number
          listing_id: number
          problem_id: string
          resolved_day: string
          status: Database["public"]["Enums"]["problem_status"]
          urgency: number
        }[]
      }
      analytics_problems_by_property: {
        Args: {
          p_assignee_ids?: string[]
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_limit?: number
          p_offset?: number
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          created: number
          hours_to_resolve_avg: number
          listing_id: number
          listing_name: string
          open_end: number
          resolved: number
          total_count: number
          urgency_avg: number
        }[]
      }
      analytics_problems_by_technician: {
        Args: {
          p_assignee_ids?: string[]
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_limit?: number
          p_offset?: number
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          full_name: string
          hours_to_resolve_avg: number
          person_id: string
          problems_resolved: number
          repairs_done: number
          repairs_open: number
          total_count: number
          work_minutes_avg: number
        }[]
      }
      analytics_series: {
        Args: {
          p_assignee_ids?: string[]
          p_bucket?: string
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: {
          bucket: string
          checkouts: number
          cleanings_done: number
          cleanings_planned: number
          problems_created: number
          problems_resolved: number
        }[]
      }
      analytics_summary: {
        Args: {
          p_assignee_ids?: string[]
          p_from: string
          p_hide_archived?: boolean
          p_include_test?: boolean
          p_levels?: string[]
          p_priorities?: Database["public"]["Enums"]["problem_priority"][]
          p_problem_statuses?: Database["public"]["Enums"]["problem_status"][]
          p_property_ids?: number[]
          p_task_statuses?: Database["public"]["Enums"]["task_status"][]
          p_to: string
        }
        Returns: Json
      }
      api_act_as: { Args: { p_profile: string }; Returns: undefined }
      api_allows_booking: {
        Args: {
          p_booking: Database["public"]["Tables"]["reservations"]["Row"]
          p_ctx: Database["public"]["CompositeTypes"]["api_context"]
        }
        Returns: boolean
      }
      api_allows_property: {
        Args: {
          p_ctx: Database["public"]["CompositeTypes"]["api_context"]
          p_property: number
        }
        Returns: boolean
      }
      api_authorize: {
        Args: { p_digest: string; p_scope: string }
        Returns: Database["public"]["CompositeTypes"]["api_context"]
        SetofOptions: {
          from: "*"
          to: "api_context"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      api_board_card_json: {
        Args: {
          p_card: Database["public"]["Tables"]["manager_board_cards"]["Row"]
        }
        Returns: Json
      }
      api_board_column_name: {
        Args: {
          p_column: Database["public"]["Tables"]["manager_board_columns"]["Row"]
        }
        Returns: string
      }
      api_board_json: {
        Args: { p_board: Database["public"]["Tables"]["manager_boards"]["Row"] }
        Returns: Json
      }
      api_board_visible: {
        Args: {
          p_board: Database["public"]["Tables"]["manager_boards"]["Row"]
          p_ctx: Database["public"]["CompositeTypes"]["api_context"]
        }
        Returns: boolean
      }
      api_booking_json: {
        Args: {
          p_allowed: number[]
          r: Database["public"]["Tables"]["reservations"]["Row"]
        }
        Returns: Json
      }
      api_channel: { Args: { p_channel_id: number }; Returns: string }
      api_check_key_fields: {
        Args: {
          p_host: string
          p_name: string
          p_preset: string
          p_property_ids: number[]
          p_scopes: string[]
        }
        Returns: undefined
      }
      api_cleaning_closing_json: {
        Args: {
          p_scopes: string[]
          t: Database["public"]["Tables"]["tasks"]["Row"]
        }
        Returns: Json
      }
      api_cleaning_json:
        | {
            Args: { t: Database["public"]["Tables"]["tasks"]["Row"] }
            Returns: Json
          }
        | {
            Args: {
              p_scopes: string[]
              t: Database["public"]["Tables"]["tasks"]["Row"]
            }
            Returns: Json
          }
      api_effective_scopes: {
        Args: { p_preset: string; p_scopes: string[] }
        Returns: string[]
      }
      api_gate: {
        Args: { p_channel?: string; p_digest: string; p_ip_hash: string }
        Returns: Json
      }
      api_hm: { Args: { p_at: string }; Returns: string }
      api_idempotency_claim: {
        Args: {
          p_hash: string
          p_idem_key: string
          p_key_id: string
          p_operation: string
        }
        Returns: Json
      }
      api_idempotency_store: {
        Args: {
          p_body: Json
          p_idem_key: string
          p_key_id: string
          p_status: number
        }
        Returns: Json
      }
      api_key_by_digest: {
        Args: { p_digest: string; p_oauth: boolean }
        Returns: {
          created_at: string
          created_by: string
          expires_at: string | null
          host_id: string
          id: string
          key_digest: string | null
          kind: string
          last_used_at: string | null
          name: string
          oauth_client_id: string | null
          oauth_client_name: string | null
          oauth_redirect_uri: string | null
          prefix: string | null
          preset: string
          property_ids: number[] | null
          revoked_at: string | null
          revoked_by: string | null
          scopes: string[]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "api_keys"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      api_key_fields_json: {
        Args: { k: Database["public"]["Tables"]["api_keys"]["Row"] }
        Returns: Json
      }
      api_key_public_json: {
        Args: { k: Database["public"]["Tables"]["api_keys"]["Row"] }
        Returns: Json
      }
      api_key_state: {
        Args: { p_key: Database["public"]["Tables"]["api_keys"]["Row"] }
        Returns: string
      }
      api_log_request: {
        Args: {
          p_duration_ms: number
          p_key_id: string
          p_method: string
          p_object_id?: string
          p_operation: string
          p_request_id?: string
          p_status: number
        }
        Returns: undefined
      }
      api_mask_codes: { Args: { p_text: string }; Returns: string }
      api_media_json: {
        Args: { m: Database["public"]["Tables"]["task_media"]["Row"] }
        Returns: Json
      }
      api_not_found: { Args: { p_what: string }; Returns: undefined }
      api_property_json: {
        Args: {
          p: Database["public"]["Tables"]["properties"]["Row"]
          p_scopes: string[]
        }
        Returns: Json
      }
      api_quality_case_detail_json: {
        Args: { p_case_id: string }
        Returns: Json
      }
      api_quality_case_json: { Args: { p_case_id: string }; Returns: Json }
      api_quality_case_of: {
        Args: {
          p_case_id: string
          p_ctx: Database["public"]["CompositeTypes"]["api_context"]
        }
        Returns: {
          area: Database["public"]["Enums"]["property_case_area"]
          backfill: boolean
          category_id: string | null
          created_at: string
          critical: boolean
          decided_at: string | null
          decided_by: string | null
          decision: string | null
          decision_reason:
            | Database["public"]["Enums"]["property_case_reason"]
            | null
          evaluated_at: string
          family_id: number
          first_action_at: string | null
          first_signal_on: string
          fix_evidence: string | null
          fixed_at: string | null
          host_id: string
          id: string
          is_current: boolean
          last_returned_at: string | null
          office_note: string | null
          opened_at: string
          opened_by_rule: string
          owner_id: string | null
          resolved_at: string | null
          resolved_note: string | null
          returns: number
          review_on: string | null
          seasonal: boolean
          severity: Database["public"]["Enums"]["problem_priority"]
          state: Database["public"]["Enums"]["property_case_state"]
          theme: string | null
          updated_at: string
          watch_days: number | null
          watch_extended: boolean
          watch_stays_needed: number | null
          watch_stays_seen: number
          watch_until: string | null
        }
        SetofOptions: {
          from: "*"
          to: "property_cases"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      api_quality_event_params: { Args: { p_params: Json }; Returns: Json }
      api_quality_place_json: { Args: { p_row: Json }; Returns: Json }
      api_quality_source_json: { Args: { p_row: Json }; Returns: Json }
      api_quality_theme_check: {
        Args: { p_field: string; p_theme: string }
        Returns: undefined
      }
      api_require: {
        Args: {
          p_ctx: Database["public"]["CompositeTypes"]["api_context"]
          p_scope: string
        }
        Returns: undefined
      }
      api_require_admin: { Args: never; Returns: string }
      api_safe_property_name: { Args: { p_name: string }; Returns: string }
      api_staff_json: {
        Args: {
          p_scopes: string[]
          pr: Database["public"]["Tables"]["profiles"]["Row"]
        }
        Returns: Json
      }
      api_task_guest_stay: {
        Args: { p: Database["public"]["Tables"]["problems"]["Row"] }
        Returns: Json
      }
      api_task_json:
        | {
            Args: { p: Database["public"]["Tables"]["problems"]["Row"] }
            Returns: Json
          }
        | {
            Args: {
              p: Database["public"]["Tables"]["problems"]["Row"]
              p_scopes: string[]
            }
            Returns: Json
          }
      api_task_person_json: {
        Args: { p_host: string; p_person: string; p_scopes: string[] }
        Returns: Json
      }
      api_ts: { Args: { p_at: string }; Returns: string }
      api_v1_assign_cleaning: {
        Args: {
          p_assignee_id: string
          p_cleaning_id: string
          p_digest: string
          p_idempotency_key: string
          p_request_hash: string
        }
        Returns: Json
      }
      api_v1_assign_task: {
        Args: {
          p_assignee_id: string
          p_digest: string
          p_idempotency_key: string
          p_request_hash: string
          p_scheduled_date?: string
          p_task_id: string
          p_time_from?: string
          p_time_to?: string
        }
        Returns: Json
      }
      api_v1_create_board_card: {
        Args: {
          p_board_id?: string
          p_board_title?: string
          p_color?: string
          p_column_id?: string
          p_column_name?: string
          p_description?: string
          p_digest: string
          p_due_on?: string
          p_idempotency_key: string
          p_property_id?: number
          p_request_hash: string
          p_steps?: Json
          p_title: string
        }
        Returns: Json
      }
      api_v1_create_case_task: {
        Args: {
          p_category_id?: string
          p_description?: string
          p_digest: string
          p_due_on?: string
          p_id: string
          p_idempotency_key: string
          p_priority?: string
          p_request_hash: string
          p_title: string
        }
        Returns: Json
      }
      api_v1_create_task: {
        Args: {
          p_assignee_id?: string
          p_description?: string
          p_digest: string
          p_idempotency_key: string
          p_priority?: string
          p_property_id?: number
          p_request_hash: string
          p_scheduled_date?: string
          p_time_from?: string
          p_time_to?: string
          p_title: string
        }
        Returns: Json
      }
      api_v1_decide_case: {
        Args: {
          p_action: string
          p_days?: number
          p_digest: string
          p_id: string
          p_idempotency_key: string
          p_reason?: string
          p_request_hash: string
          p_review_on?: string
        }
        Returns: Json
      }
      api_v1_get_booking: {
        Args: { p_digest: string; p_id: number }
        Returns: Json
      }
      api_v1_get_case: {
        Args: { p_digest: string; p_id: string }
        Returns: Json
      }
      api_v1_get_cleaning: {
        Args: { p_digest: string; p_id: string }
        Returns: Json
      }
      api_v1_get_me: { Args: { p_digest: string }; Returns: Json }
      api_v1_get_property: {
        Args: { p_digest: string; p_id: number }
        Returns: Json
      }
      api_v1_get_settings: { Args: { p_digest: string }; Returns: Json }
      api_v1_get_staff_member: {
        Args: { p_digest: string; p_id: string }
        Returns: Json
      }
      api_v1_get_task: {
        Args: { p_digest: string; p_id: string }
        Returns: Json
      }
      api_v1_link_case_task: {
        Args: {
          p_digest: string
          p_id: string
          p_idempotency_key: string
          p_request_hash: string
          p_task_id: string
        }
        Returns: Json
      }
      api_v1_list_board_cards: {
        Args: {
          p_after_created?: string
          p_after_id?: string
          p_assignee_id?: string
          p_board_id: string
          p_column_id?: string
          p_digest: string
          p_include_archived?: boolean
          p_limit?: number
          p_property_id?: number
          p_updated_since?: string
        }
        Returns: Json
      }
      api_v1_list_boards: {
        Args: {
          p_after_created?: string
          p_after_id?: string
          p_digest: string
          p_include_archived?: boolean
          p_limit?: number
          p_title?: string
        }
        Returns: Json
      }
      api_v1_list_bookings: {
        Args: {
          p_after_date?: string
          p_after_id?: number
          p_channel?: string[]
          p_date_from?: string
          p_date_to?: string
          p_digest: string
          p_limit?: number
          p_property_id?: number
          p_status?: string[]
          p_updated_since?: string
        }
        Returns: Json
      }
      api_v1_list_case_sources: {
        Args: {
          p_channel?: string[]
          p_digest: string
          p_id: string
          p_kind?: string[]
        }
        Returns: Json
      }
      api_v1_list_cases: {
        Args: {
          p_after_id?: string
          p_after_opened?: string
          p_area?: string
          p_digest: string
          p_include_closed?: boolean
          p_limit?: number
          p_property_id?: number
          p_state?: string[]
          p_stuck?: boolean
          p_theme?: string
        }
        Returns: Json
      }
      api_v1_list_cleaning_media: {
        Args: { p_cleaning_id: string; p_digest: string }
        Returns: Json
      }
      api_v1_list_cleanings: {
        Args: {
          p_after_date?: string
          p_after_id?: string
          p_assignee_id?: string
          p_date_from?: string
          p_date_to?: string
          p_digest: string
          p_limit?: number
          p_property_id?: number
          p_status?: string[]
          p_type?: string[]
          p_updated_since?: string
        }
        Returns: Json
      }
      api_v1_list_properties: {
        Args: {
          p_after_id?: number
          p_digest: string
          p_limit?: number
          p_parent_id?: number
          p_status?: string[]
          p_updated_since?: string
        }
        Returns: Json
      }
      api_v1_list_quality_sources: {
        Args: {
          p_after_id?: string
          p_after_on?: string
          p_channel?: string[]
          p_digest: string
          p_kind?: string[]
          p_limit?: number
          p_property_id?: number
          p_theme: string
          p_window?: string
        }
        Returns: Json
      }
      api_v1_list_quality_themes: {
        Args: { p_digest: string; p_property_id?: number; p_theme?: string }
        Returns: Json
      }
      api_v1_list_staff: {
        Args: {
          p_active?: boolean
          p_after_id?: string
          p_digest: string
          p_limit?: number
          p_role?: string[]
        }
        Returns: Json
      }
      api_v1_list_task_media: {
        Args: { p_digest: string; p_task_id: string }
        Returns: Json
      }
      api_v1_list_tasks: {
        Args: {
          p_after_created?: string
          p_after_id?: string
          p_assignee_id?: string
          p_created_from?: string
          p_created_to?: string
          p_digest: string
          p_include_archived?: boolean
          p_limit?: number
          p_priority?: string[]
          p_property_id?: number
          p_status?: string[]
          p_updated_since?: string
        }
        Returns: Json
      }
      api_v1_unlink_case_task: {
        Args: {
          p_digest: string
          p_id: string
          p_idempotency_key: string
          p_request_hash: string
          p_task_id: string
        }
        Returns: Json
      }
      apply_guest_message_reading: {
        Args: {
          p_conversation: Json
          p_counts?: Json
          p_detector: string
          p_host_id?: string
          p_labels: Json
          p_messages: Json
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_read_to: string
          p_run_id?: number
          p_spent_micro_usd?: number
        }
        Returns: Json
      }
      apply_signal_findings: {
        Args: {
          p_detector: string
          p_findings: Json
          p_language: string
          p_signal_id: string
        }
        Returns: Json
      }
      approve_signal_finding: {
        Args: {
          p_assignee_id?: string
          p_critical?: boolean
          p_description?: string
          p_finding_id: string
          p_link_problem_id?: string
          p_priority?: Database["public"]["Enums"]["problem_priority"]
          p_scheduled_date?: string
          p_title?: string
        }
        Returns: {
          confidence: number | null
          conversation_link_ends: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_mode: string | null
          detector: string
          evidence: string | null
          evidence_source: string | null
          external_conversation_id: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id: string | null
          property_id: number | null
          reject_reason:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id: string
          status: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant: string
          subject: string
          summary: string
          summary_i18n: Json
          task_link_ends: string | null
          updated_at: string
          urgency: Database["public"]["Enums"]["problem_priority"]
        }
        SetofOptions: {
          from: "*"
          to: "signal_findings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      archive_problem: {
        Args: { p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      archive_supply_catalog_item: {
        Args: { p_archived?: boolean; p_id: string }
        Returns: {
          archived_at: string | null
          created_at: string
          host_id: string
          id: string
          name: string
          name_i18n: Json
          sort_order: number
          unit: Database["public"]["Enums"]["supply_unit"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_catalog_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_problem: {
        Args: {
          p_assignee_id: string
          p_id: string
          p_scheduled_date?: string
          p_time_from?: string
          p_time_to?: string
        }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      auth_role: {
        Args: never
        Returns: Database["public"]["Enums"]["app_role"]
      }
      board_tab_ids_valid: { Args: { p_ids: string[] }; Returns: boolean }
      can_read_task_media: { Args: { p_path: string }; Returns: boolean }
      can_upload_task_media: { Args: { p_path: string }; Returns: boolean }
      cancel_cleaning: {
        Args: { p_reason?: string; p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_problem: {
        Args: { p_id: string; p_reason?: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      cancel_resolution_plan: {
        Args: { p_id: string; p_rev: number }
        Returns: Json
      }
      chat_body_max_length: { Args: never; Returns: number }
      chat_max_photos: { Args: never; Returns: number }
      chat_media_upload_window: { Args: never; Returns: string }
      chat_media_written_meanwhile: {
        Args: { p_id: string; p_message_id: string }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      chat_participates: {
        Args: {
          p_kind: Database["public"]["Enums"]["chat_thread_kind"]
          p_problem_id: string
          p_profile_id: string
          p_task_id: string
        }
        Returns: boolean
      }
      chat_participates_as: {
        Args: {
          p_kind: Database["public"]["Enums"]["chat_thread_kind"]
          p_person_id: string
          p_problem_id: string
          p_profile_id: string
          p_task_id: string
        }
        Returns: boolean
      }
      chat_unread_threads: {
        Args: { p_problem_ids?: string[]; p_task_ids?: string[] }
        Returns: {
          kind: Database["public"]["Enums"]["chat_thread_kind"]
          last_message_at: string
          problem_id: string
          profile_id: string
          task_id: string
          thread_id: string
        }[]
      }
      claim_guest_conversations: {
        Args: {
          p_host_id?: string
          p_limit: number
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: Json
      }
      claim_push_batch: { Args: { p_limit?: number }; Returns: Json }
      claim_push_receipts: { Args: { p_limit?: number }; Returns: Json }
      claim_webhook_events: {
        Args: { batch_size?: number; max_attempts?: number }
        Returns: Json
      }
      cleaning_turnover_on: {
        Args: {
          target_day: string
          target_property_id: number
          target_reservation_id: number
        }
        Returns: {
          due_at: string
          guests_count: number
          priority: number
          window_from: string
          window_to: string
        }[]
      }
      cleans_property: {
        Args: { target_property_id: number }
        Returns: boolean
      }
      cleans_property_as: {
        Args: { p_person_id: string; target_property_id: number }
        Returns: boolean
      }
      clear_cleaning_time: {
        Args: { p_expected_date?: string; p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      closing_people: {
        Args: { p: Database["public"]["Tables"]["problems"]["Row"] }
        Returns: Json
      }
      closing_worker_check: {
        Args: { p_host: string; p_person: string }
        Returns: undefined
      }
      collect_guest_message_events: {
        Args: {
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: number
      }
      complete_cleaning: {
        Args: { p_completed_by?: string; p_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_signal_history: {
        Args: {
          p_counts?: Json
          p_facts: Json
          p_run_id: number
          p_spent_micro_usd: number
        }
        Returns: Json
      }
      complete_task_step: {
        Args: {
          p_device_completed_at?: string
          p_payload?: Json
          p_step_id: string
        }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      confirm_task_media: {
        Args: { p_id: string }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      copy_property_checklist: {
        Args: { p_source_property_id: number; p_target_property_id: number }
        Returns: Json
      }
      create_api_key: {
        Args: {
          p_actor: string
          p_confirmation?: string
          p_digest: string
          p_expires_at?: string
          p_name: string
          p_prefix: string
          p_preset: string
          p_property_ids?: number[]
          p_scopes?: string[]
        }
        Returns: Json
      }
      create_property_case_task: {
        Args: {
          p_case_id: string
          p_category_id?: string
          p_critical?: boolean
          p_description?: string
          p_due_on?: string
          p_priority?: Database["public"]["Enums"]["problem_priority"]
          p_problem_id: string
          p_title: string
        }
        Returns: Json
      }
      create_signal_problem: {
        Args: {
          p_description?: string
          p_finding_id: string
          p_mode: string
          p_priority: Database["public"]["Enums"]["problem_priority"]
          p_title: string
          p_title_i18n: Json
        }
        Returns: string
      }
      current_host_id: { Args: never; Returns: string }
      cut_signal_stay_links: {
        Args: { p_signal_ids: string[] }
        Returns: number
      }
      decide_property_case: {
        Args: {
          p_action: string
          p_case_id: string
          p_days?: number
          p_note?: string
          p_reason?: Database["public"]["Enums"]["property_case_reason"]
          p_review_on?: string
        }
        Returns: Json
      }
      decide_signal_finding: {
        Args: { p_finding_id: string }
        Returns: Database["public"]["Enums"]["signal_finding_status"]
      }
      decline_cleaning: {
        Args: { p_reason?: string; p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      default_host_id: { Args: never; Returns: string }
      delete_archived_board: { Args: { p_id: string }; Returns: boolean }
      delete_archived_problem: { Args: { p_id: string }; Returns: boolean }
      delete_manager_board_column: {
        Args: { p_id: string; p_move_to?: string }
        Returns: undefined
      }
      delete_manager_comment: { Args: { p_id: string }; Returns: undefined }
      delete_manager_step: { Args: { p_id: string }; Returns: undefined }
      delete_resolution_plan: {
        Args: { p_id: string; p_rev: number }
        Returns: undefined
      }
      delete_shelved_board_card: { Args: { p_id: string }; Returns: boolean }
      delete_supply_request: { Args: { p_id: string }; Returns: boolean }
      duplicate_manager_card: {
        Args: { p_id: string; p_source_id: string; p_title: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      edit_problem_text: {
        Args: { p_description?: string; p_id: string; p_title: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      effective_cleaner_notes: {
        Args: { p: Database["public"]["Tables"]["properties"]["Row"] }
        Returns: string
      }
      enqueue_daily_digest: { Args: { p_at?: string }; Returns: number }
      erase_signal_texts: { Args: { p_signal_ids: string[] }; Returns: Json }
      expire_stale_tasks: { Args: never; Returns: Json }
      fail_guest_message_reading: {
        Args: {
          p_counts?: Json
          p_errors?: Json
          p_run_id: number
          p_spent_micro_usd: number
        }
        Returns: undefined
      }
      fail_signal_history: {
        Args: {
          p_counts?: Json
          p_errors?: Json
          p_run_id: number
          p_spent_micro_usd: number
        }
        Returns: undefined
      }
      finish_guest_conversation: {
        Args: {
          p_conversation_id: string
          p_error?: string
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_read_to: string
        }
        Returns: undefined
      }
      forget_push_token: {
        Args: { p_seen_at: string; p_token: string }
        Returns: undefined
      }
      generate_cleaning_tasks: {
        Args: { from_date: string; to_date: string }
        Returns: Json
      }
      guest_conversation_stay: {
        Args: {
          p_host_id?: string
          p_listing: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_reservation: string
          p_unit: string
        }
        Returns: Json
      }
      guest_message_failure_passes: {
        Args: { p_error: string }
        Returns: boolean
      }
      guest_message_place: {
        Args: {
          p_host_id: string
          p_listing: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: number
      }
      guest_message_state: {
        Args: {
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: Json
      }
      guest_message_target: {
        Args: {
          p_finding_id?: string
          p_problem_id?: string
          p_user_id: string
        }
        Returns: Json
      }
      guest_messages_shown: { Args: { p_host: string }; Returns: boolean }
      guest_stay_json: {
        Args: { p_signal: Database["public"]["Tables"]["guest_signals"]["Row"] }
        Returns: Json
      }
      hand_back_cleaning: {
        Args: { p_kind: string; p_reason: string; p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      head_tech_dispatching: { Args: never; Returns: boolean }
      head_tech_property_ids: { Args: never; Returns: number[] }
      ingest_guest_reviews: {
        Args: {
          p_counts?: Json
          p_errors?: Json
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_rows: Json
          p_watermark?: string
        }
        Returns: Json
      }
      interrupt_cleaning: {
        Args: { p_reason: string; p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      invoke_edge_function: { Args: { function_name: string }; Returns: number }
      is_active_user: { Args: never; Returns: boolean }
      is_full_manager: { Args: never; Returns: boolean }
      is_head_tech: { Args: never; Returns: boolean }
      is_localized_text: { Args: { p_value: Json }; Returns: boolean }
      is_manager: { Args: never; Returns: boolean }
      is_service_booking:
        | {
            Args: {
              booking: Database["public"]["Tables"]["reservations"]["Row"]
            }
            Returns: boolean
          }
        | { Args: { guest_name: string }; Returns: boolean }
      issue_theme_of_finding: {
        Args: {
          p_kind: Database["public"]["Enums"]["signal_finding_kind"]
          p_subject: string
        }
        Returns: string
      }
      issue_theme_of_text: { Args: { p_text: string }; Returns: string }
      issue_theme_refined: {
        Args: { p_theme: string; p_words: string }
        Returns: string
      }
      kb_article_for_writer: {
        Args: { p_id: string }
        Returns: {
          body: string
          created_at: string
          created_by: string | null
          host_id: string
          id: string
          language: Database["public"]["Enums"]["app_language"]
          published_at: string | null
          rev: number
          rev_stamp: string | null
          scope: Database["public"]["Enums"]["kb_scope"]
          status: Database["public"]["Enums"]["kb_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "kb_articles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      kb_assert_publishable: {
        Args: {
          p_body: string
          p_places: number
          p_scope: Database["public"]["Enums"]["kb_scope"]
        }
        Returns: undefined
      }
      kb_checked_translations: {
        Args: {
          p_language: Database["public"]["Enums"]["app_language"]
          p_translations: Json
        }
        Returns: Json
      }
      kb_reader_property_ids: { Args: never; Returns: number[] }
      kb_snapshot: { Args: { p_article: string }; Returns: undefined }
      kb_staff_article_ids: { Args: never; Returns: string[] }
      kb_tech_reads_all: { Args: never; Returns: boolean }
      kb_write_translations: {
        Args: { p_article: string; p_host: string; p_translations: Json }
        Returns: undefined
      }
      launch_resolution_plan: {
        Args: { p_id: string; p_rev: number }
        Returns: Json
      }
      link_property_case_problem: {
        Args: { p_case_id: string; p_link: boolean; p_problem_id: string }
        Returns: Json
      }
      link_review_cleaning: {
        Args: { p_reservation_id?: number; p_signal_id: string }
        Returns: Database["public"]["Enums"]["review_cleaning_link_kind"]
      }
      list_api_key_events: { Args: { p_key_id: string }; Returns: Json }
      list_api_keys: { Args: never; Returns: Json }
      lock_cleaning_for_time: {
        Args: { p_expected_date: string; p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      log_signal_run: {
        Args: {
          p_counts?: Json
          p_errors?: Json
          p_host_id?: string
          p_is_ok: boolean
          p_kind: Database["public"]["Enums"]["guest_signal_kind"]
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_stage: string
        }
        Returns: undefined
      }
      manager_board_column: { Args: { p_column: string }; Returns: string }
      manager_board_column_for: {
        Args: { p_board_id: string; p_key: string }
        Returns: string
      }
      manager_board_columns_readable: {
        Args: { p_board_id: string }
        Returns: boolean
      }
      manager_board_for_cards: {
        Args: { p_board_id: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          host_id: string
          id: string
          owner_id: string
          shared: boolean
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_boards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      manager_board_for_edit: {
        Args: { p_archived_ok: boolean; p_board_id: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          host_id: string
          id: string
          owner_id: string
          shared: boolean
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_boards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      manager_board_relabel: {
        Args: { p_board_id: string }
        Returns: undefined
      }
      manager_board_visible: { Args: { p_board_id: string }; Returns: boolean }
      manager_card_for_edit: {
        Args: { p_card_id: string; p_shelved_ok: boolean }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      manager_card_readable: {
        Args: { p_assignee_id: string; p_board_id: string }
        Returns: boolean
      }
      manager_column_for_edit: {
        Args: { p_column_id: string }
        Returns: {
          board_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          host_id: string
          id: string
          is_done: boolean
          legacy_key: string
          position: number
          preset: string | null
          title: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_columns"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      manager_step_card: {
        Args: { p_step_id: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_signal_analysis_failed: {
        Args: { p_error: string; p_signal_id: string }
        Returns: number
      }
      mark_signal_false_positive: {
        Args: { p_delete?: boolean; p_problem_id: string }
        Returns: {
          confidence: number | null
          conversation_link_ends: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_mode: string | null
          detector: string
          evidence: string | null
          evidence_source: string | null
          external_conversation_id: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id: string | null
          property_id: number | null
          reject_reason:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id: string
          status: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant: string
          subject: string
          summary: string
          summary_i18n: Json
          task_link_ends: string | null
          updated_at: string
          urgency: Database["public"]["Enums"]["problem_priority"]
        }
        SetofOptions: {
          from: "*"
          to: "signal_findings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_task_media_purged: { Args: { p_ids: string[] }; Returns: number }
      mark_thread_read: {
        Args: { p_thread_id: string; p_up_to?: string }
        Returns: {
          host_id: string
          last_read_at: string
          profile_id: string
          thread_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "chat_reads"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_webhook_events: {
        Args: { error_text?: string; event_ids: number[]; new_status: string }
        Returns: number
      }
      message_theme_finding: { Args: { p_theme: string }; Returns: string[] }
      move_manager_card: {
        Args: { p_column?: string; p_column_id?: string; p_id: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      name_cleaning_worker: {
        Args: { p_completed_by: string; p_id: string }
        Returns: {
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          closer_source: string | null
          completed_by: string | null
          host_id: string
          marked_at: string | null
          marked_by: string | null
          task_id: string
          worker_source: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_closings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      name_problem_worker: {
        Args: { p_completed_by: string; p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      oauth_authorize: {
        Args: {
          p_client_id: string
          p_client_name: string
          p_code_challenge: string
          p_expires_at?: string
          p_name: string
          p_preset: string
          p_property_ids?: number[]
          p_redirect_uri: string
          p_resource: string
          p_scopes?: string[]
        }
        Returns: Json
      }
      oauth_client: { Args: { p_client_id: string }; Returns: Json }
      oauth_end_connection: {
        Args: { p_key: string; p_reason: string }
        Returns: undefined
      }
      oauth_issue_tokens: {
        Args: {
          p_access_digest: string
          p_challenge: string
          p_client_id: string
          p_code_digest: string
          p_redirect_uri: string
          p_refresh_digest: string
          p_resource: string
        }
        Returns: Json
      }
      oauth_redirect_allowed: {
        Args: { p_redirect: string; p_registered: string[] }
        Returns: boolean
      }
      oauth_redirect_safe: { Args: { p_uri: string }; Returns: boolean }
      oauth_refresh_tokens: {
        Args: {
          p_access_digest: string
          p_client_id: string
          p_new_refresh_digest: string
          p_refresh_digest: string
        }
        Returns: Json
      }
      oauth_register_client: {
        Args: {
          p_client_name: string
          p_ip_hash?: string
          p_redirect_uris: string[]
        }
        Returns: Json
      }
      oauth_store_tokens: {
        Args: {
          p_access_digest: string
          p_key: Database["public"]["Tables"]["api_keys"]["Row"]
          p_refresh_digest: string
        }
        Returns: Json
      }
      open_cleanings_by_listing: {
        Args: never
        Returns: {
          cleanings: number
          property_id: number
        }[]
      }
      open_task_step: {
        Args: { p_step_id: string }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      open_thread: {
        Args: {
          p_problem_id?: string
          p_profile_id?: string
          p_task_id?: string
        }
        Returns: {
          created_at: string
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["chat_thread_kind"]
          last_author_id: string | null
          last_message_at: string | null
          message_count: number
          problem_id: string | null
          profile_id: string | null
          task_id: string | null
        }
        SetofOptions: {
          from: "*"
          to: "chat_threads"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      order_manager_board_columns: {
        Args: { p_board_id: string; p_ids: string[] }
        Returns: undefined
      }
      order_manager_steps: {
        Args: { p_card_id: string; p_ids: string[] }
        Returns: undefined
      }
      problem_addition_max_files: { Args: never; Returns: number }
      problem_category_for_report: {
        Args: { p_category_id: string }
        Returns: {
          archived_at: string | null
          created_at: string
          critical: boolean
          host_id: string
          id: string
          name: string
          name_i18n: Json
          not_quality: boolean
          priority: Database["public"]["Enums"]["problem_priority"]
          sort_order: number
          synonyms: string[]
          theme: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problem_categories"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      problem_closing_addition: {
        Args: {
          p_addition_id: string
          p_comment: string
          p_comment_id: string
          p_problem: Database["public"]["Tables"]["problems"]["Row"]
        }
        Returns: undefined
      }
      problem_description_max_length: { Args: never; Returns: number }
      problem_due_check: { Args: { p_due_on: string }; Returns: string }
      problem_for_dispatch: {
        Args: { p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      problem_for_manager: {
        Args: { p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      problem_guest_origin: { Args: { p_problem_id: string }; Returns: Json }
      problem_max_photos: { Args: never; Returns: number }
      problem_origin_signal: {
        Args: { p_problem_id: string }
        Returns: {
          analysed_at: string | null
          analysed_version: string | null
          analysis_attempts: number
          analysis_error: string | null
          arrival_date: string | null
          category_comments: Json | null
          category_ratings: Json
          channel: Database["public"]["Enums"]["signal_channel"]
          conversation_key: string | null
          created_at: string
          departure_date: string | null
          external_id: string | null
          external_key: string
          external_listing_id: string
          external_reservation_id: string | null
          external_unit_id: string | null
          external_updated_at: string | null
          has_host_reply: boolean
          has_private_text: boolean
          has_public_text: boolean
          host_id: string
          id: string
          is_hidden: boolean
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          language: string | null
          private_text: string | null
          property_id: number | null
          provider: Database["public"]["Enums"]["signal_provider"]
          public_text: string | null
          rating: number | null
          reservation_id: number | null
          room_id: number | null
          rules_version: string | null
          stay_after_notice: boolean | null
          stay_exact: boolean
          stay_phase: string | null
          submitted_at: string
          text_purge_after: string | null
          text_truncated: boolean
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "guest_signals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      problem_theme: { Args: { p_problem_id: string }; Returns: Json }
      problem_title_max_length: { Args: never; Returns: number }
      property_case_area: {
        Args: { p_theme: string }
        Returns: Database["public"]["Enums"]["property_case_area"]
      }
      property_case_area_aspects: {
        Args: { p_area: Database["public"]["Enums"]["property_case_area"] }
        Returns: string[]
      }
      property_case_day: { Args: { p_at: string }; Returns: string }
      property_case_detail: { Args: { p_case_id: string }; Returns: Json }
      property_case_event: {
        Args: {
          p_actor: string
          p_at: string
          p_backfill: boolean
          p_case_id: string
          p_kind: Database["public"]["Enums"]["property_case_event_kind"]
          p_params?: Json
        }
        Returns: undefined
      }
      property_case_guard: { Args: never; Returns: string }
      property_case_level: { Args: { p_case_id: string }; Returns: undefined }
      property_case_on_problem: {
        Args: { p_problem_id: string }
        Returns: undefined
      }
      property_case_on_step: { Args: { p_step_id: string }; Returns: undefined }
      property_case_problem_key: {
        Args: { p_problem_id: string }
        Returns: {
          category_id: string
          theme: string
        }[]
      }
      property_case_refresh: {
        Args: { p_at?: string; p_backfill?: boolean; p_case_id: string }
        Returns: Database["public"]["Enums"]["property_case_state"]
      }
      property_case_row: { Args: { p_case_id: string }; Returns: Json }
      property_case_rules: { Args: never; Returns: Json }
      property_case_same_item: {
        Args: { p_case_id: string; p_category: string; p_room: number }
        Returns: boolean
      }
      property_case_signal_days: {
        Args: { p_case_id: string }
        Returns: {
          on_day: string
          prec: string
          rank: number
        }[]
      }
      property_case_source_rows: {
        Args: { p_case_id: string }
        Returns: {
          on_day: string
          sort_id: string
          src: Json
        }[]
      }
      property_case_stays: {
        Args: { p_family: number; p_from: string; p_host: string; p_to: string }
        Returns: {
          departure: string
        }[]
      }
      property_case_stuck: { Args: { p_case_id: string }; Returns: Json }
      property_case_take: {
        Args: {
          p_backfill?: boolean
          p_category: string
          p_family: number
          p_from?: string
          p_host: string
          p_theme: string
        }
        Returns: string
      }
      property_case_units: {
        Args: {
          p_category: string
          p_family: number
          p_from: string
          p_host: string
          p_theme: string
        }
        Returns: {
          after_at: string
          after_day: string
          at: string
          category_id: string
          critical: boolean
          day: string
          is_signal: boolean
          issue_fact_id: string
          opens: boolean
          problem_id: string
          room_id: number
          severity: Database["public"]["Enums"]["problem_priority"]
          signal_id: string
          source: string
          strong: boolean
          task_step_id: string
          unit_kind: string
        }[]
      }
      property_case_watch_plan: {
        Args: {
          p_area: Database["public"]["Enums"]["property_case_area"]
          p_critical: boolean
          p_returned: boolean
          p_seasonal: boolean
          p_unconfirmed: boolean
        }
        Returns: {
          days: number
          stays: number
        }[]
      }
      property_case_work: {
        Args: { p_at: string; p_case_id: string; p_since: string }
        Returns: {
          closed_how: string
          done_at: string
          done_problem: string
          done_step: string
          evidence: string
          last_movement: string
          open_any: boolean
          open_assigned: boolean
          photos: number
        }[]
      }
      property_cases_of_place: {
        Args: { p_property_id: number }
        Returns: Json
      }
      property_cases_overview: { Args: never; Returns: Json }
      property_cases_start: { Args: { p_host?: string }; Returns: Json }
      property_cases_sweep: {
        Args: { p_backfill?: boolean; p_host?: string }
        Returns: Json
      }
      property_checklist_snapshot: {
        Args: { p_property_id: number }
        Returns: Json
      }
      property_id_for_unit: { Args: { p_unit_id: number }; Returns: number }
      property_maintenance_tasks: {
        Args: { p_limit: number; p_property_id: number }
        Returns: {
          assignee_name: string
          completed_at: string
          id: string
          problem_id: string
          property_id: number
          scheduled_date: string
          status: Database["public"]["Enums"]["task_status"]
          title: string
          unit_name: string
        }[]
      }
      property_open_cleanings: {
        Args: { p_property_id: number }
        Returns: number
      }
      property_problems: {
        Args: { p_limit: number; p_property_id: number }
        Returns: {
          created_at: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number
          resolved_at: string
          status: Database["public"]["Enums"]["problem_status"]
          title: string
          unit_name: string
        }[]
      }
      property_resolution_plans: {
        Args: { p_property_id: number }
        Returns: Json
      }
      publish_office_media: {
        Args: { p_addition_id: string }
        Returns: {
          author_id: string | null
          author_name: string | null
          created_at: string
          host_id: string
          id: string
          message_id: string | null
          problem_id: string
          published_at: string | null
          stage: string | null
        }
        SetofOptions: {
          from: "*"
          to: "problem_additions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      publish_problem_addition: {
        Args: { p_addition_id: string; p_message_id?: string; p_stage: string }
        Returns: {
          author_id: string | null
          author_name: string | null
          created_at: string
          host_id: string
          id: string
          message_id: string | null
          problem_id: string
          published_at: string | null
          stage: string | null
        }
        SetofOptions: {
          from: "*"
          to: "problem_additions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      purge_guest_message_links: { Args: never; Returns: Json }
      purge_push_history: { Args: never; Returns: undefined }
      purge_signal_data: { Args: never; Returns: Json }
      purge_signal_stays: { Args: never; Returns: number }
      push_board_card_titles: {
        Args: { p_card_ids: string[] }
        Returns: {
          assignee_id: string
          board_title: string
          card_id: string
          card_title: string
          is_live: boolean
        }[]
      }
      push_board_titles: {
        Args: { p_board_ids: string[] }
        Returns: {
          board_id: string
          board_title: string
          is_live: boolean
          owner_id: string
        }[]
      }
      push_digest_hour: { Args: never; Returns: number }
      push_history_kept: { Args: never; Returns: string }
      push_lease: { Args: never; Returns: string }
      push_lifetime: { Args: never; Returns: string }
      push_quiet_end: { Args: never; Returns: number }
      push_quiet_start: { Args: never; Returns: number }
      push_receipt_delay: { Args: never; Returns: string }
      push_send_after: {
        Args: { p_at?: string; p_urgent: boolean }
        Returns: string
      }
      push_settle: { Args: never; Returns: string }
      push_timezone: { Args: never; Returns: string }
      push_tokens_per_person: { Args: never; Returns: number }
      quality_area_scores: {
        Args: { p_from: string; p_host: string }
        Returns: {
          area: Database["public"]["Enums"]["property_case_area"]
          bad: number
          family_id: number
          rated: number
          top: number
        }[]
      }
      quality_areas: { Args: { p_window: string }; Returns: Json }
      quality_bounds: {
        Args: { p_today: string; p_window: string }
        Returns: {
          from_day: string
          grain: string
          prev_from: string
          prev_to: string
        }[]
      }
      quality_guard: { Args: { p_window: string }; Returns: string }
      quality_history_state: { Args: { p_host: string }; Returns: Json }
      quality_meta: {
        Args: {
          p_b_from: string
          p_b_grain: string
          p_b_prev_from: string
          p_b_prev_to: string
          p_host: string
          p_rate_from: string
          p_today: string
          p_window: string
        }
        Returns: Json
      }
      quality_overview: { Args: { p_window: string }; Returns: Json }
      quality_place: {
        Args: { p_property_id: number; p_window: string }
        Returns: Json
      }
      quality_place_rows: {
        Args: {
          p_from: string
          p_grain: string
          p_host: string
          p_prev_from: string
          p_prev_to: string
          p_property: number
          p_rate_from: string
          p_rate_prev_from: string
          p_rate_prev_to: string
          p_today: string
        }
        Returns: Json
      }
      quality_priority_weights: { Args: never; Returns: Json }
      quality_review_aspects: {
        Args: {
          p_area: Database["public"]["Enums"]["property_case_area"]
          p_ratings: Json
        }
        Returns: Json
      }
      quality_settled_to: { Args: { p_today: string }; Returns: string }
      quality_source_finding: {
        Args: {
          p_conversation_key: string
          p_host: string
          p_signal_id: string
          p_theme: string
        }
        Returns: {
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id: string
          subject: string
        }[]
      }
      quality_source_lift: { Args: { p_part: Json }; Returns: Json }
      quality_source_review_json: {
        Args: {
          p_area: Database["public"]["Enums"]["property_case_area"]
          p_signal_id: string
          p_theme: string
        }
        Returns: Json
      }
      quality_source_task_json: {
        Args: { p_problem_id: string }
        Returns: Json
      }
      quality_theme_board: {
        Args: { p_family: number; p_host: string; p_theme: string }
        Returns: {
          property_id: number
          src: Json
          theme: string
        }[]
      }
      quality_theme_places: { Args: { p_theme: string }; Returns: Json }
      quality_theme_priority: {
        Args: {
          p_critical: boolean
          p_high: boolean
          p_returns: number
          p_scores_below: boolean
          p_signals_90: number
          p_stuck: boolean
        }
        Returns: Json
      }
      quality_theme_rows: {
        Args: {
          p_from: string
          p_grain: string
          p_host: string
          p_prev_from: string
          p_prev_to: string
          p_property: number
          p_today: string
        }
        Returns: Json
      }
      quality_theme_source_rows: {
        Args: {
          p_family: number
          p_from: string
          p_grain: string
          p_host: string
          p_theme: string
        }
        Returns: {
          on_day: string
          sort_id: string
          src: Json
        }[]
      }
      quality_theme_sources: {
        Args: { p_property_id?: number; p_theme: string; p_window?: string }
        Returns: Json
      }
      queue_polled_conversations: {
        Args: {
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_rows: Json
        }
        Returns: Json
      }
      record_push_receipts: { Args: { p_receipts: Json }; Returns: undefined }
      record_push_results: { Args: { p_results: Json }; Returns: undefined }
      record_signal_feedback: {
        Args: {
          p_finding_id: string
          p_problem_action?: string
          p_verdict: Database["public"]["Enums"]["signal_verdict"]
        }
        Returns: undefined
      }
      record_webhook_event: {
        Args: { event_payload: Json; event_source?: string }
        Returns: number
      }
      refresh_category_themes: { Args: { p_host: string }; Returns: number }
      refresh_property_quality: { Args: { p_host_id?: string }; Returns: Json }
      refresh_quality_areas: { Args: { p_host: string }; Returns: number }
      refresh_review_cleaning_links: {
        Args: { p_host: string }
        Returns: number
      }
      register_push_token: {
        Args: {
          p_app_version?: string
          p_language?: Database["public"]["Enums"]["app_language"]
          p_platform: string
          p_token: string
        }
        Returns: undefined
      }
      reject_signal_finding: {
        Args: {
          p_finding_id: string
          p_reason: Database["public"]["Enums"]["signal_reject_reason"]
        }
        Returns: {
          confidence: number | null
          conversation_link_ends: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decided_mode: string | null
          detector: string
          evidence: string | null
          evidence_source: string | null
          external_conversation_id: string | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["signal_finding_kind"]
          problem_id: string | null
          property_id: number | null
          reject_reason:
            | Database["public"]["Enums"]["signal_reject_reason"]
            | null
          signal_id: string
          status: Database["public"]["Enums"]["signal_finding_status"]
          still_relevant: string
          subject: string
          summary: string
          summary_i18n: Json
          task_link_ends: string | null
          updated_at: string
          urgency: Database["public"]["Enums"]["problem_priority"]
        }
        SetofOptions: {
          from: "*"
          to: "signal_findings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      release_push_token: {
        Args: { p_profile_id: string; p_token: string }
        Returns: undefined
      }
      release_work_of_inactive: { Args: { p_person: string }; Returns: Json }
      remove_task_media: {
        Args: { p_id: string }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reopen_problem: {
        Args: { p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reopen_task_step: {
        Args: { p_step_id: string }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      replace_property_month_stays: {
        Args: {
          p_host_id?: string
          p_month: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_rows: Json
        }
        Returns: number
      }
      report_problem: {
        Args: {
          p_category_id?: string
          p_critical?: boolean
          p_description?: string
          p_due_on?: string
          p_id: string
          p_priority?: Database["public"]["Enums"]["problem_priority"]
          p_property_id?: number
          p_task_id?: string
          p_title: string
        }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reservation_cleaning_window: {
        Args: { target_property_id: number; target_reservation_id: number }
        Returns: {
          guests_count: number
          same_day_turnover: boolean
          window_from: string
          window_to: string
        }[]
      }
      reservation_rooms: {
        Args: { target_reservation_id: number }
        Returns: number[]
      }
      reserve_guest_message_reading: {
        Args: {
          p_detector: string
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_worst_micro_usd: number
        }
        Returns: Json
      }
      reserve_signal_history: {
        Args: {
          p_calls: number
          p_detector: string
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_slice_end: string
          p_slice_start: string
          p_worst_micro_usd: number
        }
        Returns: Json
      }
      reserve_signal_model_calls: {
        Args: {
          p_host_id?: string
          p_kind: Database["public"]["Enums"]["guest_signal_kind"]
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_wanted: number
        }
        Returns: number
      }
      reset_guest_chat_reading: {
        Args: { p_host: string; p_queue: boolean }
        Returns: undefined
      }
      resolution_plan: { Args: { p_id: string }; Returns: Json }
      resolution_plan_baseline: {
        Args: { p_host: string; p_property: number; p_themes: string[] }
        Returns: Json
      }
      resolution_plan_effect: { Args: { p_id: string }; Returns: Json }
      resolution_plan_place_work: {
        Args: { p_property_id: number }
        Returns: Json
      }
      resolution_step_states: {
        Args: { p_plan_id: string }
        Returns: {
          closed_at: string
          state: string
          step_id: string
          work_status: string
        }[]
      }
      resolve_checklist_property: {
        Args: { p_property_id: number }
        Returns: number
      }
      resolve_problem: {
        Args: {
          p_addition_id?: string
          p_alone?: boolean
          p_comment?: string
          p_comment_id?: string
          p_completed_by?: string
          p_id: string
        }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      resolve_report_property: {
        Args: { p_property_id: number; p_task_id: string }
        Returns: number
      }
      resolve_signal_place: {
        Args: {
          p_external_listing_id: string
          p_external_unit_id?: string
          p_host_id: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: number
      }
      resolve_signal_reservation: {
        Args: {
          p_external_reservation_id: string
          p_host_id: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: number
      }
      resolve_workflow_template: {
        Args: {
          p_property_id: number
          p_scope: Database["public"]["Enums"]["workflow_scope"]
        }
        Returns: string
      }
      restore_cleaning: {
        Args: { p_task_id: string }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      restore_kb_revision: {
        Args: {
          p_article_id: string
          p_expected_updated_at?: string
          p_rev: number
        }
        Returns: {
          body: string
          created_at: string
          created_by: string | null
          host_id: string
          id: string
          language: Database["public"]["Enums"]["app_language"]
          published_at: string | null
          rev: number
          rev_stamp: string | null
          scope: Database["public"]["Enums"]["kb_scope"]
          status: Database["public"]["Enums"]["kb_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "kb_articles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      review_load_state: {
        Args: {
          p_host_id?: string
          p_keys: string[]
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: {
          comments_kept: boolean
          external_key: string
          private_kept: boolean
          public_kept: boolean
          room_known: boolean
          stay_exact: boolean
          text_allowed: boolean
        }[]
      }
      review_score_is_bad: {
        Args: {
          p_channel: Database["public"]["Enums"]["signal_channel"]
          p_score: number
        }
        Returns: boolean
      }
      review_score_is_top: {
        Args: {
          p_channel: Database["public"]["Enums"]["signal_channel"]
          p_score: number
        }
        Returns: boolean
      }
      review_supply_request: {
        Args: {
          p_id: string
          p_reject_reason?: string
          p_status: Database["public"]["Enums"]["supply_request_status"]
        }
        Returns: {
          created_at: string
          fulfilled_at: string | null
          host_id: string
          id: string
          needed_by: string | null
          note: string | null
          priority: Database["public"]["Enums"]["supply_priority"]
          property_id: number | null
          reject_reason: string | null
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["supply_request_status"]
          task_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      review_text_allowed: {
        Args: {
          p_review: Database["public"]["Tables"]["guest_signals"]["Row"]
          p_settings: Database["public"]["Tables"]["signal_settings"]["Row"]
        }
        Returns: boolean
      }
      revoke_api_key: { Args: { p_id: string }; Returns: Json }
      save_board_tab_order: { Args: { p_tab_ids: string[] }; Returns: string[] }
      save_kb_article: {
        Args: {
          p_body: string
          p_expected_updated_at?: string
          p_id: string
          p_language: Database["public"]["Enums"]["app_language"]
          p_property_ids: number[]
          p_scope: Database["public"]["Enums"]["kb_scope"]
          p_title: string
          p_translations: Json
        }
        Returns: {
          body: string
          created_at: string
          created_by: string | null
          host_id: string
          id: string
          language: Database["public"]["Enums"]["app_language"]
          published_at: string | null
          rev: number
          rev_stamp: string | null
          scope: Database["public"]["Enums"]["kb_scope"]
          status: Database["public"]["Enums"]["kb_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "kb_articles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_manager_board: {
        Args: { p_id: string; p_shared?: boolean; p_title: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          host_id: string
          id: string
          owner_id: string
          shared: boolean
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_boards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_manager_board_column: {
        Args: { p_board_id: string; p_id: string; p_title: string }
        Returns: {
          board_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          host_id: string
          id: string
          is_done: boolean
          legacy_key: string
          position: number
          preset: string | null
          title: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_columns"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_manager_card: {
        Args: {
          p_board_id: string
          p_color: string
          p_column?: string
          p_column_id?: string
          p_description: string
          p_due_on: string
          p_id: string
          p_property_id: number
          p_steps?: Json
          p_title: string
        }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_manager_comment: {
        Args: { p_body: string; p_card_id: string; p_id: string }
        Returns: {
          author_id: string | null
          body: string | null
          card_id: string
          created_at: string
          edited_at: string | null
          facts: Json
          host_id: string
          id: string
          kind: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_manager_step: {
        Args: { p_body: string; p_card_id: string; p_id: string }
        Returns: {
          body: string
          card_id: string
          created_at: string
          created_by: string
          done_at: string | null
          done_by: string | null
          host_id: string
          id: string
          sort_order: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_property_checklist: {
        Args: { p_modules: Json; p_property_id: number }
        Returns: Json
      }
      save_property_cleaner: {
        Args: {
          p_cleaner_id: string
          p_mode?: Database["public"]["Enums"]["assignment_mode"]
          p_priority?: number
          p_property_id: number
        }
        Returns: {
          cleaner_id: string
          created_at: string
          host_id: string
          mode: Database["public"]["Enums"]["assignment_mode"]
          priority: number
          property_id: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "property_cleaners"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_resolution_plan: {
        Args: {
          p_id: string
          p_property_id: number
          p_rev?: number
          p_steps: Json
          p_title: string
        }
        Returns: Json
      }
      save_supply_catalog_item: {
        Args: {
          p_id: string
          p_name: string
          p_name_i18n?: Json
          p_sort_order?: number
          p_unit?: Database["public"]["Enums"]["supply_unit"]
        }
        Returns: {
          archived_at: string | null
          created_at: string
          host_id: string
          id: string
          name: string
          name_i18n: Json
          sort_order: number
          unit: Database["public"]["Enums"]["supply_unit"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_catalog_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_supply_request: {
        Args: {
          p_id: string
          p_items: Json
          p_needed_by?: string
          p_note?: string
          p_priority?: Database["public"]["Enums"]["supply_priority"]
          p_property_id?: number
          p_task_id?: string
        }
        Returns: {
          created_at: string
          fulfilled_at: string | null
          host_id: string
          id: string
          needed_by: string | null
          note: string | null
          priority: Database["public"]["Enums"]["supply_priority"]
          property_id: number | null
          reject_reason: string | null
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["supply_request_status"]
          task_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "supply_requests"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_task: {
        Args: {
          p_allow_duplicate?: boolean
          p_assignee_id?: string
          p_expected_date?: string
          p_id: string
          p_notes?: string
          p_priority?: number
          p_property_id: number
          p_scheduled_date: string
          p_time_from?: string
          p_time_to?: string
          p_title?: string
          p_title_i18n?: Json
          p_type: Database["public"]["Enums"]["task_type"]
        }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_workflow_template: {
        Args: { p_template: Json }
        Returns: {
          created_at: string
          enforce_order: boolean
          host_id: string
          id: string
          is_active: boolean
          name: string
          property_id: number | null
          scope: Database["public"]["Enums"]["workflow_scope"]
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "workflow_templates"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_message: {
        Args: {
          p_body: string
          p_id: string
          p_media_expected?: number
          p_problem_id?: string
          p_profile_id?: string
          p_task_id?: string
        }
        Returns: {
          author_id: string | null
          author_name: string | null
          author_role: Database["public"]["Enums"]["app_role"]
          body: string
          created_at: string
          host_id: string
          id: string
          media_expected: number
          thread_id: string
        }
        SetofOptions: {
          from: "*"
          to: "chat_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_cleaning_time: {
        Args: {
          p_expected_date?: string
          p_task_id: string
          p_time_from: string
          p_time_to: string
        }
        Returns: {
          assignee_id: string | null
          cancel_departure: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          cancelled_closing: Json | null
          cancelled_from: Database["public"]["Enums"]["task_status"] | null
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          due_at: string | null
          duration_override_min: number | null
          guests_count: number | null
          host_id: string
          id: string
          is_parallel: boolean
          is_short_measurement: boolean | null
          manual_time_lost_on: string | null
          manual_time_on: string | null
          measured_minutes: number | null
          notes: string | null
          pinned_arrival: string | null
          pinned_departure: string | null
          pinned_rooms: number[] | null
          priority: number
          problem_id: string | null
          property_id: number
          release_kind: string | null
          released_at: string | null
          released_by: string | null
          reservation_id: number | null
          scheduled_date: string
          started_at: string | null
          status: Database["public"]["Enums"]["task_status"]
          time_from: string | null
          time_to: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["task_type"]
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_guest_chats: {
        Args: { p_enabled: boolean }
        Returns: {
          auto_kinds: string[]
          daily_auto_cap: number
          daily_model_cap: number
          history_budget_micro_usd: number
          history_daily_cap: number
          history_depth_months: number
          history_enabled: boolean
          history_follow: boolean
          history_include_private: boolean
          host_id: string
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          message_daily_budget_micro_usd: number
          message_month_budget_micro_usd: number
          messages_enabled: boolean
          messages_enabled_at: string | null
          min_confidence: number
          model_enabled: boolean
          model_since: string | null
          notice_published_at: string | null
          sync_enabled: boolean
          tasks_enabled: boolean
          texts_enabled: boolean
          texts_enabled_at: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "signal_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_kb_article_status: {
        Args: {
          p_id: string
          p_status: Database["public"]["Enums"]["kb_status"]
        }
        Returns: {
          body: string
          created_at: string
          created_by: string | null
          host_id: string
          id: string
          language: Database["public"]["Enums"]["app_language"]
          published_at: string | null
          rev: number
          rev_stamp: string | null
          scope: Database["public"]["Enums"]["kb_scope"]
          status: Database["public"]["Enums"]["kb_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "kb_articles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_manager_board_archived: {
        Args: { p_archived: boolean; p_id: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          host_id: string
          id: string
          owner_id: string
          shared: boolean
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_boards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_manager_board_column_done: {
        Args: { p_done: boolean; p_id: string }
        Returns: {
          board_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          host_id: string
          id: string
          is_done: boolean
          legacy_key: string
          position: number
          preset: string | null
          title: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_columns"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_manager_card_assignee: {
        Args: { p_assignee_id: string; p_id: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_manager_card_state: {
        Args: { p_id: string; p_state: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          assignee_id: string | null
          board_id: string
          color: string | null
          column_id: string
          column_key: string
          created_at: string
          created_by: string
          deleted_at: string | null
          deleted_by: string | null
          description: string
          due_on: string | null
          host_id: string
          id: string
          moved_at: string
          property_id: number | null
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_manager_step_done: {
        Args: { p_done: boolean; p_id: string }
        Returns: {
          body: string
          card_id: string
          created_at: string
          created_by: string
          done_at: string | null
          done_by: string | null
          host_id: string
          id: string
          sort_order: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_board_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_problem_due_date: {
        Args: { p_due_on: string; p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_problem_theme: {
        Args: { p_problem_id: string; p_theme: string }
        Returns: Json
      }
      set_property_status: {
        Args: {
          p_cancel_tasks?: boolean
          p_property_id: number
          p_status: Database["public"]["Enums"]["property_status"]
        }
        Returns: {
          address: string | null
          bathrooms: number | null
          bedrooms: number | null
          check_in_time: string | null
          check_out_time: string | null
          city: string | null
          cleaner_notes: string | null
          country_code: string | null
          created_at: string
          host_id: string
          hostaway_unit_id: number | null
          id: number
          max_guests: number | null
          name: string
          parent_id: number | null
          status: Database["public"]["Enums"]["property_status"]
          synced_at: string | null
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "properties"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_push_preference: {
        Args: {
          p_enabled: boolean
          p_kind: Database["public"]["Enums"]["push_kind"]
        }
        Returns: {
          host_id: string
          muted: Database["public"]["Enums"]["push_kind"][]
          profile_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "push_preferences"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_resolution_step_decided: {
        Args: { p_decided: boolean; p_step_id: string }
        Returns: Json
      }
      short_cleaning_threshold: { Args: never; Returns: string }
      signal_buildings: {
        Args: {
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: string[]
      }
      signal_finding_gives_task: {
        Args: { p_kind: Database["public"]["Enums"]["signal_finding_kind"] }
        Returns: boolean
      }
      signal_finding_record: {
        Args: {
          p_host_id: string
          p_kind: Database["public"]["Enums"]["signal_finding_kind"]
          p_signal_kind: Database["public"]["Enums"]["guest_signal_kind"]
        }
        Returns: {
          approved: number
          decisions: number
        }[]
      }
      signal_history_day_start: { Args: never; Returns: string }
      signal_history_readable: {
        Args: {
          p_host_id?: string
          p_listings: string[]
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: string[]
      }
      signal_history_spent: { Args: { p_host: string }; Returns: number }
      signal_history_state: {
        Args: {
          p_detector: string
          p_host_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: Json
      }
      signal_message_month_start: { Args: never; Returns: string }
      signal_model_calls_left: {
        Args: {
          p_host_id?: string
          p_kind: Database["public"]["Enums"]["guest_signal_kind"]
        }
        Returns: number
      }
      signal_month_of: { Args: { p_at: string }; Returns: string }
      signal_open_twin: { Args: { p_finding_id: string }; Returns: string }
      signal_place_family: { Args: { p_property_id: number }; Returns: number }
      signal_place_id: {
        Args: {
          p_external_listing_id: string
          p_external_unit_id?: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: number
      }
      signal_place_problems: {
        Args: { p_finding_id: string }
        Returns: {
          can_link: boolean
          created_at: string
          id: string
          is_open: boolean
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number
          resolved_at: string
          source: Database["public"]["Enums"]["problem_source"]
          status: Database["public"]["Enums"]["problem_status"]
          title: string
          title_i18n: Json
        }[]
      }
      signal_retention_ends: {
        Args: {
          p_kind: Database["public"]["Enums"]["guest_signal_kind"]
          p_submitted_at: string
        }
        Returns: string
      }
      signal_run_status: {
        Args: never
        Returns: {
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          last_ok_at: string
          last_run_at: string
          stage: string
        }[]
      }
      signal_since: {
        Args: { p_signal: Database["public"]["Tables"]["guest_signals"]["Row"] }
        Returns: string
      }
      signal_stay_link_ends: {
        Args: {
          p_kind: Database["public"]["Enums"]["guest_signal_kind"]
          p_submitted_at: string
        }
        Returns: string
      }
      signal_subjects: { Args: never; Returns: string[] }
      signal_sync_watermark: {
        Args: {
          p_host_id?: string
          p_kind: Database["public"]["Enums"]["guest_signal_kind"]
          p_provider: Database["public"]["Enums"]["signal_provider"]
        }
        Returns: string
      }
      signal_task_link_ends: { Args: { p_signal_id: string }; Returns: string }
      skip_task_step: {
        Args: { p_reason?: string; p_step_id: string }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      staff_directory: {
        Args: never
        Returns: {
          full_name: string
          id: string
          is_active: boolean
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      staff_property_ids: { Args: never; Returns: number[] }
      store_review_texts: {
        Args: {
          p_host_id: string
          p_provider: Database["public"]["Enums"]["signal_provider"]
          p_rows: Json
        }
        Returns: undefined
      }
      supply_item_name_max_length: { Args: never; Returns: number }
      supply_note_max_length: { Args: never; Returns: number }
      sync_hostaway_listings: {
        Args: { property_rows: Json; raw_rows: Json; unit_rows?: Json }
        Returns: Json
      }
      sync_hostaway_reservations: {
        Args: { raw_rows: Json; reservation_rows: Json; unit_rows?: Json }
        Returns: Json
      }
      take_message_text_read: { Args: { p_user_id: string }; Returns: boolean }
      take_off_repairs: {
        Args: { p_cause?: string; p_task_ids: string[] }
        Returns: number
      }
      take_review_text_read: { Args: { p_user_id: string }; Returns: boolean }
      task_closing: {
        Args: { t: Database["public"]["Tables"]["tasks"]["Row"] }
        Returns: Json
      }
      task_grace_days: { Args: never; Returns: number }
      task_horizon_days: { Args: never; Returns: number }
      task_is_beyond_horizon: {
        Args: { target_property_id: number; target_scheduled_date: string }
        Returns: boolean
      }
      task_is_stale: {
        Args: { target_property_id: number; target_scheduled_date: string }
        Returns: boolean
      }
      task_media_extension: { Args: { p_mime_type: string }; Returns: string }
      task_media_max_bytes: {
        Args: { p_kind: Database["public"]["Enums"]["media_kind"] }
        Returns: number
      }
      task_media_max_photos: { Args: never; Returns: number }
      task_media_max_video_sec: { Args: never; Returns: number }
      task_media_retention_days: { Args: never; Returns: number }
      task_media_to_purge: {
        Args: { p_limit?: number }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }[]
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      task_media_video_tolerance_sec: { Args: never; Returns: number }
      task_media_written_meanwhile: {
        Args: { p_id: string; p_problem_id: string; p_step_id: string }
        Returns: {
          addition_id: string | null
          byte_size: number
          created_at: string
          created_by: string | null
          deleted_at: string | null
          device_taken_at: string | null
          duration_sec: number | null
          height: number | null
          host_id: string
          id: string
          kind: Database["public"]["Enums"]["media_kind"]
          message_id: string | null
          mime_type: string
          problem_id: string | null
          purged_at: string | null
          source: Database["public"]["Enums"]["media_source"]
          step_id: string | null
          storage_path: string
          task_id: string | null
          uploaded_at: string | null
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "task_media"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      task_note_line_count: { Args: { p_text: string }; Returns: number }
      task_offs: {
        Args: { t: Database["public"]["Tables"]["tasks"]["Row"] }
        Returns: Json
      }
      task_start_not_before: {
        Args: {
          target_property_id: number
          target_scheduled_date: string
          target_time_from: string
        }
        Returns: string
      }
      task_step_for_update: {
        Args: { p_require_assignee: boolean; p_step_id: string }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      task_title_max_length: { Args: never; Returns: number }
      transfer_manager_board: {
        Args: { p_id: string; p_to: string }
        Returns: {
          archived_at: string | null
          archived_by: string | null
          created_at: string
          host_id: string
          id: string
          owner_id: string
          shared: boolean
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "manager_boards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unarchive_problem: {
        Args: { p_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unassign_problem: {
        Args: { p_expected_assignee?: string; p_task_id: string }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      update_api_key: {
        Args: {
          p_confirmation?: string
          p_id: string
          p_name: string
          p_preset: string
          p_property_ids: number[]
          p_scopes: string[]
        }
        Returns: Json
      }
      update_host_settings: {
        Args: {
          p_gallery_allowed?: boolean
          p_parallel_start_allowed?: boolean
          p_video_bitrate_kbps?: number
          p_video_max_mb?: number
          p_video_max_sec?: number
        }
        Returns: {
          created_at: string
          default_language: Database["public"]["Enums"]["app_language"]
          gallery_allowed: boolean
          id: string
          kb_techs_read_all: boolean
          name: string
          parallel_start_allowed: boolean
          problem_report_mode: string
          property_cases_since: string | null
          quality_areas_on: string | null
          quality_city_groups: boolean
          quality_comments_on: boolean
          updated_at: string
          video_bitrate_kbps: number
          video_max_mb: number
          video_max_sec: number
        }
        SetofOptions: {
          from: "*"
          to: "hosts"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_problem: {
        Args: {
          p_category_id?: string
          p_critical?: boolean
          p_description?: string
          p_id: string
          p_priority?: Database["public"]["Enums"]["problem_priority"]
          p_title: string
        }
        Returns: {
          archived_at: string | null
          cancel_reason: string | null
          cancelled_at: string | null
          category_id: string | null
          closed_at: string | null
          closed_by: string | null
          closed_cause: string | null
          closed_how: string | null
          completed_by: string | null
          completed_by_source: string | null
          created_at: string
          critical: boolean
          description: string | null
          due_on: string | null
          host_id: string
          id: string
          priority: Database["public"]["Enums"]["problem_priority"]
          property_id: number | null
          reported_by: string | null
          resolved_at: string | null
          source: Database["public"]["Enums"]["problem_source"]
          source_facts: Json | null
          status: Database["public"]["Enums"]["problem_status"]
          task_id: string | null
          title: string
          title_i18n: Json | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "problems"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_signal_settings: {
        Args: {
          p_auto_kinds?: string[]
          p_daily_auto_cap?: number
          p_daily_model_cap?: number
          p_kind?: Database["public"]["Enums"]["guest_signal_kind"]
          p_min_confidence?: number
          p_model_enabled?: boolean
          p_notice_published_at?: string
          p_sync_enabled?: boolean
          p_tasks_enabled?: boolean
          p_texts_enabled?: boolean
        }
        Returns: {
          auto_kinds: string[]
          daily_auto_cap: number
          daily_model_cap: number
          history_budget_micro_usd: number
          history_daily_cap: number
          history_depth_months: number
          history_enabled: boolean
          history_follow: boolean
          history_include_private: boolean
          host_id: string
          kind: Database["public"]["Enums"]["guest_signal_kind"]
          message_daily_budget_micro_usd: number
          message_month_budget_micro_usd: number
          messages_enabled: boolean
          messages_enabled_at: string | null
          min_confidence: number
          model_enabled: boolean
          model_since: string | null
          notice_published_at: string | null
          sync_enabled: boolean
          tasks_enabled: boolean
          texts_enabled: boolean
          texts_enabled_at: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "signal_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      validate_problem_text: {
        Args: { p_description: string; p_title: string }
        Returns: undefined
      }
      validate_task_step_payload: {
        Args: {
          p_config: Json
          p_instructions: string
          p_payload: Json
          p_type: Database["public"]["Enums"]["workflow_step_type"]
        }
        Returns: Json
      }
      waive_task_step: {
        Args: { p_reason: string; p_step_id: string }
        Returns: {
          completed_at: string | null
          completed_by: string | null
          config: Json
          created_at: string
          device_completed_at: string | null
          host_id: string
          id: string
          instructions: string | null
          instructions_i18n: Json
          max_photos: number | null
          max_video_sec: number | null
          min_photos: number | null
          payload: Json
          required: boolean
          skip_reason: string | null
          skipped_at: string | null
          sort_order: number
          started_at: string | null
          task_id: string
          template_step_id: string | null
          title: string | null
          title_i18n: Json
          type: Database["public"]["Enums"]["workflow_step_type"]
          updated_at: string
          waive_reason: string | null
          waived_at: string | null
          waived_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "task_steps"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      workflow_scope_for: {
        Args: { p_type: Database["public"]["Enums"]["task_type"] }
        Returns: Database["public"]["Enums"]["workflow_scope"]
      }
      workflow_supported_step_types: {
        Args: never
        Returns: Database["public"]["Enums"]["workflow_step_type"][]
      }
    }
    Enums: {
      app_language: "en" | "ru" | "cs"
      app_role:
        | "cleaner"
        | "tech"
        | "head_tech"
        | "reception"
        | "manager"
        | "admin"
      assignment_mode: "auto" | "claim"
      chat_thread_kind: "task" | "problem" | "direct"
      guest_signal_kind: "review" | "message"
      issue_layer:
        | "guest_review"
        | "guest_message"
        | "found_at_work"
        | "staff_report"
      kb_scope: "company" | "building" | "properties"
      kb_status: "draft" | "published" | "archived"
      media_kind: "photo" | "video"
      media_source: "camera" | "gallery" | "unknown"
      plan_status: "draft" | "launched" | "cancelled"
      plan_step_kind: "repair" | "inspection" | "purchase" | "decision"
      problem_event_kind:
        | "reported"
        | "assigned"
        | "reassigned"
        | "unassigned"
        | "rescheduled"
        | "accepted"
        | "started"
        | "completed"
        | "attempt_cancelled"
        | "taken_off"
        | "status_changed"
        | "resolved"
        | "cancelled"
        | "reopened"
        | "archived"
        | "unarchived"
        | "media_added"
        | "comment_added"
      problem_priority: "low" | "normal" | "high"
      problem_source: "staff" | "review" | "message" | "plan"
      problem_status:
        | "open"
        | "assigned"
        | "in_progress"
        | "resolved"
        | "cancelled"
      property_case_area: "cleanliness" | "tech" | "checkin" | "comfort"
      property_case_event_kind:
        | "opened"
        | "signal"
        | "returned"
        | "work_linked"
        | "work_unlinked"
        | "work_assigned"
        | "work_cancelled"
        | "fixed"
        | "watch_started"
        | "stay_passed"
        | "watch_extended"
        | "resolved"
        | "accepted"
        | "dismissed"
        | "reopened"
        | "state_set"
      property_case_reason:
        | "outside_control"
        | "planned_later"
        | "property_feature"
        | "settled_with_guest"
        | "false_signal"
        | "not_this_property"
        | "duplicate"
        | "not_quality"
        | "automation_wrong"
      property_case_state:
        | "new"
        | "in_work"
        | "watching"
        | "resolved"
        | "returned"
        | "accepted"
        | "dismissed"
      property_status: "active" | "maintenance" | "archived"
      push_kind:
        | "cleaning_new"
        | "cleaning_assigned"
        | "cleaning_unassigned"
        | "cleaning_cancelled"
        | "cleaning_moved"
        | "cleaning_window"
        | "cleaning_free"
        | "cleaning_declined"
        | "cleaning_interrupted"
        | "booking_cancelled_live"
        | "board_card_assigned"
        | "board_transferred"
        | "problem_new"
        | "chat_message"
        | "daily_digest"
      review_cleaning_link_kind:
        | "found"
        | "not_found"
        | "ambiguous"
        | "not_closed"
      signal_channel:
        | "airbnb"
        | "booking"
        | "vrbo"
        | "direct"
        | "google"
        | "other"
      signal_finding_kind:
        | "repair"
        | "safety"
        | "pests"
        | "access"
        | "cleaning"
        | "supplies"
        | "noise"
        | "neighbourhood"
        | "wish"
        | "other"
      signal_finding_status:
        | "candidate"
        | "task_created"
        | "duplicate"
        | "already_fixed"
        | "rejected"
        | "no_task"
        | "dropped"
      signal_provider: "hostaway"
      signal_reject_reason:
        | "false_positive"
        | "not_property"
        | "already_fixed"
        | "duplicate"
        | "not_worth"
      signal_verdict:
        | "confirmed"
        | "false_positive"
        | "wrong_kind"
        | "not_property"
        | "already_fixed"
        | "duplicate"
        | "not_worth"
      supply_priority: "normal" | "urgent"
      supply_request_status:
        | "new"
        | "accepted"
        | "ordered"
        | "fulfilled"
        | "rejected"
      supply_unit: "pcs" | "pack" | "l" | "kg" | "roll"
      task_event_kind:
        | "created"
        | "assigned"
        | "reassigned"
        | "unassigned"
        | "accepted"
        | "started"
        | "completed"
        | "cancelled"
        | "expired"
        | "moved"
        | "reopened"
        | "status_changed"
        | "time_set"
        | "time_auto"
        | "time_dropped"
      task_status:
        | "unassigned"
        | "assigned"
        | "accepted"
        | "in_progress"
        | "paused"
        | "blocked"
        | "done"
        | "cancelled"
        | "expired"
      task_type: "cleaning" | "maintenance" | "inspection" | "midstay"
      workflow_scope: "cleaning" | "midstay" | "problem" | "inspection"
      workflow_step_type:
        | "photos_before"
        | "checklist"
        | "inventory"
        | "special_requests"
        | "photos_after"
        | "video"
        | "task_note"
        | "cleaner_comment"
        | "confirmation"
    }
    CompositeTypes: {
      api_context: {
        key_id: string | null
        host_id: string | null
        owner_id: string | null
        allowed: number[] | null
        scopes: string[] | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_language: ["en", "ru", "cs"],
      app_role: [
        "cleaner",
        "tech",
        "head_tech",
        "reception",
        "manager",
        "admin",
      ],
      assignment_mode: ["auto", "claim"],
      chat_thread_kind: ["task", "problem", "direct"],
      guest_signal_kind: ["review", "message"],
      issue_layer: [
        "guest_review",
        "guest_message",
        "found_at_work",
        "staff_report",
      ],
      kb_scope: ["company", "building", "properties"],
      kb_status: ["draft", "published", "archived"],
      media_kind: ["photo", "video"],
      media_source: ["camera", "gallery", "unknown"],
      plan_status: ["draft", "launched", "cancelled"],
      plan_step_kind: ["repair", "inspection", "purchase", "decision"],
      problem_event_kind: [
        "reported",
        "assigned",
        "reassigned",
        "unassigned",
        "rescheduled",
        "accepted",
        "started",
        "completed",
        "attempt_cancelled",
        "taken_off",
        "status_changed",
        "resolved",
        "cancelled",
        "reopened",
        "archived",
        "unarchived",
        "media_added",
        "comment_added",
      ],
      problem_priority: ["low", "normal", "high"],
      problem_source: ["staff", "review", "message", "plan"],
      problem_status: [
        "open",
        "assigned",
        "in_progress",
        "resolved",
        "cancelled",
      ],
      property_case_area: ["cleanliness", "tech", "checkin", "comfort"],
      property_case_event_kind: [
        "opened",
        "signal",
        "returned",
        "work_linked",
        "work_unlinked",
        "work_assigned",
        "work_cancelled",
        "fixed",
        "watch_started",
        "stay_passed",
        "watch_extended",
        "resolved",
        "accepted",
        "dismissed",
        "reopened",
        "state_set",
      ],
      property_case_reason: [
        "outside_control",
        "planned_later",
        "property_feature",
        "settled_with_guest",
        "false_signal",
        "not_this_property",
        "duplicate",
        "not_quality",
        "automation_wrong",
      ],
      property_case_state: [
        "new",
        "in_work",
        "watching",
        "resolved",
        "returned",
        "accepted",
        "dismissed",
      ],
      property_status: ["active", "maintenance", "archived"],
      push_kind: [
        "cleaning_new",
        "cleaning_assigned",
        "cleaning_unassigned",
        "cleaning_cancelled",
        "cleaning_moved",
        "cleaning_window",
        "cleaning_free",
        "cleaning_declined",
        "cleaning_interrupted",
        "booking_cancelled_live",
        "board_card_assigned",
        "board_transferred",
        "problem_new",
        "chat_message",
        "daily_digest",
      ],
      review_cleaning_link_kind: [
        "found",
        "not_found",
        "ambiguous",
        "not_closed",
      ],
      signal_channel: [
        "airbnb",
        "booking",
        "vrbo",
        "direct",
        "google",
        "other",
      ],
      signal_finding_kind: [
        "repair",
        "safety",
        "pests",
        "access",
        "cleaning",
        "supplies",
        "noise",
        "neighbourhood",
        "wish",
        "other",
      ],
      signal_finding_status: [
        "candidate",
        "task_created",
        "duplicate",
        "already_fixed",
        "rejected",
        "no_task",
        "dropped",
      ],
      signal_provider: ["hostaway"],
      signal_reject_reason: [
        "false_positive",
        "not_property",
        "already_fixed",
        "duplicate",
        "not_worth",
      ],
      signal_verdict: [
        "confirmed",
        "false_positive",
        "wrong_kind",
        "not_property",
        "already_fixed",
        "duplicate",
        "not_worth",
      ],
      supply_priority: ["normal", "urgent"],
      supply_request_status: [
        "new",
        "accepted",
        "ordered",
        "fulfilled",
        "rejected",
      ],
      supply_unit: ["pcs", "pack", "l", "kg", "roll"],
      task_event_kind: [
        "created",
        "assigned",
        "reassigned",
        "unassigned",
        "accepted",
        "started",
        "completed",
        "cancelled",
        "expired",
        "moved",
        "reopened",
        "status_changed",
        "time_set",
        "time_auto",
        "time_dropped",
      ],
      task_status: [
        "unassigned",
        "assigned",
        "accepted",
        "in_progress",
        "paused",
        "blocked",
        "done",
        "cancelled",
        "expired",
      ],
      task_type: ["cleaning", "maintenance", "inspection", "midstay"],
      workflow_scope: ["cleaning", "midstay", "problem", "inspection"],
      workflow_step_type: [
        "photos_before",
        "checklist",
        "inventory",
        "special_requests",
        "photos_after",
        "video",
        "task_note",
        "cleaner_comment",
        "confirmation",
      ],
    },
  },
} as const


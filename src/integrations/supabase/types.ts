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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
        }
        Relationships: []
      }
      catalogue_items: {
        Row: {
          available: boolean
          category: string
          choices: string
          created_at: string
          description: string
          id: string
          name: string
          price: number | null
          section: string
          sort_order: number
          status: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          category?: string
          choices?: string
          created_at?: string
          description?: string
          id?: string
          name: string
          price?: number | null
          section: string
          sort_order?: number
          status?: string
          unit?: string
          updated_at?: string
        }
        Update: {
          available?: boolean
          category?: string
          choices?: string
          created_at?: string
          description?: string
          id?: string
          name?: string
          price?: number | null
          section?: string
          sort_order?: number
          status?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalogue_items_section_fkey"
            columns: ["section"]
            isOneToOne: false
            referencedRelation: "catalogue_sections"
            referencedColumns: ["section"]
          },
        ]
      }
      catalogue_sections: {
        Row: {
          dirty: boolean
          published_at: string | null
          published_by: string | null
          published_items: NonNullable<Json>
          published_visible: boolean
          section: string
          visible: boolean
        }
        ComputedFields: never
        Insert: {
          dirty?: boolean
          published_at?: string | null
          published_by?: string | null
          published_items?: NonNullable<Json>
          published_visible?: boolean
          section: string
          visible?: boolean
        }
        Update: {
          dirty?: boolean
          published_at?: string | null
          published_by?: string | null
          published_items?: NonNullable<Json>
          published_visible?: boolean
          section?: string
          visible?: boolean
        }
        Relationships: []
      }
      daily_records: {
        Row: {
          closing_cash: number | null
          closing_float: number | null
          closing_till: number | null
          created_at: string
          created_by: string | null
          id: string
          opening_cash: number
          opening_float: number
          opening_till: number
          record_date: string
          shop_id: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          unlocked_at: string | null
          unlocked_by: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closing_cash?: number | null
          closing_float?: number | null
          closing_till?: number | null
          created_at?: string
          created_by?: string | null
          id?: string
          opening_cash: number
          opening_float: number
          opening_till: number
          record_date: string
          shop_id: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          unlocked_at?: string | null
          unlocked_by?: string | null
          updated_at?: string
        }
        Update: {
          closing_cash?: number | null
          closing_float?: number | null
          closing_till?: number | null
          created_at?: string
          created_by?: string | null
          id?: string
          opening_cash?: number
          opening_float?: number
          opening_till?: number
          record_date?: string
          shop_id?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          unlocked_at?: string | null
          unlocked_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_records_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          created_at: string
          email: string
          full_name: string
          id: string
          must_change_password: boolean
          shop_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          full_name: string
          id: string
          must_change_password?: boolean
          shop_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          must_change_password?: boolean
          shop_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          created_at: string
          id: string
          kind: string
          location: string
          name: string
          opening_cash: number
          opening_float: number
          opening_till: number
          phone: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          location?: string
          name: string
          opening_cash?: number
          opening_float?: number
          opening_till?: number
          phone?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          location?: string
          name?: string
          opening_cash?: number
          opening_float?: number
          opening_till?: number
          phone?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      stock_purchases: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          daily_record_id: string
          description: string
          id: string
          paid_from: string
          supplier: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          daily_record_id: string
          description: string
          id?: string
          paid_from: string
          supplier: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          daily_record_id?: string
          description?: string
          id?: string
          paid_from?: string
          supplier?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_purchases_daily_record_id_fkey"
            columns: ["daily_record_id"]
            isOneToOne: false
            referencedRelation: "daily_records"
            referencedColumns: ["id"]
          },
        ]
      }
      transfers: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          daily_record_id: string
          from_account: string
          id: string
          to_account: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          daily_record_id: string
          from_account: string
          id?: string
          to_account: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          daily_record_id?: string
          from_account?: string
          id?: string
          to_account?: string
        }
        Relationships: [
          {
            foreignKeyName: "transfers_daily_record_id_fkey"
            columns: ["daily_record_id"]
            isOneToOne: false
            referencedRelation: "daily_records"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      catalogue_snapshot: { Args: { _section: string }; Returns: Json }
      complete_password_change: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      current_shop_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      publish_catalogue: { Args: { _section: string }; Returns: string }
      start_daily_record: {
        Args: { _date?: string; _shop_id: string }
        Returns: string
      }
      submit_daily_record: { Args: { _record_id: string }; Returns: undefined }
      unlock_daily_record: { Args: { _record_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "worker"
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
      app_role: ["admin", "worker"],
    },
  },
} as const

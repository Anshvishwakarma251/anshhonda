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
      bike_sales: {
        Row: {
          bike_id: string | null
          bike_model: string
          bike_variant: string | null
          chassis_no: string | null
          created_by: string | null
          customer_id: string | null
          discount: number | null
          engine_no: string | null
          ews: number
          id: string
          insurance: number
          invoice_no: string
          notes: string | null
          payment_mode: string | null
          registration_no: string | null
          rto: number
          sale_price: number
          sold_at: string
          tax: number | null
          total: number
        }
        ComputedFields: never
        Insert: {
          bike_id?: string | null
          bike_model: string
          bike_variant?: string | null
          chassis_no?: string | null
          created_by?: string | null
          customer_id?: string | null
          discount?: number | null
          engine_no?: string | null
          ews?: number
          id?: string
          insurance?: number
          invoice_no: string
          notes?: string | null
          payment_mode?: string | null
          registration_no?: string | null
          rto?: number
          sale_price: number
          sold_at?: string
          tax?: number | null
          total: number
        }
        Update: {
          bike_id?: string | null
          bike_model?: string
          bike_variant?: string | null
          chassis_no?: string | null
          created_by?: string | null
          customer_id?: string | null
          discount?: number | null
          engine_no?: string | null
          ews?: number
          id?: string
          insurance?: number
          invoice_no?: string
          notes?: string | null
          payment_mode?: string | null
          registration_no?: string | null
          rto?: number
          sale_price?: number
          sold_at?: string
          tax?: number | null
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "bike_sales_bike_id_fkey"
            columns: ["bike_id"]
            isOneToOne: false
            referencedRelation: "bike_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bike_sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      bike_stock: {
        Row: {
          chassis_no: string | null
          color: string | null
          cost_price: number | null
          created_at: string
          engine_no: string | null
          id: string
          model: string
          photo_url: string | null
          price: number
          received_at: string | null
          status: string
          variant: string | null
        }
        ComputedFields: never
        Insert: {
          chassis_no?: string | null
          color?: string | null
          cost_price?: number | null
          created_at?: string
          engine_no?: string | null
          id?: string
          model: string
          photo_url?: string | null
          price?: number
          received_at?: string | null
          status?: string
          variant?: string | null
        }
        Update: {
          chassis_no?: string | null
          color?: string | null
          cost_price?: number | null
          created_at?: string
          engine_no?: string | null
          id?: string
          model?: string
          photo_url?: string | null
          price?: number
          received_at?: string | null
          status?: string
          variant?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          created_at: string
          id: string
          message: NonNullable<Json>
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: NonNullable<Json>
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: NonNullable<Json>
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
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
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
        }
        Relationships: []
      }
      model_catalog: {
        Row: {
          available: boolean
          colors: string[]
          created_at: string
          id: string
          model: string
          model_3d_url: string | null
          photo_url: string | null
          photos: string[]
          price: number | null
          sort_order: number
          updated_at: string
          variant: string | null
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          colors?: string[]
          created_at?: string
          id?: string
          model: string
          model_3d_url?: string | null
          photo_url?: string | null
          photos?: string[]
          price?: number | null
          sort_order?: number
          updated_at?: string
          variant?: string | null
        }
        Update: {
          available?: boolean
          colors?: string[]
          created_at?: string
          id?: string
          model?: string
          model_3d_url?: string | null
          photo_url?: string | null
          photos?: string[]
          price?: number | null
          sort_order?: number
          updated_at?: string
          variant?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          photo_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          photo_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          photo_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      service_bookings: {
        Row: {
          bike_model: string
          complaints: string | null
          created_at: string
          customer_name: string
          id: string
          phone: string
          preferred_date: string
          registration_no: string | null
          staff_notes: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bike_model: string
          complaints?: string | null
          created_at?: string
          customer_name: string
          id?: string
          phone: string
          preferred_date: string
          registration_no?: string | null
          staff_notes?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bike_model?: string
          complaints?: string | null
          created_at?: string
          customer_name?: string
          id?: string
          phone?: string
          preferred_date?: string
          registration_no?: string | null
          staff_notes?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          bike_model: string | null
          complaints: string | null
          created_by: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          invoice_no: string
          km_reading: number | null
          labor_cost: number | null
          parts_cost: number | null
          parts_used: Json | null
          registration_no: string | null
          service_date: string
          service_type: string | null
          total: number
          work_done: string | null
        }
        ComputedFields: never
        Insert: {
          bike_model?: string | null
          complaints?: string | null
          created_by?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          invoice_no: string
          km_reading?: number | null
          labor_cost?: number | null
          parts_cost?: number | null
          parts_used?: Json | null
          registration_no?: string | null
          service_date?: string
          service_type?: string | null
          total: number
          work_done?: string | null
        }
        Update: {
          bike_model?: string | null
          complaints?: string | null
          created_by?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          invoice_no?: string
          km_reading?: number | null
          labor_cost?: number | null
          parts_cost?: number | null
          parts_used?: Json | null
          registration_no?: string | null
          service_date?: string
          service_type?: string | null
          total?: number
          work_done?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "services_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_settings: {
        Row: {
          address: string
          daily_booking_limit: number
          id: number
          landmark: string
          logo_url: string | null
          name: string
          phone: string
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          daily_booking_limit?: number
          id?: number
          landmark?: string
          logo_url?: string | null
          name?: string
          phone?: string
          tagline?: string
          updated_at?: string
        }
        Update: {
          address?: string
          daily_booking_limit?: number
          id?: number
          landmark?: string
          logo_url?: string | null
          name?: string
          phone?: string
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      spare_sales: {
        Row: {
          created_by: string | null
          customer_name: string
          customer_phone: string | null
          discount: number | null
          id: string
          invoice_no: string
          items: NonNullable<Json>
          payment_mode: string | null
          sold_at: string
          subtotal: number
          total: number
        }
        ComputedFields: never
        Insert: {
          created_by?: string | null
          customer_name: string
          customer_phone?: string | null
          discount?: number | null
          id?: string
          invoice_no: string
          items?: NonNullable<Json>
          payment_mode?: string | null
          sold_at?: string
          subtotal: number
          total: number
        }
        Update: {
          created_by?: string | null
          customer_name?: string
          customer_phone?: string | null
          discount?: number | null
          id?: string
          invoice_no?: string
          items?: NonNullable<Json>
          payment_mode?: string | null
          sold_at?: string
          subtotal?: number
          total?: number
        }
        Relationships: []
      }
      spares_stock: {
        Row: {
          category: string | null
          cost_price: number | null
          created_at: string
          id: string
          min_quantity: number | null
          name: string
          part_no: string | null
          photo_url: string | null
          quantity: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          cost_price?: number | null
          created_at?: string
          id?: string
          min_quantity?: number | null
          name: string
          part_no?: string | null
          photo_url?: string | null
          quantity?: number
          unit_price?: number
        }
        Update: {
          category?: string | null
          cost_price?: number | null
          created_at?: string
          id?: string
          min_quantity?: number | null
          name?: string
          part_no?: string | null
          photo_url?: string | null
          quantity?: number
          unit_price?: number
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bike_catalog: {
        Args: Record<PropertyKey, never>
        Returns: {
          color: string
          id: string
          model: string
          photo_url: string
          price: number
          status: string
          variant: string
        }[]
      }
      booking_day_status: {
        Args: { _date: string }
        Returns: {
          booked: number
          capacity: number
          day: string
          is_full: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "owner" | "staff" | "customer"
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
      app_role: ["owner", "staff", "customer"],
    },
  },
} as const

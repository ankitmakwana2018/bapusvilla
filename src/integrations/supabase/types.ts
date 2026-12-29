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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      amenities: {
        Row: {
          category: string | null
          icon: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          category?: string | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      booking_email_log: {
        Row: {
          booking_id: string
          created_at: string
          dedupe_key: string
          error: string | null
          event: string
          id: string
          recipient: string
          status: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          dedupe_key?: string
          error?: string | null
          event: string
          id?: string
          recipient: string
          status?: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          dedupe_key?: string
          error?: string | null
          event?: string
          id?: string
          recipient?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_email_log_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          cancelled_at: string | null
          cancelled_by: string | null
          check_in: string
          check_out: string
          commission_amount: number
          commission_percentage: number
          created_at: string
          discount_amount: number
          discount_reason: string | null
          extra_bed_total: number
          guest_allocation: number[] | null
          guest_email: string
          guest_name: string
          guest_phone: string | null
          guests_count: number
          id: string
          meal_details: NonNullable<Json>
          meal_total: number
          original_total_amount: number | null
          owner_amount: number
          payment_status: string
          property_id: string
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          razorpay_refund_id: string | null
          refund_amount: number | null
          refund_error: string | null
          refund_percentage: number | null
          refund_status: string | null
          refunded_at: string | null
          room_count: number
          room_type_id: string
          selected_meals: string[]
          special_requests: string | null
          status: string
          subtotal_amount: number
          tax_amount: number
          total_amount: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          check_in: string
          check_out: string
          commission_amount?: number
          commission_percentage?: number
          created_at?: string
          discount_amount?: number
          discount_reason?: string | null
          extra_bed_total?: number
          guest_allocation?: number[] | null
          guest_email: string
          guest_name: string
          guest_phone?: string | null
          guests_count?: number
          id?: string
          meal_details?: NonNullable<Json>
          meal_total?: number
          original_total_amount?: number | null
          owner_amount?: number
          payment_status?: string
          property_id: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_refund_id?: string | null
          refund_amount?: number | null
          refund_error?: string | null
          refund_percentage?: number | null
          refund_status?: string | null
          refunded_at?: string | null
          room_count?: number
          room_type_id: string
          selected_meals?: string[]
          special_requests?: string | null
          status?: string
          subtotal_amount?: number
          tax_amount?: number
          total_amount: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancelled_at?: string | null
          cancelled_by?: string | null
          check_in?: string
          check_out?: string
          commission_amount?: number
          commission_percentage?: number
          created_at?: string
          discount_amount?: number
          discount_reason?: string | null
          extra_bed_total?: number
          guest_allocation?: number[] | null
          guest_email?: string
          guest_name?: string
          guest_phone?: string | null
          guests_count?: number
          id?: string
          meal_details?: NonNullable<Json>
          meal_total?: number
          original_total_amount?: number | null
          owner_amount?: number
          payment_status?: string
          property_id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_refund_id?: string | null
          refund_amount?: number | null
          refund_error?: string | null
          refund_percentage?: number | null
          refund_status?: string | null
          refunded_at?: string | null
          room_count?: number
          room_type_id?: string
          selected_meals?: string[]
          special_requests?: string | null
          status?: string
          subtotal_amount?: number
          tax_amount?: number
          total_amount?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_room_type_id_fkey"
            columns: ["room_type_id"]
            isOneToOne: false
            referencedRelation: "room_types"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          email_status: string
          id: string
          message: string
          name: string
          phone: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          email_status?: string
          id?: string
          message: string
          name: string
          phone?: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          email_status?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          subject?: string
        }
        Relationships: []
      }
      daily_booking_summaries: {
        Row: {
          failure_message: string | null
          generated_at: string | null
          metrics: NonNullable<Json>
          snapshot_at: string
          status: string
          summary: string | null
          summary_date: string
        }
        ComputedFields: never
        Insert: {
          failure_message?: string | null
          generated_at?: string | null
          metrics: NonNullable<Json>
          snapshot_at?: string
          status: string
          summary?: string | null
          summary_date: string
        }
        Update: {
          failure_message?: string | null
          generated_at?: string | null
          metrics?: NonNullable<Json>
          snapshot_at?: string
          status?: string
          summary?: string | null
          summary_date?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          booking_id: string
          created_at: string
          id: string
          read_at: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          type?: string
          user_id: string
        }
        Update: {
          booking_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_active: boolean
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string
          city: string
          commission_percentage: number
          contact_email: string | null
          contact_phone: string | null
          country: string
          cover_image: string | null
          created_at: string
          description: string | null
          google_map_link: string | null
          id: string
          is_featured: boolean | null
          is_published: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          owner_id: string
          property_type: string
          rating: number | null
          review_count: number | null
          state: string | null
          status: string | null
          updated_at: string
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          commission_percentage?: number
          contact_email?: string | null
          contact_phone?: string | null
          country: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          google_map_link?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_id: string
          property_type?: string
          rating?: number | null
          review_count?: number | null
          state?: string | null
          status?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Update: {
          address?: string
          city?: string
          commission_percentage?: number
          contact_email?: string | null
          contact_phone?: string | null
          country?: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          google_map_link?: string | null
          id?: string
          is_featured?: boolean | null
          is_published?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_id?: string
          property_type?: string
          rating?: number | null
          review_count?: number | null
          state?: string | null
          status?: string | null
          updated_at?: string
          zip_code?: string | null
        }
        Relationships: []
      }
      property_amenities: {
        Row: {
          amenity_id: string
          id: string
          property_id: string
        }
        ComputedFields: never
        Insert: {
          amenity_id: string
          id?: string
          property_id: string
        }
        Update: {
          amenity_id?: string
          id?: string
          property_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_amenities_amenity_id_fkey"
            columns: ["amenity_id"]
            isOneToOne: false
            referencedRelation: "amenities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_amenities_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_commissions: {
        Row: {
          commission_percentage: number
          property_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_percentage?: number
          property_id: string
          updated_at?: string
        }
        Update: {
          commission_percentage?: number
          property_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_commissions_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: true
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_images: {
        Row: {
          caption: string | null
          created_at: string
          display_order: number | null
          id: string
          image_url: string
          is_primary: boolean | null
          property_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          image_url: string
          is_primary?: boolean | null
          property_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          image_url?: string
          is_primary?: boolean | null
          property_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_images_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      property_review_notifications: {
        Row: {
          created_at: string
          id: string
          property_id: string
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          read_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_review_notifications_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "property_review_notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room_pricing: {
        Row: {
          created_at: string
          end_date: string
          id: string
          label: string | null
          price: number
          room_type_id: string
          start_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          label?: string | null
          price: number
          room_type_id: string
          start_date: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          label?: string | null
          price?: number
          room_type_id?: string
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_pricing_room_type_id_fkey"
            columns: ["room_type_id"]
            isOneToOne: false
            referencedRelation: "room_types"
            referencedColumns: ["id"]
          },
        ]
      }
      room_types: {
        Row: {
          base_price: number
          bed_type: string | null
          created_at: string
          description: string | null
          extra_bed_price: number
          id: string
          image_url: string | null
          max_occupancy: number
          meal_options: NonNullable<Json>
          name: string
          property_id: string
          room_size: string | null
          total_rooms: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_price: number
          bed_type?: string | null
          created_at?: string
          description?: string | null
          extra_bed_price?: number
          id?: string
          image_url?: string | null
          max_occupancy?: number
          meal_options?: NonNullable<Json>
          name: string
          property_id: string
          room_size?: string | null
          total_rooms?: number
          updated_at?: string
        }
        Update: {
          base_price?: number
          bed_type?: string | null
          created_at?: string
          description?: string | null
          extra_bed_price?: number
          id?: string
          image_url?: string | null
          max_occupancy?: number
          meal_options?: NonNullable<Json>
          name?: string
          property_id?: string
          room_size?: string | null
          total_rooms?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_types_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_assign_role: {
        Args: {
          target_role: Database["public"]["Enums"]["app_role"]
          target_user_id: string
        }
        Returns: undefined
      }
      admin_cancel_booking: {
        Args: { _booking_id: string; _refund_percentage: number }
        Returns: Json
      }
      admin_set_user_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _target_user_id: string
        }
        Returns: undefined
      }
      booking_refund_percentage: {
        Args: { _at?: string; _check_in: string }
        Returns: number
      }
      booking_report: {
        Args: { _basis?: string; _from: string; _to: string }
        Returns: Json
      }
      cancel_booking_with_refund: {
        Args: { _booking_id: string }
        Returns: Json
      }
      cancel_my_booking: { Args: { _booking_id: string }; Returns: undefined }
      complete_booking: { Args: { _booking_id: string }; Returns: undefined }
      confirm_booking: {
        Args: {
          _booking_id: string
          _discount_reason?: string
          _final_price?: number
        }
        Returns: Json
      }
      daily_booking_metrics: {
        Args: { _at: string; _day: string }
        Returns: Json
      }
      edit_and_resume_my_booking: {
        Args: {
          _booking_id: string
          _check_in: string
          _check_out: string
          _guest_email: string
          _guest_name: string
          _guest_phone: string
          _guests_count: number
          _room_count: number
          _room_type_id: string
          _selected_meals: string[]
          _special_requests: string
        }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      listed_amount: {
        Args: { _amount: number; _pct: number }
        Returns: number
      }
      listed_property_prices: {
        Args: Record<PropertyKey, never>
        Returns: {
          price_from: number
          property_id: string
        }[]
      }
      listed_room_pricing: {
        Args: { _property_id: string }
        Returns: {
          created_at: string
          end_date: string
          id: string
          label: string
          price: number
          room_type_id: string
          start_date: string
        }[]
      }
      listed_rooms: {
        Args: { _property_id: string }
        Returns: {
          base_price: number
          bed_type: string
          created_at: string
          description: string
          extra_bed_price: number
          id: string
          image_url: string
          max_occupancy: number
          meal_options: Json
          name: string
          property_id: string
          room_size: string
          total_rooms: number
        }[]
      }
      my_bookings: {
        Args: Record<PropertyKey, never>
        Returns: {
          check_in: string
          check_out: string
          created_at: string
          discount_amount: number
          extra_bed_total: number
          guest_allocation: number[]
          guest_email: string
          guest_name: string
          guest_phone: string
          guests_count: number
          id: string
          meal_details: Json
          meal_total: number
          original_total_amount: number
          payment_status: string
          property: Json
          property_id: string
          refund_amount: number
          refund_percentage: number
          refund_status: string
          room_count: number
          room_name: string
          room_type_id: string
          selected_meals: string[]
          special_requests: string
          status: string
          subtotal_amount: number
          tax_amount: number
          total_amount: number
        }[]
      }
      my_dashboard_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          booking_id: string
          check_in: string
          check_out: string
          created_at: string
          guest_name: string
          id: string
          property_id: string
          property_name: string
          read_at: string
          status: string
          type: string
        }[]
      }
      my_notifications: {
        Args: Record<PropertyKey, never>
        Returns: {
          booking_id: string
          check_in: string
          check_out: string
          created_at: string
          guest_name: string
          id: string
          property_name: string
          read_at: string
          status: string
          type: string
        }[]
      }
      owner_bookings: {
        Args: Record<PropertyKey, never>
        Returns: {
          check_in: string
          check_out: string
          created_at: string
          guest_allocation: number[]
          guest_email: string
          guest_name: string
          guest_phone: string
          guests_count: number
          id: string
          owner_amount: number
          payment_status: string
          property_city: string
          property_id: string
          property_name: string
          property_state: string
          room_count: number
          room_name: string
          room_type_id: string
          selected_meals: string[]
          special_requests: string
          status: string
        }[]
      }
      reject_booking: { Args: { _booking_id: string }; Returns: undefined }
      resume_my_booking: { Args: { _booking_id: string }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "property_owner" | "guest" | "super_admin"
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
      app_role: ["admin", "property_owner", "guest", "super_admin"],
    },
  },
} as const

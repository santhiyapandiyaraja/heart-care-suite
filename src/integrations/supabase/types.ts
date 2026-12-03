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
      consultation_sessions: {
        Row: {
          amount_inr: number
          call_duration_seconds: number | null
          call_id: string | null
          call_status: string
          created_at: string
          doctor_id: string
          doctor_name: string
          duration_minutes: number
          ended_at: string | null
          expires_at: string | null
          failure_reason: string | null
          id: string
          mode: string
          patient_id: string
          payment_id: string | null
          payment_order_id: string | null
          payment_provider: string
          payment_status: string
          started_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_inr: number
          call_duration_seconds?: number | null
          call_id?: string | null
          call_status?: string
          created_at?: string
          doctor_id: string
          doctor_name: string
          duration_minutes: number
          ended_at?: string | null
          expires_at?: string | null
          failure_reason?: string | null
          id?: string
          mode?: string
          patient_id: string
          payment_id?: string | null
          payment_order_id?: string | null
          payment_provider?: string
          payment_status?: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_inr?: number
          call_duration_seconds?: number | null
          call_id?: string | null
          call_status?: string
          created_at?: string
          doctor_id?: string
          doctor_name?: string
          duration_minutes?: number
          ended_at?: string | null
          expires_at?: string | null
          failure_reason?: string | null
          id?: string
          mode?: string
          patient_id?: string
          payment_id?: string | null
          payment_order_id?: string | null
          payment_provider?: string
          payment_status?: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultation_sessions_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      consultations: {
        Row: {
          amount_inr: number
          created_at: string
          doctor_id: string | null
          doctor_name: string
          doctor_phone: string | null
          doctor_slug: string
          id: string
          notes: string | null
          patient_id: string
          patient_name: string | null
          patient_phone: string | null
          payment_id: string | null
          payment_method: string
          payment_order_id: string | null
          payment_ref: string | null
          payment_status: string
          payment_verified_at: string | null
          risk_level: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_inr?: number
          created_at?: string
          doctor_id?: string | null
          doctor_name: string
          doctor_phone?: string | null
          doctor_slug: string
          id?: string
          notes?: string | null
          patient_id: string
          patient_name?: string | null
          patient_phone?: string | null
          payment_id?: string | null
          payment_method?: string
          payment_order_id?: string | null
          payment_ref?: string | null
          payment_status?: string
          payment_verified_at?: string | null
          risk_level?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_inr?: number
          created_at?: string
          doctor_id?: string | null
          doctor_name?: string
          doctor_phone?: string | null
          doctor_slug?: string
          id?: string
          notes?: string | null
          patient_id?: string
          patient_name?: string | null
          patient_phone?: string | null
          payment_id?: string | null
          payment_method?: string
          payment_order_id?: string | null
          payment_ref?: string | null
          payment_status?: string
          payment_verified_at?: string | null
          risk_level?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consultations_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          active: boolean
          city: string | null
          created_at: string
          exp: string | null
          fee_appointment_inr: number
          fee_call_15_inr: number
          fee_call_30_inr: number
          id: string
          name: string
          phone_e164: string | null
          phone_verified: boolean
          rating: number
          role: string
          slug: string
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          city?: string | null
          created_at?: string
          exp?: string | null
          fee_appointment_inr?: number
          fee_call_15_inr?: number
          fee_call_30_inr?: number
          id?: string
          name: string
          phone_e164?: string | null
          phone_verified?: boolean
          rating?: number
          role?: string
          slug: string
          tags?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          city?: string | null
          created_at?: string
          exp?: string | null
          fee_appointment_inr?: number
          fee_call_15_inr?: number
          fee_call_30_inr?: number
          id?: string
          name?: string
          phone_e164?: string | null
          phone_verified?: boolean
          rating?: number
          role?: string
          slug?: string
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      emergency_events: {
        Row: {
          contact_status: string
          created_at: string
          facility_distance_km: number | null
          facility_id: string | null
          facility_name: string | null
          facility_phone: string | null
          id: string
          latitude: number | null
          location_label: string | null
          longitude: number | null
          notification_status: string
          patient_id: string
          resolved_at: string | null
        }
        ComputedFields: never
        Insert: {
          contact_status?: string
          created_at?: string
          facility_distance_km?: number | null
          facility_id?: string | null
          facility_name?: string | null
          facility_phone?: string | null
          id?: string
          latitude?: number | null
          location_label?: string | null
          longitude?: number | null
          notification_status?: string
          patient_id: string
          resolved_at?: string | null
        }
        Update: {
          contact_status?: string
          created_at?: string
          facility_distance_km?: number | null
          facility_id?: string | null
          facility_name?: string | null
          facility_phone?: string | null
          id?: string
          latitude?: number | null
          location_label?: string | null
          longitude?: number | null
          notification_status?: string
          patient_id?: string
          resolved_at?: string | null
        }
        Relationships: []
      }
      phone_verifications: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          expires_at: string
          last_sent_at: string
          phone_e164: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          expires_at: string
          last_sent_at?: string
          phone_e164: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          expires_at?: string
          last_sent_at?: string
          phone_e164?: string
          user_id?: string
        }
        Relationships: []
      }
      predictions: {
        Row: {
          age: number
          ca: number
          chol: number
          cp: number
          created_at: string
          exang: number
          fbs: number
          id: string
          model_version: string
          notes: string | null
          oldpeak: number
          patient_name: string | null
          prediction: number
          restecg: number
          risk_level: Database["public"]["Enums"]["risk_level"]
          risk_score: number
          sex: number
          slope: number
          thal: number
          thalach: number
          trestbps: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age: number
          ca: number
          chol: number
          cp: number
          created_at?: string
          exang: number
          fbs: number
          id?: string
          model_version?: string
          notes?: string | null
          oldpeak: number
          patient_name?: string | null
          prediction: number
          restecg: number
          risk_level: Database["public"]["Enums"]["risk_level"]
          risk_score: number
          sex: number
          slope: number
          thal: number
          thalach: number
          trestbps: number
          user_id: string
        }
        Update: {
          age?: number
          ca?: number
          chol?: number
          cp?: number
          created_at?: string
          exang?: number
          fbs?: number
          id?: string
          model_version?: string
          notes?: string | null
          oldpeak?: number
          patient_name?: string | null
          prediction?: number
          restecg?: number
          risk_level?: Database["public"]["Enums"]["risk_level"]
          risk_score?: number
          sex?: number
          slope?: number
          thal?: number
          thalach?: number
          trestbps?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          blood_group: string | null
          created_at: string
          dob: string | null
          email: string | null
          emergency_contact: string | null
          full_name: string
          gender: string | null
          id: string
          medical_history: string | null
          phone: string | null
          phone_verified: boolean
          phone_verified_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          avatar_url?: string | null
          blood_group?: string | null
          created_at?: string
          dob?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name?: string
          gender?: string | null
          id: string
          medical_history?: string | null
          phone?: string | null
          phone_verified?: boolean
          phone_verified_at?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          blood_group?: string | null
          created_at?: string
          dob?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          phone?: string | null
          phone_verified?: boolean
          phone_verified_at?: string | null
          updated_at?: string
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
      [_ in never]: never
    }
    Enums: {
      app_role: "patient" | "doctor" | "admin"
      risk_level: "low" | "medium" | "high"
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
      app_role: ["patient", "doctor", "admin"],
      risk_level: ["low", "medium", "high"],
    },
  },
} as const

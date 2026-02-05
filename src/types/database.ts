export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      attorneys: {
        Row: {
          id: string
          user_id: string
          email: string
          full_name: string | null
          bar_number: string | null
          bar_state: string | null
          bar_verified: boolean
          jurisdictions: string[]
          specializations: string[]
          availability_start: string | null
          availability_end: string | null
          availability_days: string[]
          tier_commitment: 'standard' | 'priority' | 'live'
          max_cases_per_month: number
          current_month_rejections: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          email: string
          full_name?: string | null
          bar_number?: string | null
          bar_state?: string | null
          bar_verified?: boolean
          jurisdictions?: string[]
          specializations?: string[]
          availability_start?: string | null
          availability_end?: string | null
          availability_days?: string[]
          tier_commitment?: 'standard' | 'priority' | 'live'
          max_cases_per_month?: number
          current_month_rejections?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          email?: string
          full_name?: string | null
          bar_number?: string | null
          bar_state?: string | null
          bar_verified?: boolean
          jurisdictions?: string[]
          specializations?: string[]
          availability_start?: string | null
          availability_end?: string | null
          availability_days?: string[]
          tier_commitment?: 'standard' | 'priority' | 'live'
          max_cases_per_month?: number
          current_month_rejections?: number
          created_at?: string
          updated_at?: string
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
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Attorney = Database['public']['Tables']['attorneys']['Row']
export type AttorneyInsert = Database['public']['Tables']['attorneys']['Insert']
export type AttorneyUpdate = Database['public']['Tables']['attorneys']['Update']

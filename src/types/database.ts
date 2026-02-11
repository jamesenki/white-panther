export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

// Custom types for AI case notes
export type LegalIssue = {
  issue: string
  severity: 'low' | 'medium' | 'high'
  explanation: string
}

export type TimelineEvent = {
  time: string
  event: string
}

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
          practice_location_lat: number | null
          practice_location_lng: number | null
          max_distance_miles: number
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
          practice_location_lat?: number | null
          practice_location_lng?: number | null
          max_distance_miles?: number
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
          practice_location_lat?: number | null
          practice_location_lng?: number | null
          max_distance_miles?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          id: string
          user_id: string | null
          email: string | null
          full_name: string | null
          phone: string | null
          language_preference: string
          tier: 'standard' | 'premium'
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          email?: string | null
          full_name?: string | null
          phone?: string | null
          language_preference?: string
          tier?: 'standard' | 'premium'
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          email?: string | null
          full_name?: string | null
          phone?: string | null
          language_preference?: string
          tier?: 'standard' | 'premium'
          created_at?: string
        }
        Relationships: []
      }
      cases: {
        Row: {
          id: string
          user_id: string
          attorney_id: string | null
          incident_type: string | null
          incident_timestamp: string | null
          incident_location_lat: number | null
          incident_location_lng: number | null
          incident_location_address: string | null
          ai_summary: string | null
          ai_classification_confidence: number | null
          status: 'pending' | 'matched' | 'accepted' | 'live' | 'resolved' | 'closed' | 'rejected'
          matched_at: string | null
          accepted_at: string | null
          resolved_at: string | null
          client_tier: 'standard' | 'premium'
          matching_started_at: string | null
          matching_attempts: number
          sla_deadline: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          attorney_id?: string | null
          incident_type?: string | null
          incident_timestamp?: string | null
          incident_location_lat?: number | null
          incident_location_lng?: number | null
          incident_location_address?: string | null
          ai_summary?: string | null
          ai_classification_confidence?: number | null
          status?: 'pending' | 'matched' | 'accepted' | 'live' | 'resolved' | 'closed' | 'rejected'
          matched_at?: string | null
          accepted_at?: string | null
          resolved_at?: string | null
          client_tier?: 'standard' | 'premium'
          matching_started_at?: string | null
          matching_attempts?: number
          sla_deadline?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          attorney_id?: string | null
          incident_type?: string | null
          incident_timestamp?: string | null
          incident_location_lat?: number | null
          incident_location_lng?: number | null
          incident_location_address?: string | null
          ai_summary?: string | null
          ai_classification_confidence?: number | null
          status?: 'pending' | 'matched' | 'accepted' | 'live' | 'resolved' | 'closed' | 'rejected'
          matched_at?: string | null
          accepted_at?: string | null
          resolved_at?: string | null
          client_tier?: 'standard' | 'premium'
          matching_started_at?: string | null
          matching_attempts?: number
          sla_deadline?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      evidence: {
        Row: {
          id: string
          case_id: string
          type: 'video' | 'photo' | 'audio' | 'document'
          storage_key: string
          storage_url: string | null
          thumbnail_url: string | null
          duration_seconds: number | null
          file_size_bytes: number | null
          mime_type: string | null
          upload_status: 'uploading' | 'processing' | 'ready' | 'failed'
          metadata: Json
          created_at: string
          // Chain of custody fields (Phase 2)
          capture_gps_lat: number | null
          capture_gps_lng: number | null
          capture_timestamp: string | null
          sha256_hash: string | null
          client_reported_hash: string | null
          hash_verified: boolean
          cloudflare_video_id: string | null
          privilege_confirmed_at: string | null
          upload_started_at: string
          upload_completed_at: string | null
        }
        Insert: {
          id?: string
          case_id: string
          type: 'video' | 'photo' | 'audio' | 'document'
          storage_key: string
          storage_url?: string | null
          thumbnail_url?: string | null
          duration_seconds?: number | null
          file_size_bytes?: number | null
          mime_type?: string | null
          upload_status?: 'uploading' | 'processing' | 'ready' | 'failed'
          metadata?: Json
          created_at?: string
          // Chain of custody fields (Phase 2)
          capture_gps_lat?: number | null
          capture_gps_lng?: number | null
          capture_timestamp?: string | null
          sha256_hash?: string | null
          client_reported_hash?: string | null
          hash_verified?: boolean
          cloudflare_video_id?: string | null
          privilege_confirmed_at?: string | null
          upload_started_at?: string
          upload_completed_at?: string | null
        }
        Update: {
          id?: string
          case_id?: string
          type?: 'video' | 'photo' | 'audio' | 'document'
          storage_key?: string
          storage_url?: string | null
          thumbnail_url?: string | null
          duration_seconds?: number | null
          file_size_bytes?: number | null
          mime_type?: string | null
          upload_status?: 'uploading' | 'processing' | 'ready' | 'failed'
          metadata?: Json
          created_at?: string
          // Chain of custody fields (Phase 2)
          capture_gps_lat?: number | null
          capture_gps_lng?: number | null
          capture_timestamp?: string | null
          sha256_hash?: string | null
          client_reported_hash?: string | null
          hash_verified?: boolean
          cloudflare_video_id?: string | null
          privilege_confirmed_at?: string | null
          upload_started_at?: string
          upload_completed_at?: string | null
        }
        Relationships: []
      }
      emergency_contacts: {
        Row: {
          id: string
          user_id: string
          name: string
          phone: string
          relationship: string | null
          priority: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          phone: string
          relationship?: string | null
          priority?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          phone?: string
          relationship?: string | null
          priority?: number
          created_at?: string
        }
        Relationships: []
      }
      case_rejections: {
        Row: {
          id: string
          case_id: string
          attorney_id: string
          reason: string | null
          rejected_at: string
        }
        Insert: {
          id?: string
          case_id: string
          attorney_id: string
          reason?: string | null
          rejected_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          attorney_id?: string
          reason?: string | null
          rejected_at?: string
        }
        Relationships: []
      }
      ai_case_notes: {
        Row: {
          id: string
          case_id: string
          summary: string | null
          timeline: TimelineEvent[]
          key_facts: string[]
          recommended_actions: string[]
          legal_issues: LegalIssue[]
          client_exposure: string | null
          evidence_assessment: string | null
          model_used: string | null
          confidence_score: number | null
          generated_at: string
          attorney_reviewed: boolean
          attorney_notes: string | null
          reviewed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          case_id: string
          summary?: string | null
          timeline?: TimelineEvent[]
          key_facts?: string[]
          recommended_actions?: string[]
          legal_issues?: LegalIssue[]
          client_exposure?: string | null
          evidence_assessment?: string | null
          model_used?: string | null
          confidence_score?: number | null
          generated_at?: string
          attorney_reviewed?: boolean
          attorney_notes?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          summary?: string | null
          timeline?: TimelineEvent[]
          key_facts?: string[]
          recommended_actions?: string[]
          legal_issues?: LegalIssue[]
          client_exposure?: string | null
          evidence_assessment?: string | null
          model_used?: string | null
          confidence_score?: number | null
          generated_at?: string
          attorney_reviewed?: boolean
          attorney_notes?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'ai_case_notes_case_id_fkey'
            columns: ['case_id']
            referencedRelation: 'cases'
            referencedColumns: ['id']
          }
        ]
      }
      notification_subscriptions: {
        Row: {
          id: string
          attorney_id: string
          push_enabled: boolean
          push_subscription: Json | null
          sms_enabled: boolean
          sms_phone: string | null
          sms_verified: boolean
          email_enabled: boolean
          notify_new_matches: boolean
          notify_live_matches: boolean
          notify_case_updates: boolean
          quiet_hours_start: string | null
          quiet_hours_end: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          attorney_id: string
          push_enabled?: boolean
          push_subscription?: Json | null
          sms_enabled?: boolean
          sms_phone?: string | null
          sms_verified?: boolean
          email_enabled?: boolean
          notify_new_matches?: boolean
          notify_live_matches?: boolean
          notify_case_updates?: boolean
          quiet_hours_start?: string | null
          quiet_hours_end?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          attorney_id?: string
          push_enabled?: boolean
          push_subscription?: Json | null
          sms_enabled?: boolean
          sms_phone?: string | null
          sms_verified?: boolean
          email_enabled?: boolean
          notify_new_matches?: boolean
          notify_live_matches?: boolean
          notify_case_updates?: boolean
          quiet_hours_start?: string | null
          quiet_hours_end?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notification_subscriptions_attorney_id_fkey'
            columns: ['attorney_id']
            referencedRelation: 'attorneys'
            referencedColumns: ['id']
          }
        ]
      }
      notification_log: {
        Row: {
          id: string
          attorney_id: string
          case_id: string | null
          channel: 'push' | 'sms' | 'email'
          status: 'sent' | 'delivered' | 'failed' | 'clicked'
          message_type: string | null
          payload: Json | null
          sent_at: string
          delivered_at: string | null
          clicked_at: string | null
          error_message: string | null
        }
        Insert: {
          id?: string
          attorney_id: string
          case_id?: string | null
          channel: 'push' | 'sms' | 'email'
          status?: 'sent' | 'delivered' | 'failed' | 'clicked'
          message_type?: string | null
          payload?: Json | null
          sent_at?: string
          delivered_at?: string | null
          clicked_at?: string | null
          error_message?: string | null
        }
        Update: {
          id?: string
          attorney_id?: string
          case_id?: string | null
          channel?: 'push' | 'sms' | 'email'
          status?: 'sent' | 'delivered' | 'failed' | 'clicked'
          message_type?: string | null
          payload?: Json | null
          sent_at?: string
          delivered_at?: string | null
          clicked_at?: string | null
          error_message?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'notification_log_attorney_id_fkey'
            columns: ['attorney_id']
            referencedRelation: 'attorneys'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'notification_log_case_id_fkey'
            columns: ['case_id']
            referencedRelation: 'cases'
            referencedColumns: ['id']
          }
        ]
      }
      evidence_audit_log: {
        Row: {
          id: string
          evidence_id: string
          action: string
          actor_type: 'system' | 'client' | 'attorney' | 'admin'
          actor_id: string | null
          ip_address: string | null
          user_agent: string | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          evidence_id: string
          action: string
          actor_type: 'system' | 'client' | 'attorney' | 'admin'
          actor_id?: string | null
          ip_address?: string | null
          user_agent?: string | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          id?: string
          evidence_id?: string
          action?: string
          actor_type?: 'system' | 'client' | 'attorney' | 'admin'
          actor_id?: string | null
          ip_address?: string | null
          user_agent?: string | null
          metadata?: Json
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'evidence_audit_log_evidence_id_fkey'
            columns: ['evidence_id']
            referencedRelation: 'evidence'
            referencedColumns: ['id']
          }
        ]
      }
      upload_chunks: {
        Row: {
          id: string
          evidence_id: string
          chunk_index: number
          chunk_size_bytes: number
          chunk_hash: string
          uploaded_at: string
        }
        Insert: {
          id?: string
          evidence_id: string
          chunk_index: number
          chunk_size_bytes: number
          chunk_hash: string
          uploaded_at?: string
        }
        Update: {
          id?: string
          evidence_id?: string
          chunk_index?: number
          chunk_size_bytes?: number
          chunk_hash?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'upload_chunks_evidence_id_fkey'
            columns: ['evidence_id']
            referencedRelation: 'evidence'
            referencedColumns: ['id']
          }
        ]
      }
      matching_log: {
        Row: {
          id: string
          case_id: string
          attorney_id: string
          score: number
          score_breakdown: Json
          selected: boolean
          rejected: boolean
          created_at: string
        }
        Insert: {
          id?: string
          case_id: string
          attorney_id: string
          score: number
          score_breakdown?: Json
          selected?: boolean
          rejected?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          case_id?: string
          attorney_id?: string
          score?: number
          score_breakdown?: Json
          selected?: boolean
          rejected?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'matching_log_case_id_fkey'
            columns: ['case_id']
            referencedRelation: 'cases'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'matching_log_attorney_id_fkey'
            columns: ['attorney_id']
            referencedRelation: 'attorneys'
            referencedColumns: ['id']
          }
        ]
      }
      admin_audit_log: {
        Row: {
          id: string
          admin_user_id: string
          admin_email: string
          action: string
          entity_type: string
          entity_id: string | null
          previous_value: Json | null
          new_value: Json | null
          metadata: Json
          created_at: string
        }
        Insert: {
          id?: string
          admin_user_id: string
          admin_email: string
          action: string
          entity_type: string
          entity_id?: string | null
          previous_value?: Json | null
          new_value?: Json | null
          metadata?: Json
          created_at?: string
        }
        Update: {
          // Note: admin_audit_log is append-only, updates are blocked by trigger
          id?: string
          admin_user_id?: string
          admin_email?: string
          action?: string
          entity_type?: string
          entity_id?: string | null
          previous_value?: Json | null
          new_value?: Json | null
          metadata?: Json
          created_at?: string
        }
        Relationships: []
      }
      system_config: {
        Row: {
          id: string
          value: Json
          updated_by: string | null
          updated_at: string
          description: string | null
        }
        Insert: {
          id: string
          value: Json
          updated_by?: string | null
          updated_at?: string
          description?: string | null
        }
        Update: {
          id?: string
          value?: Json
          updated_by?: string | null
          updated_at?: string
          description?: string | null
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

// Convenience type exports
export type Attorney = Database['public']['Tables']['attorneys']['Row']
export type AttorneyInsert = Database['public']['Tables']['attorneys']['Insert']
export type AttorneyUpdate = Database['public']['Tables']['attorneys']['Update']

export type User = Database['public']['Tables']['users']['Row']
export type UserInsert = Database['public']['Tables']['users']['Insert']
export type UserUpdate = Database['public']['Tables']['users']['Update']

export type Case = Database['public']['Tables']['cases']['Row']
export type CaseInsert = Database['public']['Tables']['cases']['Insert']
export type CaseUpdate = Database['public']['Tables']['cases']['Update']

export type Evidence = Database['public']['Tables']['evidence']['Row']
export type EvidenceInsert = Database['public']['Tables']['evidence']['Insert']
export type EvidenceUpdate = Database['public']['Tables']['evidence']['Update']

export type EmergencyContact = Database['public']['Tables']['emergency_contacts']['Row']
export type EmergencyContactInsert = Database['public']['Tables']['emergency_contacts']['Insert']
export type EmergencyContactUpdate = Database['public']['Tables']['emergency_contacts']['Update']

export type CaseRejection = Database['public']['Tables']['case_rejections']['Row']
export type CaseRejectionInsert = Database['public']['Tables']['case_rejections']['Insert']
export type CaseRejectionUpdate = Database['public']['Tables']['case_rejections']['Update']

export type AICaseNotes = Database['public']['Tables']['ai_case_notes']['Row']
export type AICaseNotesInsert = Database['public']['Tables']['ai_case_notes']['Insert']
export type AICaseNotesUpdate = Database['public']['Tables']['ai_case_notes']['Update']

export type NotificationSubscription = Database['public']['Tables']['notification_subscriptions']['Row']
export type NotificationSubscriptionInsert = Database['public']['Tables']['notification_subscriptions']['Insert']
export type NotificationSubscriptionUpdate = Database['public']['Tables']['notification_subscriptions']['Update']

export type NotificationLog = Database['public']['Tables']['notification_log']['Row']
export type NotificationLogInsert = Database['public']['Tables']['notification_log']['Insert']
export type NotificationLogUpdate = Database['public']['Tables']['notification_log']['Update']

export type EvidenceAuditLog = Database['public']['Tables']['evidence_audit_log']['Row']
export type EvidenceAuditLogInsert = Database['public']['Tables']['evidence_audit_log']['Insert']
export type EvidenceAuditLogUpdate = Database['public']['Tables']['evidence_audit_log']['Update']

export type UploadChunk = Database['public']['Tables']['upload_chunks']['Row']
export type UploadChunkInsert = Database['public']['Tables']['upload_chunks']['Insert']
export type UploadChunkUpdate = Database['public']['Tables']['upload_chunks']['Update']

export type MatchingLog = Database['public']['Tables']['matching_log']['Row']
export type MatchingLogInsert = Database['public']['Tables']['matching_log']['Insert']
export type MatchingLogUpdate = Database['public']['Tables']['matching_log']['Update']

export type AdminAuditLog = Database['public']['Tables']['admin_audit_log']['Row']
export type AdminAuditLogInsert = Database['public']['Tables']['admin_audit_log']['Insert']

export type SystemConfig = Database['public']['Tables']['system_config']['Row']
export type SystemConfigInsert = Database['public']['Tables']['system_config']['Insert']
export type SystemConfigUpdate = Database['public']['Tables']['system_config']['Update']

// Composite types for different views

// Case with limited info (for list view - no PII before acceptance)
export type CaseWithLimitedInfo = Case & {
  evidence_count: number
}

// Case with full info (for detail view after acceptance - includes user + emergency contacts)
export type CaseWithFullInfo = Case & {
  user: User | null
  emergency_contacts: EmergencyContact[]
  evidence: Evidence[]
}

// Case status type
export type CaseStatus = Case['status']

// Incident type for categorization
export type IncidentType =
  | 'traffic_stop'
  | 'arrest'
  | 'protest'
  | 'ice_encounter'
  | 'workplace_raid'
  | 'other'

// Attorney tier type
export type AttorneyTier = Attorney['tier_commitment']

// Client tier type
export type ClientTier = User['tier']

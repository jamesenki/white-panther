import { supabase } from '@/lib/supabase'
import type {
  Case,
  CaseStatus,
  Attorney,
  Evidence,
  CaseInsert,
} from '@/types/database'

export interface CaseWithAttorney extends Case {
  attorney: Pick<Attorney, 'id' | 'full_name' | 'specializations'> | null
}

export interface CaseWithFullInfo extends Case {
  attorney: Pick<Attorney, 'id' | 'full_name' | 'specializations'> | null
  evidence: Evidence[]
}

export interface CaseStatusInfo {
  status: CaseStatus
  attorney: Pick<Attorney, 'id' | 'full_name' | 'specializations'> | null
  matchedAt: string | null
  acceptedAt: string | null
}

/**
 * Create a new case.
 * This is typically called when starting a recording.
 */
export async function createCase(data: {
  incidentTimestamp: string
  incidentLocationLat: number
  incidentLocationLng: number
}): Promise<Case> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const insertData: CaseInsert = {
    user_id: user.id,
    incident_timestamp: data.incidentTimestamp,
    incident_location_lat: data.incidentLocationLat,
    incident_location_lng: data.incidentLocationLng,
    status: 'pending',
  }

  const { data: caseData, error } = await supabase
    .from('cases')
    .insert(insertData)
    .select()
    .single()

  if (error) {
    throw new Error(error.message)
  }

  return caseData
}

// Helper type for the raw Supabase join result
type AttorneyJoinResult = { id: string; full_name: string | null; specializations: string[] }

/**
 * Get all cases for the current user.
 * Sorted by created_at descending (newest first).
 */
export async function getCases(): Promise<CaseWithAttorney[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: cases, error } = await supabase
    .from('cases')
    .select(
      `
      *,
      attorney:attorneys(id, full_name, specializations)
    `
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message)
  }

  // Transform the attorney array to a single object (Supabase returns array for joins)
  return (cases || []).map((caseData) => {
    const attorneyArray = caseData.attorney as AttorneyJoinResult[] | null
    return {
      ...caseData,
      attorney: attorneyArray && attorneyArray.length > 0 ? attorneyArray[0] : null,
    } as CaseWithAttorney
  })
}

/**
 * Get a single case by ID with full details.
 */
export async function getCase(id: string): Promise<CaseWithFullInfo> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select(
      `
      *,
      attorney:attorneys(id, full_name, specializations)
    `
    )
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (caseError) {
    throw new Error(caseError.message)
  }

  // Get evidence for the case
  const { data: evidence, error: evidenceError } = await supabase
    .from('evidence')
    .select('*')
    .eq('case_id', id)
    .order('created_at', { ascending: false })

  if (evidenceError) {
    throw new Error(evidenceError.message)
  }

  // Transform the attorney array to a single object
  const attorneyArray = caseData.attorney as AttorneyJoinResult[] | null

  return {
    ...caseData,
    attorney: attorneyArray && attorneyArray.length > 0 ? attorneyArray[0] : null,
    evidence: evidence || [],
  } as CaseWithFullInfo
}

/**
 * Get the status of a specific case.
 */
export async function getCaseStatus(id: string): Promise<CaseStatusInfo> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('Not authenticated')
  }

  const { data: caseData, error } = await supabase
    .from('cases')
    .select(
      `
      status,
      matched_at,
      accepted_at,
      attorney:attorneys(id, full_name, specializations)
    `
    )
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) {
    throw new Error(error.message)
  }

  // Transform the attorney array to a single object
  const attorneyArray = caseData.attorney as AttorneyJoinResult[] | null

  return {
    status: caseData.status,
    attorney: attorneyArray && attorneyArray.length > 0 ? attorneyArray[0] : null,
    matchedAt: caseData.matched_at,
    acceptedAt: caseData.accepted_at,
  }
}

/**
 * Subscribe to real-time updates for a case.
 * Returns a function to unsubscribe.
 */
export function subscribeToCaseUpdates(
  caseId: string,
  onUpdate: (caseData: Case) => void
): () => void {
  const subscription = supabase
    .channel(`case-${caseId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'cases',
        filter: `id=eq.${caseId}`,
      },
      (payload) => {
        onUpdate(payload.new as Case)
      }
    )
    .subscribe()

  return () => {
    subscription.unsubscribe()
  }
}

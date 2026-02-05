'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function markNotesReviewed(caseId: string) {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Get attorney profile
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    return { error: 'Attorney profile not found' }
  }

  // Get the case to verify ownership
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select('id, attorney_id, status')
    .eq('id', caseId)
    .single()

  if (caseError || !caseData) {
    return { error: 'Case not found' }
  }

  // Verify attorney has access to this case
  const hasAccess =
    caseData.attorney_id === attorney.id ||
    caseData.status === 'pending'

  if (!hasAccess) {
    return { error: 'You do not have access to this case' }
  }

  // Update the AI notes to mark as reviewed
  const { error: updateError } = await supabase
    .from('ai_case_notes')
    .update({
      attorney_reviewed: true,
      reviewed_at: new Date().toISOString(),
    })
    .eq('case_id', caseId)

  if (updateError) {
    return { error: 'Failed to mark notes as reviewed' }
  }

  revalidatePath(`/dashboard/cases/${caseId}`)

  return { success: true }
}

export async function saveAttorneyNotes(caseId: string, notes: string) {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Get attorney profile
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    return { error: 'Attorney profile not found' }
  }

  // Get the case to verify ownership
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select('id, attorney_id')
    .eq('id', caseId)
    .single()

  if (caseError || !caseData) {
    return { error: 'Case not found' }
  }

  // Only the assigned attorney can save notes
  if (caseData.attorney_id !== attorney.id) {
    return { error: 'You must accept the case before saving notes' }
  }

  // Update attorney notes
  const { error: updateError } = await supabase
    .from('ai_case_notes')
    .update({
      attorney_notes: notes,
    })
    .eq('case_id', caseId)

  if (updateError) {
    return { error: 'Failed to save notes' }
  }

  revalidatePath(`/dashboard/cases/${caseId}`)

  return { success: true }
}

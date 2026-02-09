'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getRejectionLimit } from '@/lib/case-utils'

export async function acceptCase(caseId: string, goLive: boolean = false) {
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
    .select('id, tier_commitment')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    return { error: 'Attorney profile not found' }
  }

  // Get the case
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select('id, status, client_tier, attorney_id')
    .eq('id', caseId)
    .single()

  if (caseError || !caseData) {
    return { error: 'Case not found' }
  }

  // Verify case is pending or matched to this attorney
  if (caseData.status !== 'pending' && caseData.status !== 'matched') {
    return { error: 'Case is not available for acceptance' }
  }

  if (caseData.status === 'matched' && caseData.attorney_id !== attorney.id) {
    return { error: 'Case is matched to another attorney' }
  }

  // Check tier compatibility for goLive
  if (goLive) {
    if (attorney.tier_commitment !== 'live') {
      return { error: 'Your tier does not support live sessions' }
    }
    if (caseData.client_tier !== 'premium') {
      return { error: 'Client tier does not support live sessions' }
    }
  }

  // Update the case
  const newStatus = goLive ? 'live' : 'accepted'
  const { error: updateError } = await supabase
    .from('cases')
    .update({
      status: newStatus,
      attorney_id: attorney.id,
      accepted_at: new Date().toISOString(),
      matched_at: caseData.status === 'pending' ? new Date().toISOString() : undefined,
    })
    .eq('id', caseId)

  if (updateError) {
    return { error: 'Failed to accept case' }
  }

  revalidatePath('/dashboard/cases')
  revalidatePath(`/dashboard/cases/${caseId}`)

  return { success: true, status: newStatus }
}

export async function rejectCase(caseId: string, reason?: string) {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Get attorney profile with rejection count
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id, tier_commitment, current_month_rejections')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    return { error: 'Attorney profile not found' }
  }

  // Check rejection limit
  const limit = getRejectionLimit(attorney.tier_commitment)
  if (attorney.current_month_rejections >= limit) {
    return {
      error: `You have reached your monthly rejection limit of ${limit}`,
      remaining: 0,
    }
  }

  // Get the case
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select('id, status, attorney_id')
    .eq('id', caseId)
    .single()

  if (caseError || !caseData) {
    return { error: 'Case not found' }
  }

  // Verify case is pending or matched to this attorney
  if (caseData.status !== 'pending' && caseData.status !== 'matched') {
    return { error: 'Case is not available for rejection' }
  }

  // Check if already rejected by this attorney
  const { data: existingRejection } = await supabase
    .from('case_rejections')
    .select('id')
    .eq('case_id', caseId)
    .eq('attorney_id', attorney.id)
    .single()

  if (existingRejection) {
    return { error: 'You have already rejected this case' }
  }

  // Insert rejection record
  const { error: rejectError } = await supabase.from('case_rejections').insert({
    case_id: caseId,
    attorney_id: attorney.id,
    reason: reason || null,
  })

  if (rejectError) {
    return { error: 'Failed to record rejection' }
  }

  // Increment attorney's rejection count
  const { error: countError } = await supabase
    .from('attorneys')
    .update({
      current_month_rejections: attorney.current_month_rejections + 1,
    })
    .eq('id', attorney.id)

  if (countError) {
    console.error('Failed to update rejection count:', countError)
  }

  // Trigger cascade matching to find next best attorney
  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const cascadeResponse = await fetch(`${appUrl}/api/matching/cascade`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ caseId }),
    })

    if (!cascadeResponse.ok) {
      console.error('Cascade matching failed:', await cascadeResponse.text())
      // Fall back to setting status to pending if cascade fails
      await supabase
        .from('cases')
        .update({
          status: 'pending',
          attorney_id: null,
          matched_at: null,
          sla_deadline: null,
        })
        .eq('id', caseId)
    } else {
      const cascadeResult = await cascadeResponse.json()
      console.log('Cascade matching result:', {
        cascaded: cascadeResult.cascaded,
        newAttorney: cascadeResult.match?.attorneyId,
      })
    }
  } catch (cascadeError) {
    console.error('Failed to trigger cascade matching:', cascadeError)
    // Fall back to setting status to pending
    await supabase
      .from('cases')
      .update({
        status: 'pending',
        attorney_id: null,
        matched_at: null,
        sla_deadline: null,
      })
      .eq('id', caseId)
  }

  revalidatePath('/dashboard/cases')

  const remaining = limit - (attorney.current_month_rejections + 1)
  return { success: true, remaining }
}

export async function resolveCase(caseId: string) {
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

  // Get the case and verify ownership
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select('id, status, attorney_id')
    .eq('id', caseId)
    .single()

  if (caseError || !caseData) {
    return { error: 'Case not found' }
  }

  if (caseData.attorney_id !== attorney.id) {
    return { error: 'You do not have access to this case' }
  }

  if (caseData.status !== 'accepted' && caseData.status !== 'live') {
    return { error: 'Case cannot be resolved in current status' }
  }

  // Update case status
  const { error: updateError } = await supabase
    .from('cases')
    .update({
      status: 'resolved',
      resolved_at: new Date().toISOString(),
    })
    .eq('id', caseId)

  if (updateError) {
    return { error: 'Failed to resolve case' }
  }

  revalidatePath('/dashboard/cases')
  revalidatePath(`/dashboard/cases/${caseId}`)

  return { success: true }
}

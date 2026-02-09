import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  findBestAttorney,
  calculateSlaDeadline,
  logMatchAttempt,
} from '@/lib/matching-algorithm'
import { notifyAttorneyOfMatch } from '@/lib/notifications'

/**
 * POST /api/matching/cascade
 *
 * Called when an attorney rejects a case. Finds the next best attorney.
 * This endpoint:
 * 1. Fetches case data
 * 2. Gets all previously rejected attorneys (including the new rejection)
 * 3. Finds next best matching attorney
 * 4. If found: Updates case with new match
 * 5. If not found: Sets case back to pending
 *
 * @body { caseId: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { caseId } = body

    if (!caseId || typeof caseId !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid caseId' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Fetch the case
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*')
      .eq('id', caseId)
      .single()

    if (caseError || !caseData) {
      return NextResponse.json(
        { error: 'Case not found' },
        { status: 404 }
      )
    }

    // Get all attorneys who have rejected this case
    const { data: rejections } = await supabase
      .from('case_rejections')
      .select('attorney_id')
      .eq('case_id', caseId)

    const excludeAttorneyIds = rejections?.map((r) => r.attorney_id) || []

    // Find next best matching attorney
    const matchResult = await findBestAttorney(
      {
        id: caseData.id,
        incident_type: caseData.incident_type,
        incident_location_lat: caseData.incident_location_lat,
        incident_location_lng: caseData.incident_location_lng,
        client_tier: caseData.client_tier,
      },
      excludeAttorneyIds
    )

    const now = new Date()

    if (!matchResult) {
      // No attorney available - reset case to pending
      const { error: resetError } = await supabase
        .from('cases')
        .update({
          attorney_id: null,
          status: 'pending',
          matched_at: null,
          sla_deadline: null,
          matching_attempts: (caseData.matching_attempts || 0) + 1,
          updated_at: now.toISOString(),
        })
        .eq('id', caseId)

      if (resetError) {
        console.error('Failed to reset case to pending:', resetError)
        return NextResponse.json(
          { error: 'Failed to reset case' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        cascaded: false,
        message: 'No available attorney found. Case returned to pending.',
        matchingAttempts: (caseData.matching_attempts || 0) + 1,
        rejectionCount: excludeAttorneyIds.length,
      })
    }

    // Calculate new SLA deadline
    const slaDeadline = calculateSlaDeadline(now, caseData.client_tier)

    // Update case with new match
    const { error: updateError } = await supabase
      .from('cases')
      .update({
        attorney_id: matchResult.attorney_id,
        status: 'matched',
        matched_at: now.toISOString(),
        matching_attempts: (caseData.matching_attempts || 0) + 1,
        sla_deadline: slaDeadline,
        updated_at: now.toISOString(),
      })
      .eq('id', caseId)

    if (updateError) {
      console.error('Failed to update case with new match:', updateError)
      return NextResponse.json(
        { error: 'Failed to update case with new match' },
        { status: 500 }
      )
    }

    // Log the match attempt
    await logMatchAttempt(caseId, matchResult, true)

    // Notify the new attorney
    const isLiveCase = caseData.client_tier === 'premium'
    const notifyResult = await notifyAttorneyOfMatch(
      matchResult.attorney_id,
      caseId,
      isLiveCase
    )

    return NextResponse.json({
      success: true,
      cascaded: true,
      match: {
        attorneyId: matchResult.attorney_id,
        score: matchResult.total_score,
        scoreBreakdown: matchResult.breakdown,
      },
      slaDeadline,
      matchingAttempts: (caseData.matching_attempts || 0) + 1,
      rejectionCount: excludeAttorneyIds.length,
      notificationSent: notifyResult.success,
    })
  } catch (error) {
    console.error('Cascade matching error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

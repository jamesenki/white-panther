import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  findBestAttorney,
  calculateSlaDeadline,
  logMatchAttempt,
} from '@/lib/matching-algorithm'
import { notifyAttorneyOfMatch } from '@/lib/notifications'

/**
 * POST /api/matching/find-attorney
 *
 * Finds and assigns the best available attorney for a case.
 * This endpoint:
 * 1. Fetches case data
 * 2. Gets list of previously rejected attorneys
 * 3. Finds best matching attorney using weighted scoring
 * 4. Updates case with match and SLA deadline
 * 5. Logs the match attempt
 * 6. Notifies the attorney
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

    // Only match pending cases
    if (caseData.status !== 'pending') {
      return NextResponse.json(
        { error: `Case status is '${caseData.status}', expected 'pending'` },
        { status: 400 }
      )
    }

    // Get list of attorneys who have already rejected this case
    const { data: rejections } = await supabase
      .from('case_rejections')
      .select('attorney_id')
      .eq('case_id', caseId)

    const excludeAttorneyIds = rejections?.map((r) => r.attorney_id) || []

    // Find best matching attorney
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

    if (!matchResult) {
      // No attorney available - case remains pending
      // Update matching attempts
      await supabase
        .from('cases')
        .update({
          matching_started_at: caseData.matching_started_at || new Date().toISOString(),
          matching_attempts: (caseData.matching_attempts || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('id', caseId)

      return NextResponse.json({
        success: false,
        message: 'No available attorney found. Case remains pending.',
        matchingAttempts: (caseData.matching_attempts || 0) + 1,
      })
    }

    // Calculate SLA deadline
    const now = new Date()
    const slaDeadline = calculateSlaDeadline(now, caseData.client_tier)

    // Update case with match
    const { error: updateError } = await supabase
      .from('cases')
      .update({
        attorney_id: matchResult.attorney_id,
        status: 'matched',
        matched_at: now.toISOString(),
        matching_started_at: caseData.matching_started_at || now.toISOString(),
        matching_attempts: (caseData.matching_attempts || 0) + 1,
        sla_deadline: slaDeadline,
        updated_at: now.toISOString(),
      })
      .eq('id', caseId)

    if (updateError) {
      console.error('Failed to update case with match:', updateError)
      return NextResponse.json(
        { error: 'Failed to update case with match' },
        { status: 500 }
      )
    }

    // Log the match attempt
    await logMatchAttempt(caseId, matchResult, true)

    // Notify the attorney
    const isLiveCase = caseData.client_tier === 'premium' // Premium clients may need live support
    const notifyResult = await notifyAttorneyOfMatch(
      matchResult.attorney_id,
      caseId,
      isLiveCase
    )

    return NextResponse.json({
      success: true,
      match: {
        attorneyId: matchResult.attorney_id,
        score: matchResult.total_score,
        scoreBreakdown: matchResult.breakdown,
      },
      slaDeadline,
      notificationSent: notifyResult.success,
      notificationChannels: notifyResult.channels,
    })
  } catch (error) {
    console.error('Matching error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

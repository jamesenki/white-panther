import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { classifyIncident } from '@/lib/ai-classification'

/**
 * AI Classification Endpoint
 *
 * Classifies incident type for evidence using Anthropic Claude.
 *
 * POST /api/ai/classify
 * Body: { evidenceId: string } or { caseId: string }
 *
 * Returns: Classification result with incident type, confidence, and reasoning
 */

type ClassifyRequest = {
  evidenceId?: string
  caseId?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: ClassifyRequest = await request.json()
    const { evidenceId, caseId } = body

    if (!evidenceId && !caseId) {
      return NextResponse.json(
        { error: 'Either evidenceId or caseId is required' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // If caseId provided, get the first evidence for that case
    let targetEvidenceId = evidenceId
    let targetCaseId = caseId

    if (caseId && !evidenceId) {
      const { data: evidence, error } = await supabase
        .from('evidence')
        .select('id')
        .eq('case_id', caseId)
        .order('created_at', { ascending: true })
        .limit(1)
        .single()

      if (error || !evidence) {
        return NextResponse.json(
          { error: 'No evidence found for this case' },
          { status: 404 }
        )
      }
      targetEvidenceId = evidence.id
    }

    // Fetch evidence with metadata
    const { data: evidence, error: evidenceError } = await supabase
      .from('evidence')
      .select('id, case_id, capture_gps_lat, capture_gps_lng, capture_timestamp, duration_seconds, metadata')
      .eq('id', targetEvidenceId!)
      .single()

    if (evidenceError || !evidence) {
      return NextResponse.json(
        { error: 'Evidence not found' },
        { status: 404 }
      )
    }

    targetCaseId = evidence.case_id

    // Extract transcription from metadata if available
    const metadata = evidence.metadata as Record<string, unknown> | null
    const transcription = metadata?.transcription as string | undefined

    // Call AI classification
    const classification = await classifyIncident(evidence.id, {
      gps_lat: evidence.capture_gps_lat,
      gps_lng: evidence.capture_gps_lng,
      timestamp: evidence.capture_timestamp,
      duration_seconds: evidence.duration_seconds,
      transcription,
    })

    // Update case with classification result
    const { error: caseUpdateError } = await supabase
      .from('cases')
      .update({
        incident_type: classification.incident_type,
        ai_classification_confidence: classification.confidence,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetCaseId)

    if (caseUpdateError) {
      console.error('Failed to update case:', caseUpdateError)
      // Continue - we can still return the classification
    }

    // Upsert ai_case_notes with classification reasoning
    const { error: notesError } = await supabase
      .from('ai_case_notes')
      .upsert(
        {
          case_id: targetCaseId,
          summary: null, // Will be populated by summary generation
          timeline: [],
          key_facts: [classification.reasoning],
          recommended_actions: [],
          legal_issues: [],
          client_exposure: null,
          evidence_assessment: null,
          model_used: 'claude-sonnet-4-20250514',
          confidence_score: classification.confidence,
          generated_at: new Date().toISOString(),
          attorney_reviewed: false, // AI-03: Mandatory human review
          attorney_notes: null,
          reviewed_at: null,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: 'case_id',
          ignoreDuplicates: false,
        }
      )

    if (notesError) {
      console.error('Failed to create/update ai_case_notes:', notesError)
      // Continue - classification still succeeded
    }

    return NextResponse.json({
      success: true,
      classification: {
        incident_type: classification.incident_type,
        confidence: classification.confidence,
        reasoning: classification.reasoning,
      },
      caseId: targetCaseId,
      evidenceId: evidence.id,
      attorney_reviewed: false, // AI-03: All AI outputs require attorney review
    })
  } catch (error) {
    console.error('Classification endpoint error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

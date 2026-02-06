import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateEventSummary } from '@/lib/ai-summary'

/**
 * AI Summary Generation Endpoint
 *
 * Generates structured summary for attorney review using Anthropic Claude Haiku.
 *
 * POST /api/ai/summarize
 * Body: { caseId: string }
 *
 * Returns: Structured summary with timeline, key facts, legal issues, etc.
 */

type SummarizeRequest = {
  caseId: string
}

export async function POST(request: NextRequest) {
  try {
    const body: SummarizeRequest = await request.json()
    const { caseId } = body

    if (!caseId) {
      return NextResponse.json(
        { error: 'caseId is required' },
        { status: 400 }
      )
    }

    const supabase = await createClient()

    // Fetch case with classification info
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('id, incident_type, ai_classification_confidence')
      .eq('id', caseId)
      .single()

    if (caseError || !caseData) {
      return NextResponse.json(
        { error: 'Case not found' },
        { status: 404 }
      )
    }

    // Fetch all evidence for the case
    const { data: evidence, error: evidenceError } = await supabase
      .from('evidence')
      .select('*')
      .eq('case_id', caseId)
      .order('created_at', { ascending: true })

    if (evidenceError) {
      console.error('Failed to fetch evidence:', evidenceError)
      return NextResponse.json(
        { error: 'Failed to fetch evidence' },
        { status: 500 }
      )
    }

    // Generate summary
    const summaryResult = await generateEventSummary(
      caseId,
      evidence || [],
      {
        incident_type: caseData.incident_type,
        confidence: caseData.ai_classification_confidence,
      }
    )

    // Upsert ai_case_notes with generated summary
    const now = new Date().toISOString()
    const { error: notesError } = await supabase
      .from('ai_case_notes')
      .upsert(
        {
          case_id: caseId,
          summary: summaryResult.summary,
          timeline: summaryResult.timeline,
          key_facts: summaryResult.key_facts,
          recommended_actions: summaryResult.recommended_actions,
          legal_issues: summaryResult.legal_issues,
          client_exposure: summaryResult.client_exposure,
          evidence_assessment: summaryResult.evidence_assessment,
          model_used: 'claude-3-5-haiku-20241022',
          confidence_score: caseData.ai_classification_confidence,
          generated_at: now,
          attorney_reviewed: false, // AI-03: Mandatory human review
          attorney_notes: null,
          reviewed_at: null,
          updated_at: now,
        },
        {
          onConflict: 'case_id',
          ignoreDuplicates: false,
        }
      )

    if (notesError) {
      console.error('Failed to save ai_case_notes:', notesError)
      return NextResponse.json(
        { error: 'Failed to save summary' },
        { status: 500 }
      )
    }

    // Also update the cases.ai_summary field with the short summary
    const { error: caseUpdateError } = await supabase
      .from('cases')
      .update({
        ai_summary: summaryResult.summary,
        updated_at: now,
      })
      .eq('id', caseId)

    if (caseUpdateError) {
      console.error('Failed to update case summary:', caseUpdateError)
      // Continue - the detailed notes were saved
    }

    return NextResponse.json({
      success: true,
      summary: summaryResult,
      caseId,
      model_used: 'claude-3-5-haiku-20241022',
      generated_at: now,
      attorney_reviewed: false, // AI-03: All AI outputs require attorney review
    })
  } catch (error) {
    console.error('Summary endpoint error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

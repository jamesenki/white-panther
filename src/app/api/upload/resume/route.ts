import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getUploadState } from '@/lib/upload-manager'
import type { Json } from '@/types/database'

/**
 * Upload Resume Endpoint
 *
 * Returns the current upload state for an evidence record.
 * Clients use this to resume interrupted uploads from the last successful chunk.
 *
 * @see GET /api/upload/resume?evidenceId=uuid
 */

// Response type
type ResumeResponse = {
  evidenceId: string
  uploadedChunks: number
  lastChunkIndex: number  // -1 if no chunks yet
  status: 'uploading' | 'processing' | 'ready' | 'failed'
  canResume: boolean      // False if upload is complete or failed
}

export async function GET(request: NextRequest) {
  try {
    // Get evidence ID from query params
    const { searchParams } = new URL(request.url)
    const evidenceId = searchParams.get('evidenceId')

    if (!evidenceId) {
      return NextResponse.json(
        { error: 'evidenceId query parameter is required' },
        { status: 400 }
      )
    }

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(evidenceId)) {
      return NextResponse.json(
        { error: 'evidenceId must be a valid UUID' },
        { status: 400 }
      )
    }

    // Create Supabase client (handles auth via cookies)
    const supabase = await createClient()

    // Verify evidence exists and belongs to user (RLS handles authorization)
    const { data: evidence, error: evidenceError } = await supabase
      .from('evidence')
      .select('id, upload_status')
      .eq('id', evidenceId)
      .single()

    if (evidenceError || !evidence) {
      return NextResponse.json(
        { error: 'Evidence not found or you do not have permission' },
        { status: 404 }
      )
    }

    // Get upload state
    const state = await getUploadState(evidenceId)

    if (!state) {
      return NextResponse.json(
        { error: 'Failed to retrieve upload state' },
        { status: 500 }
      )
    }

    // Log resume request to audit trail
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     null
    const userAgent = request.headers.get('user-agent') || null

    await supabase.from('evidence_audit_log').insert({
      evidence_id: evidenceId,
      action: 'upload_resumed',
      actor_type: 'client',
      actor_id: null,
      ip_address: ipAddress,
      user_agent: userAgent,
      metadata: {
        uploaded_chunks: state.uploadedChunks,
        last_chunk_index: state.lastChunkIndex,
        status: state.status
      } as Json
    })

    // Determine if upload can be resumed
    const canResume = state.status === 'uploading'

    const response: ResumeResponse = {
      evidenceId,
      uploadedChunks: state.uploadedChunks,
      lastChunkIndex: state.lastChunkIndex,
      status: state.status,
      canResume
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Resume endpoint error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import type { Json } from '@/types/database'

/**
 * Audit Trail Endpoint
 *
 * Returns the complete chain of custody audit trail for an evidence record.
 * Used by attorneys for legal proceedings to prove evidence integrity.
 *
 * Security:
 * - Only attorneys with accepted cases can view audit trails
 * - Access to the audit trail is itself logged (full transparency)
 *
 * @see GET /api/evidence/[id]/audit
 */

// Response types
type AuditLogEntry = {
  id: string
  action: string
  actor_type: string
  actor_id: string | null
  ip_address: string | null
  metadata: Json
  created_at: string
}

type AuditTrailResponse = {
  evidence: {
    id: string
    capture_timestamp: string | null
    capture_location: {
      lat: number | null
      lng: number | null
    }
    hash: {
      server: string | null
      client: string | null
      verified: boolean
    }
    privilege_confirmed_at: string | null
    upload_timeline: {
      started: string
      completed: string | null
    }
  }
  audit_log: AuditLogEntry[]
  pagination: {
    total: number
    limit: number
    offset: number
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: evidenceId } = await params

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(evidenceId)) {
      return NextResponse.json(
        { error: 'Invalid evidence ID format' },
        { status: 400 }
      )
    }

    // Parse query parameters
    const { searchParams } = new URL(request.url)
    const limitParam = searchParams.get('limit')
    const offsetParam = searchParams.get('offset')
    const actionFilter = searchParams.get('action')

    // Validate and apply limits
    let limit = 50
    if (limitParam) {
      const parsed = parseInt(limitParam, 10)
      if (isNaN(parsed) || parsed < 1 || parsed > 500) {
        return NextResponse.json(
          { error: 'limit must be between 1 and 500' },
          { status: 400 }
        )
      }
      limit = parsed
    }

    let offset = 0
    if (offsetParam) {
      const parsed = parseInt(offsetParam, 10)
      if (isNaN(parsed) || parsed < 0) {
        return NextResponse.json(
          { error: 'offset must be a non-negative integer' },
          { status: 400 }
        )
      }
      offset = parsed
    }

    // Create Supabase client (handles auth via cookies)
    const supabase = await createClient()

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify attorney has access to this evidence via an accepted case
    // First, get the attorney record for this user
    const { data: attorney, error: attorneyError } = await supabase
      .from('attorneys')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (attorneyError || !attorney) {
      return NextResponse.json(
        { error: 'Only attorneys can access audit trails' },
        { status: 403 }
      )
    }

    // Get the evidence with case information to verify access
    const { data: evidence, error: evidenceError } = await supabase
      .from('evidence')
      .select(`
        id,
        case_id,
        capture_timestamp,
        capture_gps_lat,
        capture_gps_lng,
        sha256_hash,
        client_reported_hash,
        hash_verified,
        privilege_confirmed_at,
        upload_started_at,
        upload_completed_at
      `)
      .eq('id', evidenceId)
      .single()

    if (evidenceError || !evidence) {
      return NextResponse.json(
        { error: 'Evidence not found' },
        { status: 404 }
      )
    }

    // Verify attorney is assigned to this case and case is accepted
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('id, attorney_id, status')
      .eq('id', evidence.case_id)
      .eq('attorney_id', attorney.id)
      .in('status', ['accepted', 'live', 'resolved'])
      .single()

    if (caseError || !caseData) {
      return NextResponse.json(
        { error: 'You do not have access to this evidence' },
        { status: 403 }
      )
    }

    // Get total count of audit log entries
    let countQuery = supabase
      .from('evidence_audit_log')
      .select('*', { count: 'exact', head: true })
      .eq('evidence_id', evidenceId)

    if (actionFilter) {
      countQuery = countQuery.eq('action', actionFilter)
    }

    const { count: totalCount, error: countError } = await countQuery

    if (countError) {
      console.error('Failed to count audit logs:', countError)
      return NextResponse.json(
        { error: 'Failed to retrieve audit trail' },
        { status: 500 }
      )
    }

    // Get paginated audit log entries
    let auditQuery = supabase
      .from('evidence_audit_log')
      .select('id, action, actor_type, actor_id, ip_address, metadata, created_at')
      .eq('evidence_id', evidenceId)
      .order('created_at', { ascending: true })
      .range(offset, offset + limit - 1)

    if (actionFilter) {
      auditQuery = auditQuery.eq('action', actionFilter)
    }

    const { data: auditLogs, error: auditError } = await auditQuery

    if (auditError) {
      console.error('Failed to fetch audit logs:', auditError)
      return NextResponse.json(
        { error: 'Failed to retrieve audit trail' },
        { status: 500 }
      )
    }

    // Log this access to audit trail
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     null
    const userAgent = request.headers.get('user-agent') || null

    await supabase.from('evidence_audit_log').insert({
      evidence_id: evidenceId,
      action: 'accessed',
      actor_type: 'attorney',
      actor_id: attorney.id,
      ip_address: ipAddress,
      user_agent: userAgent,
      metadata: {
        endpoint: 'audit_trail',
        limit,
        offset,
        action_filter: actionFilter
      } as Json
    })

    // Build response
    const response: AuditTrailResponse = {
      evidence: {
        id: evidence.id,
        capture_timestamp: evidence.capture_timestamp,
        capture_location: {
          lat: evidence.capture_gps_lat,
          lng: evidence.capture_gps_lng
        },
        hash: {
          server: evidence.sha256_hash,
          client: evidence.client_reported_hash,
          verified: evidence.hash_verified
        },
        privilege_confirmed_at: evidence.privilege_confirmed_at,
        upload_timeline: {
          started: evidence.upload_started_at,
          completed: evidence.upload_completed_at
        }
      },
      audit_log: auditLogs || [],
      pagination: {
        total: totalCount || 0,
        limit,
        offset
      }
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Audit trail error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

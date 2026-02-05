import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { verifyWebhookSignature } from '@/lib/cloudflare-stream'
import type { Json } from '@/types/database'

/**
 * Upload Completion Endpoint
 *
 * Handles two scenarios:
 * 1. Cloudflare webhook callback when video processing completes
 * 2. Client callback when TUS upload finishes (to trigger hash verification)
 *
 * This endpoint:
 * - Updates evidence record with video metadata
 * - Sets privilege_confirmed_at when server receives the upload
 * - Creates audit log entries for chain of custody
 *
 * @see POST /api/upload/complete
 */

// Cloudflare webhook payload type
type CloudflareWebhookPayload = {
  type: 'video.ready' | 'video.live' | 'video.error'
  videoId: string
  status: {
    state: 'ready' | 'error' | 'pendingupload' | 'downloading' | 'queued' | 'inprogress'
    errorReasonCode?: string
    errorReasonText?: string
  }
  meta?: {
    evidenceId?: string
    caseId?: string
  }
  duration?: number
  size?: number
  created?: string
  thumbnail?: string
  playback?: {
    hls?: string
    dash?: string
  }
}

// Client completion callback type
type ClientCompletionPayload = {
  evidenceId: string
  clientHash: string  // SHA-256 computed by client after full upload
}

/**
 * Determines if the payload is from Cloudflare webhook
 */
function isCloudflareWebhook(body: unknown): body is CloudflareWebhookPayload {
  return (
    typeof body === 'object' &&
    body !== null &&
    'type' in body &&
    typeof (body as CloudflareWebhookPayload).type === 'string' &&
    (body as CloudflareWebhookPayload).type.startsWith('video.')
  )
}

/**
 * Determines if the payload is from client completion
 */
function isClientCompletion(body: unknown): body is ClientCompletionPayload {
  return (
    typeof body === 'object' &&
    body !== null &&
    'evidenceId' in body &&
    'clientHash' in body &&
    !('type' in body)
  )
}

/**
 * Creates an audit log entry for the evidence
 */
async function createAuditLog(
  supabase: Awaited<ReturnType<typeof createClient>>,
  evidenceId: string,
  action: string,
  actorType: 'system' | 'client' | 'attorney' | 'admin',
  actorId: string | null,
  request: NextRequest,
  metadata: Json = {}
) {
  const { error } = await supabase
    .from('evidence_audit_log')
    .insert({
      evidence_id: evidenceId,
      action,
      actor_type: actorType,
      actor_id: actorId,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null,
      user_agent: request.headers.get('user-agent') || null,
      metadata,
    })

  if (error) {
    console.error('Failed to create audit log:', error)
  }
}

/**
 * Handles Cloudflare webhook callback
 */
async function handleCloudflareWebhook(
  supabase: Awaited<ReturnType<typeof createClient>>,
  payload: CloudflareWebhookPayload,
  request: NextRequest
): Promise<NextResponse> {
  const { type, videoId, status, duration, size, thumbnail, playback, meta } = payload

  // Find evidence by cloudflare_video_id
  const { data: evidence, error: findError } = await supabase
    .from('evidence')
    .select('id, case_id')
    .eq('cloudflare_video_id', videoId)
    .single()

  if (findError || !evidence) {
    console.error('Evidence not found for video:', videoId)
    return NextResponse.json(
      { error: 'Evidence not found' },
      { status: 404 }
    )
  }

  if (type === 'video.ready') {
    // Update evidence with video metadata
    const { error: updateError } = await supabase
      .from('evidence')
      .update({
        upload_status: 'ready',
        storage_url: playback?.hls || null,
        thumbnail_url: thumbnail || null,
        duration_seconds: duration ? Math.round(duration) : null,
        file_size_bytes: size || null,
        upload_completed_at: new Date().toISOString(),
      })
      .eq('id', evidence.id)

    if (updateError) {
      console.error('Failed to update evidence:', updateError)
      return NextResponse.json(
        { error: 'Failed to update evidence' },
        { status: 500 }
      )
    }

    // Create audit log entry
    await createAuditLog(
      supabase,
      evidence.id,
      'upload_completed',
      'system',
      'cloudflare_webhook',
      request,
      {
        cloudflare_video_id: videoId,
        duration_seconds: duration ?? null,
        file_size_bytes: size ?? null,
        state: status.state,
      } as Json
    )

    return NextResponse.json({ success: true, message: 'Video ready, evidence updated' })
  }

  if (type === 'video.error') {
    // Update evidence with failed status
    const { error: updateError } = await supabase
      .from('evidence')
      .update({
        upload_status: 'failed',
        upload_completed_at: new Date().toISOString(),
        metadata: {
          error_code: status.errorReasonCode,
          error_message: status.errorReasonText,
        },
      })
      .eq('id', evidence.id)

    if (updateError) {
      console.error('Failed to update evidence:', updateError)
    }

    // Create audit log entry
    await createAuditLog(
      supabase,
      evidence.id,
      'upload_failed',
      'system',
      'cloudflare_webhook',
      request,
      {
        cloudflare_video_id: videoId,
        error_code: status.errorReasonCode ?? null,
        error_message: status.errorReasonText ?? null,
      } as Json
    )

    return NextResponse.json({ success: true, message: 'Video error recorded' })
  }

  // Other webhook types (video.live) - just acknowledge
  return NextResponse.json({ success: true, message: 'Webhook received' })
}

/**
 * Handles client completion callback
 */
async function handleClientCompletion(
  supabase: Awaited<ReturnType<typeof createClient>>,
  payload: ClientCompletionPayload,
  request: NextRequest
): Promise<NextResponse> {
  const { evidenceId, clientHash } = payload

  // Validate client hash format (should be 64 hex characters for SHA-256)
  if (!/^[a-f0-9]{64}$/i.test(clientHash)) {
    return NextResponse.json(
      { error: 'Invalid hash format. Expected SHA-256 (64 hex characters)' },
      { status: 400 }
    )
  }

  // Find evidence (RLS handles authorization)
  const { data: evidence, error: findError } = await supabase
    .from('evidence')
    .select('id, sha256_hash, client_reported_hash')
    .eq('id', evidenceId)
    .single()

  if (findError || !evidence) {
    return NextResponse.json(
      { error: 'Evidence not found or you do not have permission' },
      { status: 404 }
    )
  }

  // Determine hash verification status
  let hashVerified = false
  if (evidence.sha256_hash) {
    // Compare client hash with server-computed hash
    hashVerified = evidence.sha256_hash.toLowerCase() === clientHash.toLowerCase()
  }

  // Update evidence with client hash and privilege confirmation
  const now = new Date().toISOString()
  const { error: updateError } = await supabase
    .from('evidence')
    .update({
      client_reported_hash: clientHash,
      hash_verified: hashVerified,
      privilege_confirmed_at: now,  // Privilege attaches on server receipt
    })
    .eq('id', evidenceId)

  if (updateError) {
    console.error('Failed to update evidence:', updateError)
    return NextResponse.json(
      { error: 'Failed to update evidence' },
      { status: 500 }
    )
  }

  // Get current user for audit log
  const { data: { user } } = await supabase.auth.getUser()

  // Create audit log for privilege attachment
  await createAuditLog(
    supabase,
    evidenceId,
    'privilege_attached',
    'system',
    'upload_complete',
    request,
    {
      client_hash: clientHash,
      hash_verified: hashVerified,
      privilege_confirmed_at: now,
      client_user_id: user?.id ?? null,
    } as Json
  )

  // If hash was provided but doesn't match, log a warning
  if (evidence.sha256_hash && !hashVerified) {
    await createAuditLog(
      supabase,
      evidenceId,
      'hash_mismatch',
      'system',
      'upload_complete',
      request,
      {
        client_hash: clientHash,
        server_hash: evidence.sha256_hash,
        warning: 'Client-reported hash does not match server-computed hash',
      } as Json
    )
  }

  return NextResponse.json({
    success: true,
    message: 'Upload completion recorded',
    hashVerified,
    privilegeConfirmedAt: now,
  })
}

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const rawBody = await request.text()
    let body: unknown

    try {
      body = JSON.parse(rawBody)
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      )
    }

    // Verify Cloudflare webhook signature if present
    const webhookSecret = request.headers.get('x-cloudflare-stream-webhook-secret')
    if (webhookSecret) {
      const expectedSecret = process.env.CLOUDFLARE_STREAM_WEBHOOK_SECRET
      if (!verifyWebhookSignature(rawBody, webhookSecret, expectedSecret)) {
        return NextResponse.json(
          { error: 'Invalid webhook signature' },
          { status: 401 }
        )
      }
    }

    // Create Supabase client
    const supabase = await createClient()

    // Route to appropriate handler
    if (isCloudflareWebhook(body)) {
      return handleCloudflareWebhook(supabase, body, request)
    }

    if (isClientCompletion(body)) {
      return handleClientCompletion(supabase, body, request)
    }

    return NextResponse.json(
      { error: 'Invalid request payload. Expected Cloudflare webhook or client completion.' },
      { status: 400 }
    )
  } catch (error) {
    console.error('Upload completion error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

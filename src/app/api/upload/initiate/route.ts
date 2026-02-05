import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createDirectUpload } from '@/lib/cloudflare-stream'

/**
 * Upload Initiation Endpoint
 *
 * Creates an evidence record and returns a direct upload URL for Cloudflare Stream.
 * The client uploads directly to Cloudflare using the TUS protocol.
 *
 * This endpoint:
 * 1. Validates the request (case exists, user has permission, GPS is valid)
 * 2. Creates an evidence record with upload_status='uploading'
 * 3. Requests a direct upload URL from Cloudflare Stream
 * 4. Returns the upload URL to the client
 *
 * @see POST /api/upload/initiate
 */

// Request body type
type InitiateUploadRequest = {
  caseId: string
  evidenceType: 'video' | 'audio'
  gpsLatitude: number
  gpsLongitude: number
  captureTimestamp: string  // ISO 8601
  clientHash?: string       // SHA-256 hash computed on client (optional, for verification)
}

// Response type
type InitiateUploadResponse = {
  evidenceId: string
  uploadUrl: string     // TUS endpoint for direct upload
  videoId: string       // Cloudflare video ID
  expiresAt: string     // Upload URL expiration (4 hours)
}

/**
 * Validates GPS coordinates are within valid ranges
 */
function isValidGPS(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  )
}

/**
 * Validates ISO 8601 date string
 */
function isValidISO8601(dateString: string): boolean {
  const date = new Date(dateString)
  return !isNaN(date.getTime())
}

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json() as InitiateUploadRequest

    // Validate required fields
    if (!body.caseId) {
      return NextResponse.json(
        { error: 'caseId is required' },
        { status: 400 }
      )
    }

    if (!body.evidenceType || !['video', 'audio'].includes(body.evidenceType)) {
      return NextResponse.json(
        { error: 'evidenceType must be "video" or "audio"' },
        { status: 400 }
      )
    }

    // Validate GPS coordinates
    if (!isValidGPS(body.gpsLatitude, body.gpsLongitude)) {
      return NextResponse.json(
        { error: 'Invalid GPS coordinates. Latitude must be -90 to 90, longitude must be -180 to 180' },
        { status: 400 }
      )
    }

    // Validate capture timestamp
    if (!body.captureTimestamp || !isValidISO8601(body.captureTimestamp)) {
      return NextResponse.json(
        { error: 'captureTimestamp must be a valid ISO 8601 date string' },
        { status: 400 }
      )
    }

    // Create Supabase client (handles auth via cookies)
    const supabase = await createClient()

    // Verify case exists and user has permission (RLS handles authorization)
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('id, status')
      .eq('id', body.caseId)
      .single()

    if (caseError || !caseData) {
      return NextResponse.json(
        { error: 'Case not found or you do not have permission to upload evidence' },
        { status: 404 }
      )
    }

    // Create evidence record with chain of custody metadata
    const { data: evidence, error: insertError } = await supabase
      .from('evidence')
      .insert({
        case_id: body.caseId,
        type: body.evidenceType,
        storage_key: '', // Will be updated when upload completes
        upload_status: 'uploading',
        capture_gps_lat: body.gpsLatitude,
        capture_gps_lng: body.gpsLongitude,
        capture_timestamp: body.captureTimestamp,
        client_reported_hash: body.clientHash || null,
        upload_started_at: new Date().toISOString(),
        metadata: {
          initiated_at: new Date().toISOString(),
          client_ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          user_agent: request.headers.get('user-agent') || 'unknown',
        },
      })
      .select()
      .single()

    if (insertError || !evidence) {
      console.error('Failed to create evidence record:', insertError)
      return NextResponse.json(
        { error: 'Failed to create evidence record' },
        { status: 500 }
      )
    }

    // Request direct upload URL from Cloudflare Stream
    let uploadResponse
    try {
      uploadResponse = await createDirectUpload({
        caseId: body.caseId,
        evidenceId: evidence.id,
        maxDurationSeconds: 3600, // 1 hour max video duration
      })
    } catch (cfError) {
      // If Cloudflare fails, clean up the evidence record
      await supabase.from('evidence').delete().eq('id', evidence.id)

      console.error('Cloudflare Stream error:', cfError)
      return NextResponse.json(
        { error: 'Failed to create upload URL. Please try again.' },
        { status: 503 }
      )
    }

    // Update evidence record with Cloudflare video ID
    const { error: updateError } = await supabase
      .from('evidence')
      .update({
        cloudflare_video_id: uploadResponse.uid,
        storage_key: `cloudflare:${uploadResponse.uid}`, // Use Cloudflare UID as storage key
      })
      .eq('id', evidence.id)

    if (updateError) {
      console.error('Failed to update evidence with video ID:', updateError)
      // Continue anyway - the upload can still work
    }

    // Calculate expiration time (4 hours from now)
    const expiresAt = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()

    // Return upload details to client
    const response: InitiateUploadResponse = {
      evidenceId: evidence.id,
      uploadUrl: uploadResponse.uploadURL,
      videoId: uploadResponse.uid,
      expiresAt,
    }

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    console.error('Upload initiation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

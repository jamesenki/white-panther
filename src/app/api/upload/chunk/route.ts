import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { recordChunkByHash, finalizeUpload, getUploadState } from '@/lib/upload-manager'
import type { Json } from '@/types/database'

/**
 * Chunk Upload Endpoint
 *
 * Records chunk metadata for chain of custody tracking.
 * The actual chunk bytes go directly to Cloudflare via TUS protocol.
 * This endpoint tracks the chunk hashes for hash verification.
 *
 * @see POST /api/upload/chunk
 */

// Request body type
type ChunkUploadRequest = {
  evidenceId: string
  chunkIndex: number
  chunkHash: string     // Client-computed SHA-256 hash for this chunk
  chunkSize: number     // Size in bytes
  totalChunks: number   // Total number of chunks for this upload
  isFinal: boolean      // True if this is the last chunk
  clientFileHash?: string  // Client's full file hash (only sent with isFinal=true)
}

// Response type
type ChunkUploadResponse = {
  success: boolean
  chunkIndex: number
  chunksReceived: number
  // Only included if isFinal
  serverHash?: string
  hashVerified?: boolean
  privilegeConfirmedAt?: string
}

/**
 * Validates the chunk hash format (64 hex characters for SHA-256)
 */
function isValidSHA256Hash(hash: string): boolean {
  return /^[a-f0-9]{64}$/i.test(hash)
}

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json() as ChunkUploadRequest

    // Validate required fields
    if (!body.evidenceId) {
      return NextResponse.json(
        { error: 'evidenceId is required' },
        { status: 400 }
      )
    }

    if (typeof body.chunkIndex !== 'number' || body.chunkIndex < 0) {
      return NextResponse.json(
        { error: 'chunkIndex must be a non-negative integer' },
        { status: 400 }
      )
    }

    if (!body.chunkHash || !isValidSHA256Hash(body.chunkHash)) {
      return NextResponse.json(
        { error: 'chunkHash must be a valid SHA-256 hash (64 hex characters)' },
        { status: 400 }
      )
    }

    if (typeof body.chunkSize !== 'number' || body.chunkSize <= 0) {
      return NextResponse.json(
        { error: 'chunkSize must be a positive integer' },
        { status: 400 }
      )
    }

    if (typeof body.totalChunks !== 'number' || body.totalChunks <= 0) {
      return NextResponse.json(
        { error: 'totalChunks must be a positive integer' },
        { status: 400 }
      )
    }

    // Create Supabase client (handles auth via cookies)
    const supabase = await createClient()

    // Verify evidence exists and belongs to user (RLS handles authorization)
    const { data: evidence, error: evidenceError } = await supabase
      .from('evidence')
      .select('id, upload_status, case_id')
      .eq('id', body.evidenceId)
      .single()

    if (evidenceError || !evidence) {
      return NextResponse.json(
        { error: 'Evidence not found or you do not have permission' },
        { status: 404 }
      )
    }

    // Check upload is in progress
    if (evidence.upload_status !== 'uploading') {
      return NextResponse.json(
        { error: `Upload cannot accept chunks in status: ${evidence.upload_status}` },
        { status: 400 }
      )
    }

    // Extract request metadata for audit trail
    const ipAddress = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     undefined
    const userAgent = request.headers.get('user-agent') || undefined

    // Record the chunk
    const { success: recordSuccess } = await recordChunkByHash(
      body.evidenceId,
      body.chunkIndex,
      body.chunkHash,
      body.chunkSize,
      ipAddress,
      userAgent
    )

    if (!recordSuccess) {
      return NextResponse.json(
        { error: 'Failed to record chunk' },
        { status: 500 }
      )
    }

    // Get current upload state
    const state = await getUploadState(body.evidenceId)
    const chunksReceived = state?.uploadedChunks || 1

    // If this is the final chunk, finalize the upload
    if (body.isFinal) {
      // Validate client file hash if provided
      if (body.clientFileHash && !isValidSHA256Hash(body.clientFileHash)) {
        return NextResponse.json(
          { error: 'clientFileHash must be a valid SHA-256 hash (64 hex characters)' },
          { status: 400 }
        )
      }

      const {
        success: finalizeSuccess,
        serverHash,
        hashVerified,
        privilegeConfirmedAt
      } = await finalizeUpload(
        body.evidenceId,
        body.clientFileHash || null,
        ipAddress,
        userAgent
      )

      if (!finalizeSuccess) {
        return NextResponse.json(
          { error: 'Failed to finalize upload' },
          { status: 500 }
        )
      }

      const response: ChunkUploadResponse = {
        success: true,
        chunkIndex: body.chunkIndex,
        chunksReceived,
        serverHash,
        hashVerified,
        privilegeConfirmedAt
      }

      return NextResponse.json(response)
    }

    // Regular chunk response (not final)
    const response: ChunkUploadResponse = {
      success: true,
      chunkIndex: body.chunkIndex,
      chunksReceived
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Chunk upload error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

import { createClient } from '@/lib/supabase/server'
import { computeChunkHash, combineChunkHashes, verifyHash } from './hash-utils'
import type { Json } from '@/types/database'

export type UploadState = {
  evidenceId: string
  totalChunks: number | null
  uploadedChunks: number
  lastChunkIndex: number
  chunkHashes: string[]
  status: 'uploading' | 'processing' | 'ready' | 'failed'
}

/**
 * Get current upload state for resumption
 */
export async function getUploadState(evidenceId: string): Promise<UploadState | null> {
  const supabase = await createClient()

  // Get evidence record
  const { data: evidence, error: evidenceError } = await supabase
    .from('evidence')
    .select('id, upload_status')
    .eq('id', evidenceId)
    .single()

  if (evidenceError || !evidence) return null

  // Get uploaded chunks
  const { data: chunks, error: chunksError } = await supabase
    .from('upload_chunks')
    .select('chunk_index, chunk_hash')
    .eq('evidence_id', evidenceId)
    .order('chunk_index', { ascending: true })

  if (chunksError) return null

  const chunkHashes = chunks?.map(c => c.chunk_hash) || []
  const lastChunkIndex = chunks && chunks.length > 0
    ? Math.max(...chunks.map(c => c.chunk_index))
    : -1

  return {
    evidenceId,
    totalChunks: null, // Set by client
    uploadedChunks: chunks?.length || 0,
    lastChunkIndex,
    chunkHashes,
    status: evidence.upload_status as UploadState['status']
  }
}

/**
 * Record a successfully uploaded chunk
 * Note: The actual chunk bytes go direct to Cloudflare via TUS.
 * This function records metadata for chain of custody tracking.
 */
export async function recordChunk(
  evidenceId: string,
  chunkIndex: number,
  chunkData: Buffer,
  ipAddress?: string,
  userAgent?: string
): Promise<{ success: boolean; chunkHash: string }> {
  const supabase = await createClient()

  const chunkHash = computeChunkHash(chunkData, chunkIndex)
  const chunkSize = chunkData.length

  // Insert chunk record
  const { error: chunkError } = await supabase
    .from('upload_chunks')
    .upsert({
      evidence_id: evidenceId,
      chunk_index: chunkIndex,
      chunk_size_bytes: chunkSize,
      chunk_hash: chunkHash
    }, {
      onConflict: 'evidence_id,chunk_index'
    })

  if (chunkError) {
    console.error('Failed to record chunk:', chunkError)
    return { success: false, chunkHash: '' }
  }

  // Log to audit trail
  await supabase.from('evidence_audit_log').insert({
    evidence_id: evidenceId,
    action: 'chunk_uploaded',
    actor_type: 'client',
    actor_id: null, // Will be populated by RLS context
    ip_address: ipAddress,
    user_agent: userAgent,
    metadata: { chunk_index: chunkIndex, chunk_size: chunkSize, chunk_hash: chunkHash } as Json
  })

  return { success: true, chunkHash }
}

/**
 * Record a chunk by its hash only (when client computed the hash)
 * Used when we don't have the raw chunk data (TUS direct upload scenario)
 */
export async function recordChunkByHash(
  evidenceId: string,
  chunkIndex: number,
  chunkHash: string,
  chunkSize: number,
  ipAddress?: string,
  userAgent?: string
): Promise<{ success: boolean }> {
  const supabase = await createClient()

  // Validate hash format
  if (!/^[a-f0-9]{64}$/i.test(chunkHash)) {
    console.error('Invalid chunk hash format')
    return { success: false }
  }

  // Insert chunk record
  const { error: chunkError } = await supabase
    .from('upload_chunks')
    .upsert({
      evidence_id: evidenceId,
      chunk_index: chunkIndex,
      chunk_size_bytes: chunkSize,
      chunk_hash: chunkHash
    }, {
      onConflict: 'evidence_id,chunk_index'
    })

  if (chunkError) {
    console.error('Failed to record chunk:', chunkError)
    return { success: false }
  }

  // Log to audit trail
  await supabase.from('evidence_audit_log').insert({
    evidence_id: evidenceId,
    action: 'chunk_uploaded',
    actor_type: 'client',
    actor_id: null,
    ip_address: ipAddress,
    user_agent: userAgent,
    metadata: { chunk_index: chunkIndex, chunk_size: chunkSize, chunk_hash: chunkHash } as Json
  })

  return { success: true }
}

/**
 * Finalize upload - compute final hash from chunk hashes
 */
export async function finalizeUpload(
  evidenceId: string,
  clientReportedHash: string | null,
  ipAddress?: string,
  userAgent?: string
): Promise<{
  success: boolean
  serverHash: string
  hashVerified: boolean
  privilegeConfirmedAt: string
}> {
  const supabase = await createClient()

  // Get all chunk hashes in order
  const { data: chunks, error: chunksError } = await supabase
    .from('upload_chunks')
    .select('chunk_hash')
    .eq('evidence_id', evidenceId)
    .order('chunk_index', { ascending: true })

  if (chunksError || !chunks || chunks.length === 0) {
    return { success: false, serverHash: '', hashVerified: false, privilegeConfirmedAt: '' }
  }

  // Compute final hash from chunk hashes
  const chunkHashes = chunks.map(c => c.chunk_hash)
  const serverHash = combineChunkHashes(chunkHashes)

  // Verify against client hash if provided
  const hashVerified = clientReportedHash ? verifyHash(clientReportedHash, serverHash) : false
  const privilegeConfirmedAt = new Date().toISOString()

  // Update evidence record
  const { error: updateError } = await supabase
    .from('evidence')
    .update({
      sha256_hash: serverHash,
      client_reported_hash: clientReportedHash,
      hash_verified: hashVerified,
      privilege_confirmed_at: privilegeConfirmedAt,
      upload_completed_at: privilegeConfirmedAt,
      upload_status: 'processing' // Will be 'ready' after Cloudflare processing
    })
    .eq('id', evidenceId)

  if (updateError) {
    console.error('Failed to update evidence:', updateError)
    return { success: false, serverHash: '', hashVerified: false, privilegeConfirmedAt: '' }
  }

  // Log hash verification to audit trail
  await supabase.from('evidence_audit_log').insert({
    evidence_id: evidenceId,
    action: hashVerified ? 'hash_verified' : 'hash_mismatch',
    actor_type: 'system',
    actor_id: 'system',
    ip_address: ipAddress,
    user_agent: userAgent,
    metadata: {
      server_hash: serverHash,
      client_hash: clientReportedHash,
      verified: hashVerified
    } as Json
  })

  // Log privilege attachment
  await supabase.from('evidence_audit_log').insert({
    evidence_id: evidenceId,
    action: 'privilege_attached',
    actor_type: 'system',
    actor_id: 'system',
    ip_address: ipAddress,
    user_agent: userAgent,
    metadata: {
      confirmed_at: privilegeConfirmedAt,
      hash: serverHash
    } as Json
  })

  return { success: true, serverHash, hashVerified, privilegeConfirmedAt }
}

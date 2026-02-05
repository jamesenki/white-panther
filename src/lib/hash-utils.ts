import { createHash } from 'crypto'

/**
 * Compute SHA-256 hash of a buffer
 * Used for chain of custody verification
 */
export function computeSHA256(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex')
}

/**
 * Compute SHA-256 hash of a chunk with index for ordering verification
 * The chunk index is included to ensure chunk order integrity
 */
export function computeChunkHash(data: Buffer, chunkIndex: number): string {
  const hash = createHash('sha256')
  hash.update(Buffer.from(chunkIndex.toString()))
  hash.update(data)
  return hash.digest('hex')
}

/**
 * Verify that two hashes match (case-insensitive)
 */
export function verifyHash(expected: string, actual: string): boolean {
  return expected.toLowerCase() === actual.toLowerCase()
}

/**
 * Combine chunk hashes into a final hash (Merkle-like)
 * This allows verification even with chunked uploads
 */
export function combineChunkHashes(chunkHashes: string[]): string {
  const combined = createHash('sha256')
  for (const hash of chunkHashes) {
    combined.update(hash)
  }
  return combined.digest('hex')
}

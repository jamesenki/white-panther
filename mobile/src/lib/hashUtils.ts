import { sha256 } from 'js-sha256'
import * as FileSystem from 'expo-file-system/legacy'

/**
 * Compute SHA-256 hash of a chunk with index for ordering verification.
 * The chunk index is included to ensure chunk order integrity.
 */
export function computeChunkHash(data: string, chunkIndex: number): string {
  const hash = sha256.create()
  hash.update(chunkIndex.toString())
  hash.update(data)
  return hash.hex()
}

/**
 * Compute SHA-256 hash of data (string or ArrayBuffer)
 */
export function computeSHA256(data: string | ArrayBuffer): string {
  return sha256(data)
}

/**
 * Verify that two hashes match (case-insensitive)
 */
export function verifyHash(expected: string, actual: string): boolean {
  return expected.toLowerCase() === actual.toLowerCase()
}

/**
 * Combine chunk hashes into a final hash (Merkle-like).
 * This allows verification even with chunked uploads.
 */
export function combineChunkHashes(chunkHashes: string[]): string {
  const combined = sha256.create()
  for (const hash of chunkHashes) {
    combined.update(hash)
  }
  return combined.hex()
}

/**
 * Read a file in chunks and compute hashes for each chunk.
 * Returns array of chunk hashes and the combined file hash.
 */
export async function computeFileChunkHashes(
  filePath: string,
  chunkSize: number = 5 * 1024 * 1024 // 5MB default
): Promise<{
  chunkHashes: string[]
  fileHash: string
  totalSize: number
  totalChunks: number
}> {
  const fileInfo = await FileSystem.getInfoAsync(filePath)

  if (!fileInfo.exists) {
    throw new Error(`File not found: ${filePath}`)
  }

  const totalSize = (fileInfo as { size: number }).size
  const totalChunks = Math.ceil(totalSize / chunkSize)
  const chunkHashes: string[] = []

  // For React Native, we need to read the file differently
  // Using base64 encoding since we can't do binary reads directly
  const base64Content = await FileSystem.readAsStringAsync(filePath, {
    encoding: 'base64',
  })

  // Compute hash of the full file
  const fileHash = computeSHA256(base64Content)

  // Compute chunk hashes
  const charsPerChunk = Math.ceil(base64Content.length / totalChunks)
  for (let i = 0; i < totalChunks; i++) {
    const start = i * charsPerChunk
    const end = Math.min(start + charsPerChunk, base64Content.length)
    const chunkData = base64Content.slice(start, end)
    const chunkHash = computeChunkHash(chunkData, i)
    chunkHashes.push(chunkHash)
  }

  return {
    chunkHashes,
    fileHash,
    totalSize,
    totalChunks,
  }
}

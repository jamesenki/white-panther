import * as FileSystem from 'expo-file-system/legacy'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as tus from 'tus-js-client'
import { supabase } from '@/lib/supabase'
import { computeFileChunkHashes, computeChunkHash } from '@/lib/hashUtils'

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || ''
const CHUNK_SIZE = 5 * 1024 * 1024 // 5MB chunks

export interface UploadState {
  evidenceId: string
  tusUrl: string
  videoId: string
  totalChunks: number
  uploadedChunks: number
  status: 'uploading' | 'paused' | 'complete' | 'failed'
  progress: number // 0-100
  fileHash: string
  chunkHashes: string[]
}

export interface InitiateUploadParams {
  caseId: string
  gpsLat: number
  gpsLng: number
  captureTimestamp: string
  fileHash?: string
  fileSizeBytes?: number
}

export interface InitiateUploadResult {
  evidenceId: string
  tusUrl: string
  videoId: string
  expiresAt: string
}

const UPLOAD_STATE_KEY = 'upload_state_'

/**
 * Store upload state in AsyncStorage for resumption
 */
async function saveUploadState(state: UploadState): Promise<void> {
  await AsyncStorage.setItem(
    UPLOAD_STATE_KEY + state.evidenceId,
    JSON.stringify(state)
  )
}

/**
 * Retrieve upload state from AsyncStorage
 */
async function loadUploadState(evidenceId: string): Promise<UploadState | null> {
  const data = await AsyncStorage.getItem(UPLOAD_STATE_KEY + evidenceId)
  if (!data) return null
  return JSON.parse(data) as UploadState
}

/**
 * Clear upload state from AsyncStorage
 */
async function clearUploadState(evidenceId: string): Promise<void> {
  await AsyncStorage.removeItem(UPLOAD_STATE_KEY + evidenceId)
}

/**
 * Get authentication token for API requests
 */
async function getAuthToken(): Promise<string | null> {
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token || null
}

/**
 * Initiate an upload by creating an evidence record and getting a TUS URL.
 *
 * @param params - Upload parameters including case ID and location
 * @returns Evidence ID and TUS upload URL
 */
export async function initiateUpload(
  params: InitiateUploadParams
): Promise<InitiateUploadResult> {
  const token = await getAuthToken()
  if (!token) {
    throw new Error('Not authenticated')
  }

  const response = await fetch(`${API_BASE_URL}/api/upload/initiate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      caseId: params.caseId,
      evidenceType: 'video',
      gpsLatitude: params.gpsLat,
      gpsLongitude: params.gpsLng,
      captureTimestamp: params.captureTimestamp,
      clientHash: params.fileHash,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to initiate upload')
  }

  const data = await response.json()
  return {
    evidenceId: data.evidenceId,
    tusUrl: data.uploadUrl,
    videoId: data.videoId,
    expiresAt: data.expiresAt,
  }
}

/**
 * Report a chunk upload to the server for hash verification.
 */
export async function reportChunk(
  evidenceId: string,
  chunkIndex: number,
  chunkHash: string,
  chunkSize: number,
  totalChunks: number,
  isFinal: boolean,
  clientFileHash?: string
): Promise<{
  success: boolean
  serverHash?: string
  hashVerified?: boolean
  privilegeConfirmedAt?: string
}> {
  const token = await getAuthToken()
  if (!token) {
    throw new Error('Not authenticated')
  }

  const response = await fetch(`${API_BASE_URL}/api/upload/chunk`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      evidenceId,
      chunkIndex,
      chunkHash,
      chunkSize,
      totalChunks,
      isFinal,
      clientFileHash: isFinal ? clientFileHash : undefined,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to report chunk')
  }

  return response.json()
}

/**
 * Report upload completion to the server.
 */
export async function reportCompletion(
  evidenceId: string,
  clientHash: string
): Promise<{
  success: boolean
  hashVerified: boolean
  privilegeConfirmedAt: string
}> {
  const token = await getAuthToken()
  if (!token) {
    throw new Error('Not authenticated')
  }

  const response = await fetch(`${API_BASE_URL}/api/upload/complete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      evidenceId,
      clientHash,
    }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to complete upload')
  }

  return response.json()
}

/**
 * Upload a file using the TUS protocol with progress tracking.
 *
 * @param filePath - Local file path to upload
 * @param tusUrl - TUS endpoint URL
 * @param evidenceId - Evidence record ID
 * @param onProgress - Progress callback (0-100)
 * @param onChunkComplete - Called when each chunk is uploaded
 */
export async function uploadWithTus(
  filePath: string,
  tusUrl: string,
  evidenceId: string,
  onProgress: (progress: number) => void,
  onChunkComplete?: (chunkIndex: number, totalChunks: number) => void
): Promise<void> {
  return new Promise(async (resolve, reject) => {
    try {
      // Get file info
      const fileInfo = await FileSystem.getInfoAsync(filePath)
      if (!fileInfo.exists) {
        throw new Error('File not found')
      }
      const fileSize = fileInfo.size

      // Compute file hashes
      const { chunkHashes, fileHash, totalChunks } = await computeFileChunkHashes(
        filePath,
        CHUNK_SIZE
      )

      // Initialize upload state
      const uploadState: UploadState = {
        evidenceId,
        tusUrl,
        videoId: '',
        totalChunks,
        uploadedChunks: 0,
        status: 'uploading',
        progress: 0,
        fileHash,
        chunkHashes,
      }
      await saveUploadState(uploadState)

      // Read file as base64 for upload
      const fileContent = await FileSystem.readAsStringAsync(filePath, {
        encoding: FileSystem.EncodingType.Base64,
      })

      // Convert base64 to blob
      const byteCharacters = atob(fileContent)
      const byteNumbers = new Array(byteCharacters.length)
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      const byteArray = new Uint8Array(byteNumbers)
      const blob = new Blob([byteArray], { type: 'video/mp4' })

      // Create TUS upload
      const upload = new tus.Upload(blob, {
        endpoint: tusUrl,
        retryDelays: [0, 1000, 3000, 5000],
        chunkSize: CHUNK_SIZE,
        metadata: {
          filename: `evidence_${evidenceId}.mp4`,
          filetype: 'video/mp4',
        },
        onError: async (error) => {
          uploadState.status = 'failed'
          await saveUploadState(uploadState)
          reject(error)
        },
        onProgress: async (bytesUploaded, bytesTotal) => {
          const progress = Math.round((bytesUploaded / bytesTotal) * 100)
          uploadState.progress = progress
          uploadState.uploadedChunks = Math.floor(bytesUploaded / CHUNK_SIZE)
          await saveUploadState(uploadState)
          onProgress(progress)

          // Report chunk to server
          const currentChunk = Math.floor(bytesUploaded / CHUNK_SIZE)
          if (currentChunk > 0 && chunkHashes[currentChunk - 1]) {
            const isFinal = currentChunk >= totalChunks
            try {
              await reportChunk(
                evidenceId,
                currentChunk - 1,
                chunkHashes[currentChunk - 1],
                CHUNK_SIZE,
                totalChunks,
                isFinal,
                isFinal ? fileHash : undefined
              )
              if (onChunkComplete) {
                onChunkComplete(currentChunk - 1, totalChunks)
              }
            } catch (err) {
              console.error('Failed to report chunk:', err)
            }
          }
        },
        onSuccess: async () => {
          // Report final completion
          try {
            await reportCompletion(evidenceId, fileHash)
            uploadState.status = 'complete'
            uploadState.progress = 100
            await saveUploadState(uploadState)
            await clearUploadState(evidenceId)
            resolve()
          } catch (err) {
            uploadState.status = 'failed'
            await saveUploadState(uploadState)
            reject(err)
          }
        },
      })

      // Start the upload
      upload.start()
    } catch (error) {
      reject(error)
    }
  })
}

/**
 * Resume an interrupted upload.
 *
 * @param evidenceId - Evidence ID to resume
 * @returns Current upload state from server
 */
export async function resumeUpload(evidenceId: string): Promise<UploadState | null> {
  // First check local state
  const localState = await loadUploadState(evidenceId)

  // Then check server state
  const token = await getAuthToken()
  if (!token) {
    throw new Error('Not authenticated')
  }

  const response = await fetch(
    `${API_BASE_URL}/api/upload/resume?evidenceId=${evidenceId}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || 'Failed to get upload state')
  }

  const serverState = await response.json()

  // Merge local and server state
  if (localState && serverState.canResume) {
    return {
      ...localState,
      uploadedChunks: serverState.uploadedChunks,
      status: serverState.status as UploadState['status'],
    }
  }

  return null
}

/**
 * Get the current upload state for an evidence ID.
 */
export async function getUploadState(evidenceId: string): Promise<UploadState | null> {
  return loadUploadState(evidenceId)
}

/**
 * Start a complete upload flow: initiate, upload, and complete.
 */
export async function startUpload(
  filePath: string,
  params: InitiateUploadParams,
  onProgress: (progress: number) => void
): Promise<{
  evidenceId: string
  success: boolean
}> {
  // Compute file hash first
  const { fileHash, totalSize } = await computeFileChunkHashes(filePath, CHUNK_SIZE)

  // Initiate upload with hash
  const initResult = await initiateUpload({
    ...params,
    fileHash,
    fileSizeBytes: totalSize,
  })

  // Upload using TUS
  await uploadWithTus(
    filePath,
    initResult.tusUrl,
    initResult.evidenceId,
    onProgress
  )

  return {
    evidenceId: initResult.evidenceId,
    success: true,
  }
}

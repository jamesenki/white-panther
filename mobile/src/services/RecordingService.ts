import { Camera, CameraRecordingOptions, CameraView } from 'expo-camera'
import * as FileSystem from 'expo-file-system/legacy'
import { supabase } from '@/lib/supabase'
import {
  getCurrentLocation,
  requestLocationPermission,
  GpsLocation,
} from './LocationService'
import { startUpload, getUploadState, UploadState } from './UploadService'

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || ''

export interface RecordingState {
  isRecording: boolean
  isPaused: boolean
  duration: number
  uploadProgress: number
  caseId: string | null
  evidenceId: string | null
  error: string | null
}

export interface StartRecordingResult {
  caseId: string
  evidenceId?: string
}

// Module-level state
let currentRecordingState: RecordingState = {
  isRecording: false,
  isPaused: false,
  duration: 0,
  uploadProgress: 0,
  caseId: null,
  evidenceId: null,
  error: null,
}

let cameraRef: CameraView | null = null
let recordingUri: string | null = null
let durationInterval: NodeJS.Timeout | null = null
let stateListeners: ((state: RecordingState) => void)[] = []

/**
 * Set the camera reference for recording
 */
export function setCameraRef(ref: CameraView | null): void {
  cameraRef = ref
}

/**
 * Subscribe to recording state changes
 */
export function subscribeToRecordingState(
  listener: (state: RecordingState) => void
): () => void {
  stateListeners.push(listener)
  // Return unsubscribe function
  return () => {
    stateListeners = stateListeners.filter((l) => l !== listener)
  }
}

/**
 * Update recording state and notify listeners
 */
function updateState(updates: Partial<RecordingState>): void {
  currentRecordingState = { ...currentRecordingState, ...updates }
  stateListeners.forEach((listener) => listener(currentRecordingState))
}

/**
 * Get the current recording state
 */
export function getRecordingState(): RecordingState {
  return { ...currentRecordingState }
}

/**
 * Request all required permissions for recording
 */
export async function requestRecordingPermissions(): Promise<{
  camera: boolean
  microphone: boolean
  location: boolean
}> {
  const [cameraPermission, microphonePermission] = await Promise.all([
    Camera.requestCameraPermissionsAsync(),
    Camera.requestMicrophonePermissionsAsync(),
  ])

  const locationGranted = await requestLocationPermission()

  return {
    camera: cameraPermission.status === 'granted',
    microphone: microphonePermission.status === 'granted',
    location: locationGranted,
  }
}

/**
 * Check if all required permissions are granted
 */
export async function hasRecordingPermissions(): Promise<boolean> {
  const [cameraPermission, microphonePermission] = await Promise.all([
    Camera.getCameraPermissionsAsync(),
    Camera.getMicrophonePermissionsAsync(),
  ])

  const { location } = await requestRecordingPermissions()

  return (
    cameraPermission.status === 'granted' &&
    microphonePermission.status === 'granted' &&
    location
  )
}

/**
 * Get authentication token for API requests
 */
async function getAuthToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  return session?.access_token || null
}

/**
 * Create a new case for the recording
 */
async function createCase(
  location: GpsLocation,
  timestamp: string
): Promise<string> {
  const token = await getAuthToken()
  if (!token) {
    throw new Error('Not authenticated')
  }

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    throw new Error('User not found')
  }

  // Create case via Supabase
  const { data: caseData, error } = await supabase
    .from('cases')
    .insert({
      user_id: user.id,
      incident_timestamp: timestamp,
      incident_location_lat: location.lat,
      incident_location_lng: location.lng,
      status: 'pending',
    })
    .select()
    .single()

  if (error || !caseData) {
    throw new Error(error?.message || 'Failed to create case')
  }

  return caseData.id
}

/**
 * Start emergency video recording.
 *
 * This is the main entry point for one-tap recording.
 * It handles permissions, location, case creation, and starts recording.
 *
 * @returns Case ID of the created case
 */
export async function startRecording(): Promise<StartRecordingResult> {
  if (currentRecordingState.isRecording) {
    throw new Error('Recording already in progress')
  }

  if (!cameraRef) {
    throw new Error('Camera not initialized. Make sure to call setCameraRef first.')
  }

  // Reset state
  updateState({
    isRecording: false,
    isPaused: false,
    duration: 0,
    uploadProgress: 0,
    caseId: null,
    evidenceId: null,
    error: null,
  })

  try {
    // Get current location
    let location: GpsLocation
    try {
      location = await getCurrentLocation()
    } catch {
      // Use default location if GPS fails
      location = { lat: 0, lng: 0, accuracy: null, timestamp: Date.now() }
    }

    const timestamp = new Date().toISOString()

    // Create case first
    const caseId = await createCase(location, timestamp)
    updateState({ caseId })

    // Create recordings directory if it doesn't exist
    const recordingsDir = `${FileSystem.documentDirectory}recordings/`
    const dirInfo = await FileSystem.getInfoAsync(recordingsDir)
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(recordingsDir, { intermediates: true })
    }

    // Set up recording options
    const recordingOptions: CameraRecordingOptions = {
      maxDuration: 3600, // 1 hour max
    }

    // Start duration timer
    durationInterval = setInterval(() => {
      updateState({ duration: currentRecordingState.duration + 1 })
    }, 1000)

    // Start recording
    updateState({ isRecording: true })

    const recordingPromise = cameraRef.recordAsync(recordingOptions)

    // Store the recording promise result when it completes
    recordingPromise.then((result) => {
      if (result) {
        recordingUri = result.uri
      }
    })

    return { caseId }
  } catch (error) {
    // Clean up on error
    if (durationInterval) {
      clearInterval(durationInterval)
      durationInterval = null
    }

    const errorMessage =
      error instanceof Error ? error.message : 'Failed to start recording'
    updateState({ error: errorMessage, isRecording: false })
    throw error
  }
}

/**
 * Stop the current recording and upload the video.
 *
 * @returns Evidence ID of the uploaded video
 */
export async function stopRecording(): Promise<{
  caseId: string
  evidenceId: string
}> {
  if (!currentRecordingState.isRecording) {
    throw new Error('No recording in progress')
  }

  if (!cameraRef) {
    throw new Error('Camera not initialized')
  }

  const { caseId } = currentRecordingState
  if (!caseId) {
    throw new Error('No case ID found')
  }

  try {
    // Stop the duration timer
    if (durationInterval) {
      clearInterval(durationInterval)
      durationInterval = null
    }

    // Stop recording
    cameraRef.stopRecording()
    updateState({ isRecording: false })

    // Wait for the recording to be saved
    // The recording URI should have been set by the recordAsync promise
    // Give it a moment to complete
    await new Promise((resolve) => setTimeout(resolve, 500))

    if (!recordingUri) {
      throw new Error('Recording file not found')
    }

    // Get location for evidence
    let location: GpsLocation
    try {
      location = await getCurrentLocation()
    } catch {
      location = { lat: 0, lng: 0, accuracy: null, timestamp: Date.now() }
    }

    // Start upload
    const uploadResult = await startUpload(
      recordingUri,
      {
        caseId,
        gpsLat: location.lat,
        gpsLng: location.lng,
        captureTimestamp: new Date().toISOString(),
      },
      (progress) => {
        updateState({ uploadProgress: progress })
      }
    )

    updateState({ evidenceId: uploadResult.evidenceId, uploadProgress: 100 })

    // Clean up local file after successful upload
    try {
      await FileSystem.deleteAsync(recordingUri, { idempotent: true })
    } catch {
      // Ignore cleanup errors
    }

    recordingUri = null

    return {
      caseId,
      evidenceId: uploadResult.evidenceId,
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Failed to stop recording'
    updateState({ error: errorMessage })
    throw error
  }
}

/**
 * Cancel the current recording without saving.
 */
export async function cancelRecording(): Promise<void> {
  if (!currentRecordingState.isRecording) {
    return
  }

  if (cameraRef) {
    cameraRef.stopRecording()
  }

  if (durationInterval) {
    clearInterval(durationInterval)
    durationInterval = null
  }

  // Clean up recording file if it exists
  if (recordingUri) {
    try {
      await FileSystem.deleteAsync(recordingUri, { idempotent: true })
    } catch {
      // Ignore cleanup errors
    }
    recordingUri = null
  }

  updateState({
    isRecording: false,
    isPaused: false,
    duration: 0,
    uploadProgress: 0,
    caseId: null,
    evidenceId: null,
    error: null,
  })
}

/**
 * Format duration in seconds to MM:SS string
 */
export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

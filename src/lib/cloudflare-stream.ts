/**
 * Cloudflare Stream API client for video upload and playback
 *
 * Uses Cloudflare Stream Direct Creator Uploads (TUS protocol)
 * for reliable, resumable uploads directly from mobile clients.
 *
 * @see https://developers.cloudflare.com/stream/uploading-videos/direct-creator-uploads/
 */

// Environment variables
const CLOUDFLARE_ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID
const CLOUDFLARE_STREAM_API_TOKEN = process.env.CLOUDFLARE_STREAM_API_TOKEN
const CLOUDFLARE_STREAM_SUBDOMAIN = process.env.CLOUDFLARE_STREAM_SUBDOMAIN

const CLOUDFLARE_API_BASE = 'https://api.cloudflare.com/client/v4'

// Type definitions
export type UploadMetadata = {
  caseId: string
  evidenceId: string
  maxDurationSeconds?: number
  allowedOrigins?: string[]
}

export type DirectUploadResponse = {
  uploadURL: string  // TUS endpoint for direct upload
  uid: string        // Cloudflare video ID
  watermark?: string
}

export type VideoStatus = {
  uid: string
  status: {
    state: 'pendingupload' | 'downloading' | 'queued' | 'inprogress' | 'ready' | 'error'
    pctComplete?: string
    errorReasonCode?: string
    errorReasonText?: string
  }
  meta?: Record<string, string>
  created?: string
  modified?: string
  size?: number
  duration?: number
  thumbnail?: string
  playback?: {
    hls?: string
    dash?: string
  }
  input?: {
    width?: number
    height?: number
  }
  readyToStream?: boolean
  requireSignedURLs?: boolean
}

type CloudflareAPIResponse<T> = {
  success: boolean
  errors: Array<{ code: number; message: string }>
  messages: Array<{ code: number; message: string }>
  result: T
}

/**
 * Validates that required Cloudflare environment variables are set
 * @throws Error if any required environment variable is missing
 */
function validateConfig(): void {
  if (!CLOUDFLARE_ACCOUNT_ID) {
    throw new Error('CLOUDFLARE_ACCOUNT_ID environment variable is required')
  }
  if (!CLOUDFLARE_STREAM_API_TOKEN) {
    throw new Error('CLOUDFLARE_STREAM_API_TOKEN environment variable is required')
  }
}

/**
 * Creates a direct creator upload URL for TUS protocol uploads.
 * The client can upload directly to Cloudflare without going through our server.
 *
 * @param metadata - Upload metadata including case and evidence IDs
 * @returns Promise containing the TUS upload URL and video ID
 *
 * @example
 * const { uploadURL, uid } = await createDirectUpload({
 *   caseId: 'uuid-here',
 *   evidenceId: 'uuid-here',
 *   maxDurationSeconds: 3600
 * })
 */
export async function createDirectUpload(
  metadata: UploadMetadata
): Promise<DirectUploadResponse> {
  validateConfig()

  const url = `${CLOUDFLARE_API_BASE}/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream?direct_user=true`

  // Calculate upload expiration (4 hours from now)
  const expiry = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()

  const body = {
    maxDurationSeconds: metadata.maxDurationSeconds || 3600, // Default 1 hour max
    expiry,
    requireSignedURLs: true, // Security: require signed URLs for playback
    allowedOrigins: metadata.allowedOrigins || ['*'],
    meta: {
      caseId: metadata.caseId,
      evidenceId: metadata.evidenceId,
    },
    creator: metadata.evidenceId, // Use evidenceId as creator for tracking
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CLOUDFLARE_STREAM_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Cloudflare API error: ${response.status} - ${errorText}`)
  }

  const data = await response.json() as CloudflareAPIResponse<{
    uploadURL: string
    uid: string
    watermark?: { uid: string }
  }>

  if (!data.success) {
    const errorMessage = data.errors.map(e => e.message).join(', ')
    throw new Error(`Cloudflare API error: ${errorMessage}`)
  }

  return {
    uploadURL: data.result.uploadURL,
    uid: data.result.uid,
    watermark: data.result.watermark?.uid,
  }
}

/**
 * Gets the current status of a video upload/processing.
 *
 * @param videoId - The Cloudflare video UID
 * @returns Promise containing the video status
 *
 * @example
 * const status = await getVideoStatus('video-uid-here')
 * if (status.status.state === 'ready') {
 *   console.log('Video is ready for playback')
 * }
 */
export async function getVideoStatus(videoId: string): Promise<VideoStatus> {
  validateConfig()

  const url = `${CLOUDFLARE_API_BASE}/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/${videoId}`

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${CLOUDFLARE_STREAM_API_TOKEN}`,
    },
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Cloudflare API error: ${response.status} - ${errorText}`)
  }

  const data = await response.json() as CloudflareAPIResponse<VideoStatus>

  if (!data.success) {
    const errorMessage = data.errors.map(e => e.message).join(', ')
    throw new Error(`Cloudflare API error: ${errorMessage}`)
  }

  return data.result
}

/**
 * Generates a signed playback URL for a video.
 * Required because we set requireSignedURLs: true for security.
 *
 * @param videoId - The Cloudflare video UID
 * @param expiresInHours - How long the signed URL should be valid (default 6 hours)
 * @returns Promise containing the signed playback URL
 *
 * @example
 * const signedUrl = await generateSignedUrl('video-uid-here', 24)
 * // Use signedUrl in video player
 */
export async function generateSignedUrl(
  videoId: string,
  expiresInHours: number = 6
): Promise<string> {
  validateConfig()

  if (!CLOUDFLARE_STREAM_SUBDOMAIN) {
    throw new Error('CLOUDFLARE_STREAM_SUBDOMAIN environment variable is required for signed URLs')
  }

  // Get a signed token from the Cloudflare API
  const url = `${CLOUDFLARE_API_BASE}/accounts/${CLOUDFLARE_ACCOUNT_ID}/stream/${videoId}/token`

  // Calculate expiration time in seconds from now
  const expiresIn = expiresInHours * 60 * 60

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CLOUDFLARE_STREAM_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + expiresIn,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Cloudflare API error: ${response.status} - ${errorText}`)
  }

  const data = await response.json() as CloudflareAPIResponse<{ token: string }>

  if (!data.success) {
    const errorMessage = data.errors.map(e => e.message).join(', ')
    throw new Error(`Cloudflare API error: ${errorMessage}`)
  }

  // Construct the signed playback URL
  // Format: https://{subdomain}/token/{signed-token}/manifest/video.m3u8
  return `https://${CLOUDFLARE_STREAM_SUBDOMAIN}/${data.result.token}/manifest/video.m3u8`
}

/**
 * Verifies a Cloudflare webhook signature.
 * Webhooks are signed using HMAC-SHA256 with the webhook secret.
 *
 * @param payload - The raw webhook payload string
 * @param signature - The signature from X-Cloudflare-Stream-Webhook-Secret header
 * @param secret - The webhook secret configured in Cloudflare dashboard
 * @returns boolean indicating if the signature is valid
 *
 * Note: Cloudflare Stream webhooks currently don't use a standard signature
 * verification method. This function is a placeholder for when they add one,
 * or for custom verification using a shared secret.
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret?: string
): boolean {
  // Cloudflare Stream webhooks currently use a simple secret header comparison
  // rather than HMAC signature verification
  if (!secret) {
    // If no secret configured, skip verification (not recommended for production)
    console.warn('Webhook secret not configured - skipping signature verification')
    return true
  }

  // Simple secret comparison for Cloudflare webhooks
  // They send the secret itself in the header, not a signature
  return signature === secret
}

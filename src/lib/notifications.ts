import { createClient } from '@/lib/supabase/server'
import type { NotificationSubscription } from '@/types/database'

// OneSignal REST API endpoint
const ONESIGNAL_API_URL = 'https://onesignal.com/api/v1/notifications'

interface SendPushResult {
  success: boolean
  error?: string
  notificationId?: string
}

interface SendSmsResult {
  success: boolean
  error?: string
  messageSid?: string
}

interface NotifyAttorneyResult {
  success: boolean
  channels: {
    push?: { sent: boolean; error?: string }
    sms?: { sent: boolean; error?: string }
    email?: { sent: boolean; error?: string }
  }
}

/**
 * Send a push notification via OneSignal
 */
export async function sendPushNotification(
  playerId: string,
  title: string,
  message: string,
  url?: string
): Promise<SendPushResult> {
  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID
  const apiKey = process.env.ONESIGNAL_REST_API_KEY

  if (!appId || !apiKey) {
    return { success: false, error: 'OneSignal not configured' }
  }

  try {
    const response = await fetch(ONESIGNAL_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${apiKey}`,
      },
      body: JSON.stringify({
        app_id: appId,
        include_player_ids: [playerId],
        headings: { en: title },
        contents: { en: message },
        url: url,
        // Chrome-specific options for better visibility
        chrome_web_badge: '/icon-192.png',
        priority: 10, // High priority for immediate delivery
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        error: data.errors?.[0] || 'Failed to send push notification',
      }
    }

    return {
      success: true,
      notificationId: data.id,
    }
  } catch (error) {
    console.error('Push notification error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Send an SMS notification via Twilio
 */
export async function sendSmsNotification(
  phone: string,
  message: string
): Promise<SendSmsResult> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID
  const authToken = process.env.TWILIO_AUTH_TOKEN
  const fromNumber = process.env.TWILIO_PHONE_NUMBER

  if (!accountSid || !authToken || !fromNumber) {
    return { success: false, error: 'Twilio not configured' }
  }

  try {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`
    const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64')

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${auth}`,
      },
      body: new URLSearchParams({
        To: phone,
        From: fromNumber,
        Body: message,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return {
        success: false,
        error: data.message || 'Failed to send SMS',
      }
    }

    return {
      success: true,
      messageSid: data.sid,
    }
  } catch (error) {
    console.error('SMS notification error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}

/**
 * Check if current time is within quiet hours
 */
export function checkQuietHours(subscription: NotificationSubscription): boolean {
  if (!subscription.quiet_hours_start || !subscription.quiet_hours_end) {
    return false
  }

  const now = new Date()
  const currentTime = now.toTimeString().slice(0, 5) // HH:MM format

  const start = subscription.quiet_hours_start.slice(0, 5)
  const end = subscription.quiet_hours_end.slice(0, 5)

  // Handle overnight quiet hours (e.g., 22:00 to 07:00)
  if (start > end) {
    return currentTime >= start || currentTime < end
  }

  // Normal quiet hours (e.g., 09:00 to 17:00)
  return currentTime >= start && currentTime < end
}

/**
 * Notify an attorney about a case match
 */
export async function notifyAttorneyOfMatch(
  attorneyId: string,
  caseId: string,
  isLive: boolean
): Promise<NotifyAttorneyResult> {
  const supabase = await createClient()

  // Fetch attorney's notification subscription
  const { data: subscription, error: subError } = await supabase
    .from('notification_subscriptions')
    .select('*')
    .eq('attorney_id', attorneyId)
    .single()

  if (subError || !subscription) {
    return {
      success: false,
      channels: {},
    }
  }

  // Check quiet hours
  const inQuietHours = checkQuietHours(subscription)

  // Determine if we should notify based on preferences
  const shouldNotify =
    (isLive && subscription.notify_live_matches) ||
    (!isLive && subscription.notify_new_matches)

  if (!shouldNotify) {
    return { success: true, channels: {} }
  }

  const result: NotifyAttorneyResult = {
    success: true,
    channels: {},
  }

  // Build notification message
  const title = isLive
    ? 'URGENT: Live Case Match'
    : 'New Case Available'

  const message = isLive
    ? 'A client needs immediate legal assistance. Open the app to review the case.'
    : 'A new case matching your specializations is available for review.'

  const caseUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/dashboard/cases/${caseId}`

  // Try push notification first (unless in quiet hours)
  if (subscription.push_enabled && subscription.push_subscription && !inQuietHours) {
    const playerId =
      typeof subscription.push_subscription === 'object' &&
      subscription.push_subscription !== null &&
      'playerId' in subscription.push_subscription
        ? (subscription.push_subscription as { playerId: string }).playerId
        : null

    if (playerId) {
      const pushResult = await sendPushNotification(playerId, title, message, caseUrl)
      result.channels.push = {
        sent: pushResult.success,
        error: pushResult.error,
      }

      // Log notification attempt
      await logNotification(supabase, {
        attorney_id: attorneyId,
        case_id: caseId,
        channel: 'push',
        status: pushResult.success ? 'sent' : 'failed',
        message_type: isLive ? 'live_match' : 'new_match',
        payload: { title, message },
        error_message: pushResult.error,
      })
    }
  }

  // Fallback to SMS for live cases if push fails or is disabled
  if (
    isLive &&
    subscription.sms_enabled &&
    subscription.sms_verified &&
    subscription.sms_phone &&
    (!result.channels.push?.sent || !subscription.push_enabled)
  ) {
    const smsMessage = `WHITE PANTHER URGENT: ${message} ${caseUrl}`
    const smsResult = await sendSmsNotification(subscription.sms_phone, smsMessage)
    result.channels.sms = {
      sent: smsResult.success,
      error: smsResult.error,
    }

    // Log notification attempt
    await logNotification(supabase, {
      attorney_id: attorneyId,
      case_id: caseId,
      channel: 'sms',
      status: smsResult.success ? 'sent' : 'failed',
      message_type: 'live_match',
      payload: { message: smsMessage },
      error_message: smsResult.error,
    })
  }

  // Check if any notification was successfully sent
  result.success =
    Object.values(result.channels).some((ch) => ch?.sent) ||
    Object.keys(result.channels).length === 0

  return result
}

/**
 * Log a notification attempt to the database
 */
async function logNotification(
  supabase: Awaited<ReturnType<typeof createClient>>,
  data: {
    attorney_id: string
    case_id: string
    channel: 'push' | 'sms' | 'email'
    status: 'sent' | 'delivered' | 'failed' | 'clicked'
    message_type: string
    payload: { title?: string; message?: string }
    error_message?: string
  }
) {
  try {
    await supabase.from('notification_log').insert({
      attorney_id: data.attorney_id,
      case_id: data.case_id,
      channel: data.channel,
      status: data.status,
      message_type: data.message_type,
      payload: data.payload as unknown as import('@/types/database').Json,
      error_message: data.error_message || null,
    })
  } catch (error) {
    console.error('Failed to log notification:', error)
  }
}

/**
 * Check if Twilio is configured
 */
export function isTwilioConfigured(): boolean {
  return !!(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER
  )
}

/**
 * Check if OneSignal is configured
 */
export function isOneSignalConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID &&
    process.env.ONESIGNAL_REST_API_KEY
  )
}

/**
 * Send a match notification to an attorney with tier-appropriate urgency
 *
 * For live tier attorneys with premium clients: Push + SMS immediately
 * For standard matches: Push only (SMS fallback handled by SLA cron)
 */
export async function sendMatchNotification(
  attorneyId: string,
  caseId: string,
  clientTier: 'standard' | 'premium'
): Promise<NotifyAttorneyResult> {
  const supabase = await createClient()

  // Fetch attorney details and notification preferences
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id, tier_commitment, full_name')
    .eq('id', attorneyId)
    .single()

  if (attorneyError || !attorney) {
    console.error('Failed to fetch attorney for notification:', attorneyError)
    return { success: false, channels: {} }
  }

  // Fetch notification subscription
  const { data: subscription, error: subError } = await supabase
    .from('notification_subscriptions')
    .select('*')
    .eq('attorney_id', attorneyId)
    .single()

  if (subError || !subscription) {
    console.error('No notification subscription found for attorney:', attorneyId)
    return { success: false, channels: {} }
  }

  // Fetch case details for notification content
  const { data: caseData } = await supabase
    .from('cases')
    .select('incident_type, incident_location_address, sla_deadline')
    .eq('id', caseId)
    .single()

  // Determine urgency level
  const isPremiumClient = clientTier === 'premium'
  const isLiveAttorney = attorney.tier_commitment === 'live'
  const isUrgent = isPremiumClient && isLiveAttorney

  // Check quiet hours (respect for standard, override for urgent)
  const inQuietHours = checkQuietHours(subscription)
  const shouldRespectQuietHours = !isUrgent && inQuietHours

  // Build notification content
  const incidentType = caseData?.incident_type || 'Incident'
  const location = caseData?.incident_location_address
    ? extractCity(caseData.incident_location_address)
    : 'Unknown location'

  const title = isUrgent
    ? 'URGENT: New Premium Case'
    : 'New Case Available'

  const message = isUrgent
    ? `Priority ${incidentType} in ${location}. 15-minute response required.`
    : `New ${incidentType} case in ${location} is available for review.`

  const caseUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/dashboard/cases/${caseId}`

  const result: NotifyAttorneyResult = {
    success: true,
    channels: {},
  }

  // Send push notification (unless in quiet hours and not urgent)
  if (subscription.push_enabled && subscription.push_subscription && !shouldRespectQuietHours) {
    const playerId =
      typeof subscription.push_subscription === 'object' &&
      subscription.push_subscription !== null &&
      'playerId' in subscription.push_subscription
        ? (subscription.push_subscription as { playerId: string }).playerId
        : null

    if (playerId) {
      const pushResult = await sendPushNotification(playerId, title, message, caseUrl)
      result.channels.push = {
        sent: pushResult.success,
        error: pushResult.error,
      }

      await logNotification(supabase, {
        attorney_id: attorneyId,
        case_id: caseId,
        channel: 'push',
        status: pushResult.success ? 'sent' : 'failed',
        message_type: isUrgent ? 'urgent_match' : 'new_match',
        payload: { title, message },
        error_message: pushResult.error,
      })
    }
  }

  // Send SMS for urgent cases or as immediate fallback for premium clients
  if (
    isUrgent &&
    subscription.sms_enabled &&
    subscription.sms_verified &&
    subscription.sms_phone
  ) {
    const smsMessage = `WHITE PANTHER ${isUrgent ? 'URGENT' : ''}: ${message} ${caseUrl}`
    const smsResult = await sendSmsNotification(subscription.sms_phone, smsMessage)
    result.channels.sms = {
      sent: smsResult.success,
      error: smsResult.error,
    }

    await logNotification(supabase, {
      attorney_id: attorneyId,
      case_id: caseId,
      channel: 'sms',
      status: smsResult.success ? 'sent' : 'failed',
      message_type: 'urgent_match',
      payload: { message: smsMessage },
      error_message: smsResult.error,
    })
  }

  result.success =
    Object.values(result.channels).some((ch) => ch?.sent) ||
    Object.keys(result.channels).length === 0

  return result
}

/**
 * Extract city from address string
 */
function extractCity(address: string): string {
  // Simple extraction - take first comma-separated part or first few words
  const parts = address.split(',')
  if (parts.length > 1) {
    return parts[0].trim()
  }
  const words = address.split(' ')
  return words.slice(0, 3).join(' ')
}

/**
 * Check if a case has breached its SLA deadline
 * Used by cron jobs to escalate unresponded matches
 */
export async function checkSlaDeadline(caseId: string): Promise<{
  breached: boolean
  minutesOverdue?: number
}> {
  const supabase = await createClient()

  const { data: caseData, error } = await supabase
    .from('cases')
    .select('sla_deadline, status, attorney_id')
    .eq('id', caseId)
    .single()

  if (error || !caseData) {
    console.error('Failed to fetch case for SLA check:', error)
    return { breached: false }
  }

  // Only check matched cases (not yet accepted)
  if (caseData.status !== 'matched' || !caseData.sla_deadline) {
    return { breached: false }
  }

  const now = new Date()
  const deadline = new Date(caseData.sla_deadline)

  if (now > deadline) {
    const minutesOverdue = Math.floor((now.getTime() - deadline.getTime()) / 1000 / 60)

    // Log SLA breach
    console.warn(`SLA breach for case ${caseId}: ${minutesOverdue} minutes overdue`)

    // Send escalation notification to attorney
    if (caseData.attorney_id) {
      await sendSlaEscalation(caseData.attorney_id, caseId, minutesOverdue)
    }

    return { breached: true, minutesOverdue }
  }

  return { breached: false }
}

/**
 * Send SLA escalation notification
 */
async function sendSlaEscalation(
  attorneyId: string,
  caseId: string,
  minutesOverdue: number
): Promise<void> {
  const supabase = await createClient()

  const { data: subscription } = await supabase
    .from('notification_subscriptions')
    .select('*')
    .eq('attorney_id', attorneyId)
    .single()

  if (!subscription) return

  const title = 'ACTION REQUIRED: Case Response Overdue'
  const message = `Your assigned case is ${minutesOverdue} minutes past the response deadline. Please respond immediately.`
  const caseUrl = `${process.env.NEXT_PUBLIC_APP_URL || ''}/dashboard/cases/${caseId}`

  // Always try push for escalations
  if (subscription.push_enabled && subscription.push_subscription) {
    const playerId =
      typeof subscription.push_subscription === 'object' &&
      subscription.push_subscription !== null &&
      'playerId' in subscription.push_subscription
        ? (subscription.push_subscription as { playerId: string }).playerId
        : null

    if (playerId) {
      await sendPushNotification(playerId, title, message, caseUrl)
    }
  }

  // Always try SMS for escalations if available
  if (subscription.sms_enabled && subscription.sms_verified && subscription.sms_phone) {
    const smsMessage = `WHITE PANTHER: ${message} ${caseUrl}`
    await sendSmsNotification(subscription.sms_phone, smsMessage)
  }

  // Log escalation
  await logNotification(supabase, {
    attorney_id: attorneyId,
    case_id: caseId,
    channel: 'push',
    status: 'sent',
    message_type: 'sla_escalation',
    payload: { title, message: `${message} (${minutesOverdue} min overdue)` },
    error_message: undefined,
  })
}

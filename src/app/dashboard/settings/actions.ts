'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { sendPushNotification, sendSmsNotification, isOneSignalConfigured, isTwilioConfigured } from '@/lib/notifications'

interface NotificationSettingsUpdate {
  push_enabled: boolean
  sms_enabled: boolean
  sms_phone: string | null
  email_enabled: boolean
  notify_new_matches: boolean
  notify_live_matches: boolean
  notify_case_updates: boolean
  quiet_hours_start: string | null
  quiet_hours_end: string | null
}

export async function updateNotificationSettings(settings: NotificationSettingsUpdate) {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Get attorney profile
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    return { error: 'Attorney profile not found' }
  }

  // Format quiet hours as TIME type
  const quietHoursStart = settings.quiet_hours_start
    ? `${settings.quiet_hours_start}:00`
    : null
  const quietHoursEnd = settings.quiet_hours_end
    ? `${settings.quiet_hours_end}:00`
    : null

  // Upsert notification subscription
  const { error: upsertError } = await supabase
    .from('notification_subscriptions')
    .upsert(
      {
        attorney_id: attorney.id,
        push_enabled: settings.push_enabled,
        sms_enabled: settings.sms_enabled,
        sms_phone: settings.sms_phone,
        email_enabled: settings.email_enabled,
        notify_new_matches: settings.notify_new_matches,
        notify_live_matches: settings.notify_live_matches,
        notify_case_updates: settings.notify_case_updates,
        quiet_hours_start: quietHoursStart,
        quiet_hours_end: quietHoursEnd,
      },
      {
        onConflict: 'attorney_id',
      }
    )

  if (upsertError) {
    console.error('Failed to update settings:', upsertError)
    return { error: 'Failed to save settings' }
  }

  revalidatePath('/dashboard/settings')

  return { success: true }
}

export async function testPushNotification() {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Get attorney profile
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    return { error: 'Attorney profile not found' }
  }

  // Check configuration
  if (!isOneSignalConfigured()) {
    return { error: 'Push notifications not configured' }
  }

  // Get subscription
  const { data: subscription, error: subError } = await supabase
    .from('notification_subscriptions')
    .select('push_subscription')
    .eq('attorney_id', attorney.id)
    .single()

  if (subError || !subscription?.push_subscription) {
    return { error: 'No push subscription found' }
  }

  // Extract player ID
  const playerId =
    typeof subscription.push_subscription === 'object' &&
    subscription.push_subscription !== null &&
    'playerId' in subscription.push_subscription
      ? (subscription.push_subscription as { playerId: string }).playerId
      : null

  if (!playerId) {
    return { error: 'Invalid subscription' }
  }

  // Send test notification
  const result = await sendPushNotification(
    playerId,
    'Test Notification',
    'This is a test notification from White Panther. If you see this, push notifications are working!'
  )

  if (!result.success) {
    return { error: result.error || 'Failed to send notification' }
  }

  return { success: true }
}

export async function testSmsNotification(phone: string) {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Check configuration
  if (!isTwilioConfigured()) {
    return { error: 'SMS notifications not configured' }
  }

  // Validate phone number (basic validation)
  const phoneRegex = /^\+?[1-9]\d{7,14}$/
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')

  if (!phoneRegex.test(cleanPhone)) {
    return { error: 'Invalid phone number format' }
  }

  // Send test SMS
  const result = await sendSmsNotification(
    cleanPhone,
    'WHITE PANTHER TEST: This is a test SMS notification. If you see this, SMS notifications are working!'
  )

  if (!result.success) {
    return { error: result.error || 'Failed to send SMS' }
  }

  return { success: true }
}

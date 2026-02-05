import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPushNotification, isOneSignalConfigured } from '@/lib/notifications'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    // Get current user
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Get attorney profile
    const { data: attorney, error: attorneyError } = await supabase
      .from('attorneys')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (attorneyError || !attorney) {
      return NextResponse.json(
        { error: 'Attorney profile not found' },
        { status: 404 }
      )
    }

    // Check if OneSignal is configured
    if (!isOneSignalConfigured()) {
      return NextResponse.json(
        { error: 'Push notifications not configured' },
        { status: 503 }
      )
    }

    // Get attorney's subscription
    const { data: subscription, error: subError } = await supabase
      .from('notification_subscriptions')
      .select('push_subscription')
      .eq('attorney_id', attorney.id)
      .single()

    if (subError || !subscription?.push_subscription) {
      return NextResponse.json(
        { error: 'No push subscription found. Please enable notifications first.' },
        { status: 400 }
      )
    }

    // Extract player ID
    const playerId =
      typeof subscription.push_subscription === 'object' &&
      subscription.push_subscription !== null &&
      'playerId' in subscription.push_subscription
        ? (subscription.push_subscription as { playerId: string }).playerId
        : null

    if (!playerId) {
      return NextResponse.json(
        { error: 'Invalid push subscription' },
        { status: 400 }
      )
    }

    // Parse optional custom message
    const body = await request.json().catch(() => ({}))
    const title = body.title || 'Test Notification'
    const message = body.message || 'This is a test notification from White Panther'

    // Send test notification
    const result = await sendPushNotification(playerId, title, message)

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send notification' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      notificationId: result.notificationId,
    })
  } catch (error) {
    console.error('Test notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

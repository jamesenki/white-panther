import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendSmsNotification, isTwilioConfigured } from '@/lib/notifications'
import type { Json } from '@/types/database'

/**
 * Emergency Contact Notification Endpoint
 *
 * Sends SMS notifications to all of a user's emergency contacts when
 * they start an emergency recording.
 *
 * @see POST /api/notify/emergency-contacts
 */

type NotifyRequest = {
  caseId: string
}

type NotifyResponse = {
  success: boolean
  notifiedCount: number
  errors?: string[]
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as NotifyRequest

    if (!body.caseId) {
      return NextResponse.json({ error: 'caseId is required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Get the current user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
    }

    // Verify case belongs to user
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('id, user_id')
      .eq('id', body.caseId)
      .single()

    if (caseError || !caseData) {
      return NextResponse.json(
        { error: 'Case not found' },
        { status: 404 }
      )
    }

    if (caseData.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Not authorized to access this case' },
        { status: 403 }
      )
    }

    // Get user's profile with name
    const { data: userProfile } = await supabase
      .from('users')
      .select('full_name, phone')
      .eq('user_id', user.id)
      .single()

    const userName = userProfile?.full_name || userProfile?.phone || 'A user'

    // Get user's emergency contacts
    const { data: contacts, error: contactsError } = await supabase
      .from('emergency_contacts')
      .select('id, name, phone, priority')
      .eq('user_id', user.id)
      .order('priority', { ascending: true })

    if (contactsError) {
      console.error('Failed to fetch emergency contacts:', contactsError)
      return NextResponse.json(
        { error: 'Failed to fetch emergency contacts' },
        { status: 500 }
      )
    }

    if (!contacts || contacts.length === 0) {
      return NextResponse.json({
        success: true,
        notifiedCount: 0,
        errors: ['No emergency contacts configured'],
      } as NotifyResponse)
    }

    // Check if Twilio is configured
    if (!isTwilioConfigured()) {
      console.warn('Twilio not configured - cannot send SMS notifications')
      return NextResponse.json({
        success: false,
        notifiedCount: 0,
        errors: ['SMS notifications not configured'],
      } as NotifyResponse)
    }

    // Send SMS to each contact
    const errors: string[] = []
    let notifiedCount = 0

    const message = `${userName} has started an emergency recording. This is an automated notification from White Panther.`

    for (const contact of contacts) {
      try {
        const result = await sendSmsNotification(contact.phone, message)

        if (result.success) {
          notifiedCount++

          // Log successful notification
          await supabase.from('notification_log').insert({
            attorney_id: user.id, // Using user_id since this table was designed for attorneys
            case_id: body.caseId,
            channel: 'sms',
            status: 'sent',
            message_type: 'emergency_contact_alert',
            payload: {
              contact_id: contact.id,
              contact_name: contact.name,
              contact_phone: contact.phone,
              message_sid: result.messageSid,
            } as unknown as Json,
          })
        } else {
          errors.push(`Failed to notify ${contact.name}: ${result.error}`)

          // Log failed notification
          await supabase.from('notification_log').insert({
            attorney_id: user.id,
            case_id: body.caseId,
            channel: 'sms',
            status: 'failed',
            message_type: 'emergency_contact_alert',
            payload: {
              contact_id: contact.id,
              contact_name: contact.name,
              contact_phone: contact.phone,
            } as unknown as Json,
            error_message: result.error,
          })
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Unknown error'
        errors.push(`Failed to notify ${contact.name}: ${errorMessage}`)
      }
    }

    const response: NotifyResponse = {
      success: notifiedCount > 0,
      notifiedCount,
      errors: errors.length > 0 ? errors : undefined,
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Emergency contact notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

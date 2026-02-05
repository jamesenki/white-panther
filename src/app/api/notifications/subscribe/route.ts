import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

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

    // Parse request body
    const { playerId } = await request.json()

    if (!playerId) {
      return NextResponse.json(
        { error: 'Player ID is required' },
        { status: 400 }
      )
    }

    // Upsert notification subscription
    const { error: upsertError } = await supabase
      .from('notification_subscriptions')
      .upsert(
        {
          attorney_id: attorney.id,
          push_subscription: { playerId },
          push_enabled: true,
        },
        {
          onConflict: 'attorney_id',
        }
      )

    if (upsertError) {
      console.error('Failed to save subscription:', upsertError)
      return NextResponse.json(
        { error: 'Failed to save subscription' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Subscription error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

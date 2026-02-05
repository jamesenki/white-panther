import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { NotificationSettings } from '@/components/notification-settings'
import { isTwilioConfigured, isOneSignalConfigured } from '@/lib/notifications'

export default async function SettingsPage() {
  const supabase = await createClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get attorney profile
  const { data: attorney, error: attorneyError } = await supabase
    .from('attorneys')
    .select('id')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    redirect('/dashboard/profile')
  }

  // Get notification subscription
  const { data: subscription } = await supabase
    .from('notification_subscriptions')
    .select('*')
    .eq('attorney_id', attorney.id)
    .single()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your notification preferences and account settings.
        </p>
      </div>

      <NotificationSettings
        subscription={subscription}
        twilioConfigured={isTwilioConfigured()}
        onesignalConfigured={isOneSignalConfigured()}
      />
    </div>
  )
}

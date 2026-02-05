import { createClient } from '@/lib/supabase/server'
import { ProfileForm } from '@/components/profile-form'

export default async function ProfilePage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return null
  }

  // Fetch attorney profile
  const { data: attorney } = await supabase
    .from('attorneys')
    .select('*')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="text-gray-600">
          Manage your attorney profile and case preferences
        </p>
      </div>

      <ProfileForm attorney={attorney} email={user.email!} />
    </div>
  )
}

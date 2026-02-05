import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default async function DashboardPage() {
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

  // Check if profile is incomplete
  const isProfileIncomplete =
    !attorney ||
    !attorney.jurisdictions ||
    attorney.jurisdictions.length === 0 ||
    !attorney.specializations ||
    attorney.specializations.length === 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome, {attorney?.full_name || 'Attorney'}
        </h1>
        <p className="text-gray-600">
          Your attorney dashboard for White Panther evidence protection.
        </p>
      </div>

      {isProfileIncomplete && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800">Complete Your Profile</CardTitle>
            <CardDescription className="text-yellow-700">
              To start receiving case matches, please complete your profile with your
              jurisdictions and specializations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/dashboard/profile">
              <Button>Complete Profile</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Active Cases</CardTitle>
            <CardDescription>Cases you&apos;re currently handling</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">0</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Review</CardTitle>
            <CardDescription>Cases awaiting your decision</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">0</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tier Status</CardTitle>
            <CardDescription>Your current commitment level</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold capitalize">
              {attorney?.tier_commitment || 'Standard'}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

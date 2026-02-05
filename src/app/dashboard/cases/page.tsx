import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { CaseList } from '@/components/case-list'
import { CaseFilters } from '@/components/case-filters'
import { getRejectionLimit } from '@/lib/case-utils'
import type { CaseWithLimitedInfo, CaseStatus, IncidentType, ClientTier } from '@/types/database'

interface PageProps {
  searchParams: Promise<{
    type?: string
    status?: string
    tier?: string
    sort?: string
  }>
}

export default async function CasesPage({ searchParams }: PageProps) {
  const supabase = await createClient()
  const params = await searchParams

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
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    redirect('/dashboard/profile')
  }

  // Build query for cases
  let query = supabase.from('cases').select('*')

  // Parse filter params
  const typeFilters = params.type?.split(',').filter(Boolean) || []
  const statusFilters = params.status?.split(',').filter(Boolean) || []
  const tierFilters = params.tier?.split(',').filter(Boolean) || []
  const sortBy = params.sort || 'newest'

  // Apply filters
  if (typeFilters.length > 0) {
    query = query.in('incident_type', typeFilters as IncidentType[])
  }

  if (statusFilters.length > 0) {
    query = query.in('status', statusFilters as CaseStatus[])
  } else {
    // Default: show pending and matched cases for the attorney
    query = query.or(
      `status.eq.pending,status.eq.matched,and(attorney_id.eq.${attorney.id},status.in.(accepted,live,resolved))`
    )
  }

  if (tierFilters.length > 0) {
    query = query.in('client_tier', tierFilters as ClientTier[])
  }

  // Apply sorting
  switch (sortBy) {
    case 'oldest':
      query = query.order('created_at', { ascending: true })
      break
    case 'priority':
      // Premium first, then by date
      query = query
        .order('client_tier', { ascending: false })
        .order('created_at', { ascending: false })
      break
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false })
      break
  }

  const { data: casesRaw, error: casesError } = await query

  if (casesError) {
    console.error('Error fetching cases:', casesError)
  }

  // Get evidence counts for each case
  const cases: CaseWithLimitedInfo[] = []

  if (casesRaw) {
    for (const caseItem of casesRaw) {
      const { count } = await supabase
        .from('evidence')
        .select('*', { count: 'exact', head: true })
        .eq('case_id', caseItem.id)

      cases.push({
        ...caseItem,
        evidence_count: count || 0,
      })
    }
  }

  // Calculate stats
  const pendingCount = cases.filter((c) => c.status === 'pending').length
  const inProgressCount = cases.filter((c) =>
    ['matched', 'accepted', 'live'].includes(c.status)
  ).length

  const maxRejections = getRejectionLimit(attorney.tier_commitment)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Cases</h1>
        <p className="mt-1 text-sm text-gray-500">
          {pendingCount} pending case{pendingCount !== 1 ? 's' : ''}, {inProgressCount}{' '}
          in progress
        </p>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters sidebar */}
        <aside className="lg:col-span-1">
          <Suspense fallback={<div className="h-64 bg-gray-100 animate-pulse rounded-lg" />}>
            <CaseFilters />
          </Suspense>
        </aside>

        {/* Case list */}
        <div className="lg:col-span-3">
          <CaseList
            cases={cases}
            attorneyTier={attorney.tier_commitment}
            currentMonthRejections={attorney.current_month_rejections}
            maxRejections={maxRejections}
          />
        </div>
      </div>
    </div>
  )
}

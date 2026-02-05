import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CaseDetail } from '@/components/case-detail'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import type { AICaseNotes, LegalIssue, TimelineEvent } from '@/types/database'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function CaseDetailPage({ params }: PageProps) {
  const { id } = await params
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
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (attorneyError || !attorney) {
    redirect('/dashboard/profile')
  }

  // Get case with evidence
  const { data: caseData, error: caseError } = await supabase
    .from('cases')
    .select('*')
    .eq('id', id)
    .single()

  if (caseError || !caseData) {
    notFound()
  }

  // Check access: attorney can view pending cases or their own cases
  const canView =
    caseData.status === 'pending' ||
    caseData.attorney_id === attorney.id

  if (!canView) {
    notFound()
  }

  // Get evidence for the case
  const { data: evidence } = await supabase
    .from('evidence')
    .select('*')
    .eq('case_id', id)
    .order('created_at', { ascending: true })

  // Get AI case notes
  const { data: aiNotesRaw } = await supabase
    .from('ai_case_notes')
    .select('*')
    .eq('case_id', id)
    .single()

  // Parse the JSONB fields from the database
  const aiNotes: AICaseNotes | null = aiNotesRaw
    ? {
        ...aiNotesRaw,
        timeline: (aiNotesRaw.timeline || []) as TimelineEvent[],
        key_facts: aiNotesRaw.key_facts || [],
        recommended_actions: aiNotesRaw.recommended_actions || [],
        legal_issues: (aiNotesRaw.legal_issues || []) as LegalIssue[],
      }
    : null

  // Get client info (only if case is accepted)
  const isAccepted = ['accepted', 'live', 'resolved'].includes(caseData.status)
  let clientUser = null
  let emergencyContacts: Array<{
    id: string
    user_id: string
    name: string
    phone: string
    relationship: string | null
    priority: number
    created_at: string
  }> = []

  if (isAccepted) {
    const { data: userData } = await supabase
      .from('users')
      .select('*')
      .eq('id', caseData.user_id)
      .single()

    clientUser = userData

    if (userData) {
      const { data: contacts } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('user_id', userData.id)
        .order('priority', { ascending: true })

      emergencyContacts = contacts || []
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/cases">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Cases
          </Button>
        </Link>
      </div>

      {/* Case detail component */}
      <CaseDetail
        caseData={caseData}
        evidence={evidence || []}
        aiNotes={aiNotes}
        clientUser={clientUser}
        emergencyContacts={emergencyContacts}
        attorney={attorney}
      />
    </div>
  )
}

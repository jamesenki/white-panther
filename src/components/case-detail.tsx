'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { EvidenceViewer } from '@/components/evidence-viewer'
import { ClientInfoPanel } from '@/components/client-info-panel'
import { AICaseNotes } from '@/components/ai-case-notes'
import { LegalIssuesPanel } from '@/components/legal-issues-panel'
import type { Case, Evidence, User, EmergencyContact, Attorney, AICaseNotes as AICaseNotesType, LegalIssue } from '@/types/database'
import {
  formatIncidentType,
  formatTimeAgo,
  getStatusColor,
  getIncidentTypeColor,
  getConfidenceLevel,
  canAcceptCase,
  canRejectCase,
  formatStatus,
} from '@/lib/case-utils'
import { acceptCase, rejectCase, resolveCase } from '@/app/dashboard/cases/actions'
import { markNotesReviewed, saveAttorneyNotes } from '@/app/dashboard/cases/[id]/actions'
import { AlertTriangle } from 'lucide-react'

interface CaseDetailProps {
  caseData: Case
  evidence: Evidence[]
  aiNotes: AICaseNotesType | null
  clientUser: User | null
  emergencyContacts: EmergencyContact[]
  attorney: Attorney
}

export function CaseDetail({
  caseData,
  evidence,
  aiNotes,
  clientUser,
  emergencyContacts,
  attorney,
}: CaseDetailProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { canAccept, canGoLive } = canAcceptCase(
    { tier_commitment: attorney.tier_commitment },
    { client_tier: caseData.client_tier, status: caseData.status }
  )

  const { canReject: canRejectCase_, remaining, limit } = canRejectCase({
    tier_commitment: attorney.tier_commitment,
    current_month_rejections: attorney.current_month_rejections,
  })

  const confidence = getConfidenceLevel(caseData.ai_classification_confidence)
  const isActionable = caseData.status === 'pending' || caseData.status === 'matched'
  const isAccepted = ['accepted', 'live', 'resolved'].includes(caseData.status)

  // Get legal issues from AI notes for the alert banner
  const legalIssues: LegalIssue[] = aiNotes?.legal_issues || []
  const highSeverityCount = legalIssues.filter((i) => i.severity === 'high').length

  const handleMarkReviewed = async () => {
    const result = await markNotesReviewed(caseData.id)
    if (result.error) {
      setError(result.error)
    } else {
      router.refresh()
    }
  }

  const handleSaveNotes = async (notes: string) => {
    const result = await saveAttorneyNotes(caseData.id, notes)
    if (result.error) {
      setError(result.error)
    } else {
      router.refresh()
    }
  }

  const handleAccept = async (goLive: boolean) => {
    setLoading(true)
    setError(null)

    try {
      const result = await acceptCase(caseData.id, goLive)
      if (result.error) {
        setError(result.error)
      } else {
        router.refresh()
      }
    } catch (err) {
      setError('Failed to accept case. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {
    const confirmed = window.confirm(
      `Are you sure you want to reject this case? You have ${remaining} rejection${remaining === 1 ? '' : 's'} remaining this month.`
    )

    if (!confirmed) return

    setLoading(true)
    setError(null)

    try {
      const result = await rejectCase(caseData.id)
      if (result.error) {
        setError(result.error)
      } else {
        router.push('/dashboard/cases')
      }
    } catch (err) {
      setError('Failed to reject case. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResolve = async () => {
    const confirmed = window.confirm('Are you sure you want to mark this case as resolved?')

    if (!confirmed) return

    setLoading(true)
    setError(null)

    try {
      const result = await resolveCase(caseData.id)
      if (result.error) {
        setError(result.error)
      } else {
        router.refresh()
      }
    } catch (err) {
      setError('Failed to resolve case. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        href="/dashboard/cases"
        className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
      >
        <svg className="h-4 w-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        Back to Cases
      </Link>

      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {/* Incident type badge */}
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getIncidentTypeColor(caseData.incident_type)}`}
              >
                {formatIncidentType(caseData.incident_type)}
              </span>

              {/* Status badge */}
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(caseData.status)}`}
              >
                {formatStatus(caseData.status)}
              </span>

              {/* Confidence badge */}
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${confidence.color}`}>
                {confidence.label} AI confidence
              </span>
            </div>

            <p className="text-sm text-gray-500">
              Incident reported {formatTimeAgo(caseData.incident_timestamp || caseData.created_at)}
            </p>
          </div>

          {/* Status-specific info */}
          {caseData.accepted_at && (
            <div className="text-sm text-gray-500">
              Accepted on {new Date(caseData.accepted_at).toLocaleDateString()}
            </div>
          )}
          {caseData.resolved_at && (
            <div className="text-sm text-gray-500">
              Resolved on {new Date(caseData.resolved_at).toLocaleDateString()}
            </div>
          )}
        </div>
      </div>

      {/* High severity legal issues alert */}
      {highSeverityCount > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-red-800">
              This case has {highSeverityCount} high-priority legal issue{highSeverityCount !== 1 ? 's' : ''} flagged
            </p>
            <p className="text-sm text-red-700 mt-1">
              Please review the Legal Issues panel carefully before proceeding.
            </p>
          </div>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Main content - two column layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column - AI Summary and Evidence */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Summary */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">AI Case Summary</h2>
            <p className="text-gray-700 whitespace-pre-wrap">
              {caseData.ai_summary || 'No AI summary available for this case.'}
            </p>
          </div>

          {/* Evidence */}
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <EvidenceViewer evidence={evidence} />
          </div>

          {/* AI Case Notes */}
          <AICaseNotes
            notes={aiNotes || null}
            caseStatus={caseData.status}
            onMarkReviewed={handleMarkReviewed}
            onSaveNotes={isAccepted ? handleSaveNotes : undefined}
          />
        </div>

        {/* Right column - Legal Issues + Client Info */}
        <div className="lg:col-span-1 space-y-6">
          {/* Legal Issues Panel */}
          <LegalIssuesPanel issues={legalIssues} />

          {/* Client Info */}
          <ClientInfoPanel
            user={clientUser}
            emergencyContacts={emergencyContacts}
            caseStatus={caseData.status}
            clientTier={caseData.client_tier}
            locationAddress={caseData.incident_location_address}
          />
        </div>
      </div>

      {/* Action bar */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Rejection limit warning */}
          {isActionable && remaining <= 2 && remaining > 0 && (
            <p className="text-sm text-yellow-700">
              Warning: {remaining} rejection{remaining === 1 ? '' : 's'} remaining this month
            </p>
          )}
          {isActionable && remaining === 0 && (
            <p className="text-sm text-red-700">Monthly rejection limit reached ({limit})</p>
          )}

          {!isActionable && (
            <p className="text-sm text-gray-500">
              {caseData.status === 'resolved'
                ? 'This case has been resolved.'
                : caseData.status === 'closed'
                  ? 'This case is closed.'
                  : caseData.status === 'rejected'
                    ? 'This case was rejected.'
                    : `Status: ${formatStatus(caseData.status)}`}
            </p>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 sm:ml-auto">
            {isActionable && (
              <>
                <Button onClick={() => handleAccept(false)} disabled={!canAccept || loading}>
                  {loading ? 'Processing...' : 'Accept Case'}
                </Button>

                {canGoLive && (
                  <Button
                    variant="secondary"
                    onClick={() => handleAccept(true)}
                    disabled={loading}
                  >
                    Accept & Go Live
                  </Button>
                )}

                <Button
                  variant="outline"
                  onClick={handleReject}
                  disabled={!canRejectCase_ || loading}
                >
                  Reject
                </Button>
              </>
            )}

            {(caseData.status === 'accepted' || caseData.status === 'live') && (
              <Button onClick={handleResolve} disabled={loading}>
                {loading ? 'Processing...' : 'Mark Resolved'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

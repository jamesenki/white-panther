'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CaseCard } from '@/components/case-card'
import type { CaseWithLimitedInfo, AttorneyTier } from '@/types/database'
import { acceptCase, rejectCase } from '@/app/dashboard/cases/actions'

interface CaseListProps {
  cases: CaseWithLimitedInfo[]
  attorneyTier: AttorneyTier
  currentMonthRejections: number
  maxRejections: number
}

export function CaseList({
  cases,
  attorneyTier,
  currentMonthRejections,
  maxRejections,
}: CaseListProps) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const remainingRejections = maxRejections - currentMonthRejections
  const canReject = remainingRejections > 0

  const handleAccept = async (caseId: string, goLive: boolean) => {
    setLoading(caseId)
    setError(null)

    try {
      const result = await acceptCase(caseId, goLive)
      if (result.error) {
        setError(result.error)
      } else {
        router.refresh()
      }
    } catch (err) {
      setError('Failed to accept case. Please try again.')
    } finally {
      setLoading(null)
    }
  }

  const handleReject = async (caseId: string) => {
    if (!canReject) {
      setError('You have reached your monthly rejection limit.')
      return
    }

    const confirmed = window.confirm(
      `Are you sure you want to reject this case? You have ${remainingRejections} rejection${remainingRejections === 1 ? '' : 's'} remaining this month.`
    )

    if (!confirmed) return

    setLoading(caseId)
    setError(null)

    try {
      const result = await rejectCase(caseId)
      if (result.error) {
        setError(result.error)
      } else {
        router.refresh()
      }
    } catch (err) {
      setError('Failed to reject case. Please try again.')
    } finally {
      setLoading(null)
    }
  }

  if (cases.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
        <svg
          className="mx-auto h-12 w-12 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
        <h3 className="mt-2 text-sm font-medium text-gray-900">No cases found</h3>
        <p className="mt-1 text-sm text-gray-500">
          No cases match your current filters.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Rejection limit warning */}
      {remainingRejections <= 2 && remainingRejections > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
          <strong>Warning:</strong> You have {remainingRejections} rejection
          {remainingRejections === 1 ? '' : 's'} remaining this month.
        </div>
      )}

      {remainingRejections === 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
          <strong>Limit reached:</strong> You have used all {maxRejections} rejections
          this month. You cannot reject additional cases until next month.
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Case cards */}
      <div className="space-y-4">
        {cases.map((caseData) => (
          <div key={caseData.id} className={loading === caseData.id ? 'opacity-50' : ''}>
            <CaseCard
              caseData={caseData}
              attorneyTier={attorneyTier}
              onAccept={handleAccept}
              onReject={handleReject}
              canReject={canReject}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

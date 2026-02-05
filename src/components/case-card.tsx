'use client'

import Link from 'next/link'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { CaseWithLimitedInfo, AttorneyTier } from '@/types/database'
import {
  formatIncidentType,
  formatTimeAgo,
  getStatusColor,
  getIncidentTypeColor,
  getConfidenceLevel,
  getTierColor,
  truncateText,
  getCityStateFromAddress,
  canAcceptCase,
} from '@/lib/case-utils'

interface CaseCardProps {
  caseData: CaseWithLimitedInfo
  attorneyTier: AttorneyTier
  onAccept: (caseId: string, goLive: boolean) => void
  onReject: (caseId: string) => void
  canReject: boolean
}

export function CaseCard({
  caseData,
  attorneyTier,
  onAccept,
  onReject,
  canReject,
}: CaseCardProps) {
  const { canAccept, canGoLive } = canAcceptCase(
    { tier_commitment: attorneyTier },
    { client_tier: caseData.client_tier, status: caseData.status }
  )

  const confidence = getConfidenceLevel(caseData.ai_classification_confidence)
  const isActionable = caseData.status === 'pending' || caseData.status === 'matched'

  return (
    <Card className="hover:shadow-md transition-shadow">
      <Link href={`/dashboard/cases/${caseData.id}`} className="block">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {/* Incident type badge */}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getIncidentTypeColor(caseData.incident_type)}`}
              >
                {formatIncidentType(caseData.incident_type)}
              </span>

              {/* Client tier badge - highlight premium */}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTierColor(caseData.client_tier)}`}
              >
                {caseData.client_tier === 'premium' ? 'Premium' : 'Standard'}
              </span>

              {/* Status badge */}
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(caseData.status)}`}
              >
                {caseData.status.charAt(0).toUpperCase() + caseData.status.slice(1)}
              </span>
            </div>

            {/* Time ago */}
            <span className="text-sm text-gray-500 whitespace-nowrap">
              {formatTimeAgo(caseData.incident_timestamp || caseData.created_at)}
            </span>
          </div>
        </CardHeader>

        <CardContent className="py-3">
          {/* AI Summary - truncated */}
          <p className="text-sm text-gray-700 mb-3">
            {truncateText(caseData.ai_summary, 150) || 'No summary available'}
          </p>

          <div className="flex items-center gap-4 text-sm text-gray-500">
            {/* Location - city/state only, no exact address */}
            <span className="flex items-center gap-1">
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              {getCityStateFromAddress(caseData.incident_location_address)}
            </span>

            {/* Evidence count */}
            <span className="flex items-center gap-1">
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              {caseData.evidence_count} file{caseData.evidence_count !== 1 ? 's' : ''}
            </span>

            {/* AI Confidence */}
            <span className="flex items-center gap-1">
              <span className={`px-1.5 py-0.5 rounded text-xs ${confidence.color}`}>
                {confidence.label} confidence
              </span>
            </span>
          </div>
        </CardContent>
      </Link>

      {/* Action buttons - only for actionable cases */}
      {isActionable && (
        <CardFooter className="pt-3 border-t flex gap-2">
          <Button
            size="sm"
            onClick={(e) => {
              e.preventDefault()
              onAccept(caseData.id, false)
            }}
            disabled={!canAccept}
          >
            Accept Case
          </Button>

          {canGoLive && (
            <Button
              size="sm"
              variant="secondary"
              onClick={(e) => {
                e.preventDefault()
                onAccept(caseData.id, true)
              }}
            >
              Accept & Go Live
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.preventDefault()
              onReject(caseData.id)
            }}
            disabled={!canReject}
            className={!canReject ? 'opacity-50' : ''}
          >
            Reject
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}

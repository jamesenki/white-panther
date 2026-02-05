'use client'

import { LegalIssue } from '@/types/database'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AlertTriangle, AlertCircle, Info, Scale } from 'lucide-react'

interface LegalIssuesPanelProps {
  issues: LegalIssue[]
}

const severityConfig = {
  high: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    badge: 'bg-red-100 text-red-700',
    icon: AlertTriangle,
  },
  medium: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-800',
    badge: 'bg-yellow-100 text-yellow-700',
    icon: AlertCircle,
  },
  low: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    badge: 'bg-blue-100 text-blue-700',
    icon: Info,
  },
}

const severityOrder = { high: 0, medium: 1, low: 2 }

export function LegalIssuesPanel({ issues }: LegalIssuesPanelProps) {
  // Sort issues by severity (high first)
  const sortedIssues = [...issues].sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  )

  const highSeverityCount = issues.filter((i) => i.severity === 'high').length

  if (issues.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Scale className="h-5 w-5 text-gray-600" />
            Legal Issues
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-gray-500">
            <Scale className="h-10 w-10 mx-auto mb-2 text-gray-300" />
            <p>No legal issues flagged</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Scale className="h-5 w-5 text-gray-600" />
            Legal Issues
          </CardTitle>
          <span className="text-sm text-gray-500">
            {issues.length} issue{issues.length !== 1 ? 's' : ''} flagged
          </span>
        </div>
        {highSeverityCount > 0 && (
          <div className="mt-2 flex items-center gap-2 text-sm text-red-700 bg-red-50 px-3 py-2 rounded-md">
            <AlertTriangle className="h-4 w-4" />
            {highSeverityCount} high-priority issue{highSeverityCount !== 1 ? 's' : ''} require attention
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {sortedIssues.map((issue, index) => {
          const config = severityConfig[issue.severity]
          const Icon = config.icon

          return (
            <div
              key={index}
              className={`p-4 rounded-lg border ${config.bg} ${config.border}`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`h-5 w-5 ${config.text} mt-0.5 flex-shrink-0`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className={`font-medium ${config.text}`}>
                      {issue.issue}
                    </h4>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${config.badge}`}
                    >
                      {issue.severity.toUpperCase()}
                    </span>
                  </div>
                  <p className={`mt-1 text-sm ${config.text} opacity-90`}>
                    {issue.explanation}
                  </p>
                </div>
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

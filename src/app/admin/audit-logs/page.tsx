'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface AuditLogEntry {
  id: string
  admin_user_id: string
  admin_email: string
  action: string
  entity_type: string
  entity_id: string | null
  previous_value: Record<string, unknown> | null
  new_value: Record<string, unknown> | null
  metadata: Record<string, unknown>
  created_at: string
}

interface Pagination {
  total: number
  limit: number
  offset: number
  hasMore: boolean
}

const ACTION_TYPES = [
  { value: '', label: 'All Actions' },
  { value: 'user_suspended', label: 'User Suspended' },
  { value: 'user_reinstated', label: 'User Reinstated' },
  { value: 'attorney_verified', label: 'Attorney Verified' },
  { value: 'attorney_suspended', label: 'Attorney Suspended' },
  { value: 'config_updated', label: 'Config Updated' },
  { value: 'case_accessed', label: 'Case Accessed' },
  { value: 'admin_login', label: 'Admin Login' },
]

const ENTITY_TYPES = [
  { value: '', label: 'All Entities' },
  { value: 'user', label: 'User' },
  { value: 'attorney', label: 'Attorney' },
  { value: 'case', label: 'Case' },
  { value: 'system_config', label: 'System Config' },
  { value: 'session', label: 'Session' },
]

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filter state
  const [actionFilter, setActionFilter] = useState('')
  const [entityTypeFilter, setEntityTypeFilter] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  // Pagination state
  const [currentOffset, setCurrentOffset] = useState(0)
  const PAGE_SIZE = 20

  // Expanded row state
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = new URLSearchParams({
        limit: PAGE_SIZE.toString(),
        offset: currentOffset.toString(),
      })

      if (actionFilter) params.set('action', actionFilter)
      if (entityTypeFilter) params.set('entity_type', entityTypeFilter)
      if (fromDate) params.set('from', new Date(fromDate).toISOString())
      if (toDate) params.set('to', new Date(toDate + 'T23:59:59').toISOString())

      const response = await fetch(`/api/admin/audit-logs?${params}`)
      if (!response.ok) {
        throw new Error('Failed to fetch audit logs')
      }

      const result = await response.json()
      setLogs(result.data || [])
      setPagination(result.pagination)
    } catch (err) {
      console.error('Error fetching audit logs:', err)
      setError(err instanceof Error ? err.message : 'Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }, [currentOffset, actionFilter, entityTypeFilter, fromDate, toDate])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault()
    setCurrentOffset(0)
    fetchLogs()
  }

  function handleClearFilters() {
    setActionFilter('')
    setEntityTypeFilter('')
    setFromDate('')
    setToDate('')
    setCurrentOffset(0)
  }

  function toggleRowExpanded(id: string) {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  function formatDate(dateString: string) {
    return new Date(dateString).toLocaleString()
  }

  function renderJsonDiff(previous: unknown, current: unknown) {
    return (
      <div className="grid grid-cols-2 gap-4 text-xs font-mono bg-gray-50 p-3 rounded">
        <div>
          <div className="text-red-600 font-semibold mb-1">Previous:</div>
          <pre className="whitespace-pre-wrap text-red-700">
            {previous ? JSON.stringify(previous, null, 2) : '(none)'}
          </pre>
        </div>
        <div>
          <div className="text-green-600 font-semibold mb-1">New:</div>
          <pre className="whitespace-pre-wrap text-green-700">
            {current ? JSON.stringify(current, null, 2) : '(none)'}
          </pre>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Audit Logs</h1>
        <p className="text-gray-600 mt-1">
          View administrative action history. All admin actions are tamper-evident.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Filters</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleFilterSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label>Action Type</Label>
                <Select value={actionFilter} onValueChange={setActionFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Actions" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTION_TYPES.map((type) => (
                      <SelectItem key={type.value || 'all'} value={type.value || 'all'}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Entity Type</Label>
                <Select value={entityTypeFilter} onValueChange={setEntityTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Entities" />
                  </SelectTrigger>
                  <SelectContent>
                    {ENTITY_TYPES.map((type) => (
                      <SelectItem key={type.value || 'all'} value={type.value || 'all'}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="from_date">From Date</Label>
                <Input
                  id="from_date"
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="to_date">To Date</Label>
                <Input
                  id="to_date"
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={loading}>
                Apply Filters
              </Button>
              <Button type="button" variant="outline" onClick={handleClearFilters}>
                Clear
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 text-red-800 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center h-32">
          <p className="text-gray-500">Loading audit logs...</p>
        </div>
      )}

      {/* Log Table */}
      {!loading && logs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Audit Trail
              {pagination && (
                <span className="text-sm font-normal text-gray-500 ml-2">
                  ({pagination.total} total records)
                </span>
              )}
            </CardTitle>
            <CardDescription>
              Note: Case evidence content is not visible - only metadata is displayed.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 font-medium text-gray-700">Timestamp</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700">Admin</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700">Action</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700">Entity Type</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700">Entity ID</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-700">Changes</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <>
                      <tr key={log.id} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-3 text-gray-600 whitespace-nowrap">
                          {formatDate(log.created_at)}
                        </td>
                        <td className="py-2 px-3 text-gray-900">{log.admin_email}</td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            {log.action}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-gray-600">{log.entity_type}</td>
                        <td className="py-2 px-3 text-gray-500 font-mono text-xs">
                          {log.entity_id || '-'}
                        </td>
                        <td className="py-2 px-3">
                          {(log.previous_value || log.new_value) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleRowExpanded(log.id)}
                            >
                              {expandedRows.has(log.id) ? 'Hide' : 'View'}
                            </Button>
                          )}
                        </td>
                      </tr>
                      {expandedRows.has(log.id) && (
                        <tr key={`${log.id}-expanded`} className="bg-gray-50">
                          <td colSpan={6} className="py-3 px-3">
                            {renderJsonDiff(log.previous_value, log.new_value)}
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination && (
              <div className="flex justify-between items-center mt-4 pt-4 border-t">
                <div className="text-sm text-gray-500">
                  Showing {currentOffset + 1} - {Math.min(currentOffset + PAGE_SIZE, pagination.total)} of{' '}
                  {pagination.total}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentOffset === 0}
                    onClick={() => setCurrentOffset(Math.max(0, currentOffset - PAGE_SIZE))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!pagination.hasMore}
                    onClick={() => setCurrentOffset(currentOffset + PAGE_SIZE)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Empty State */}
      {!loading && logs.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500">No audit log entries found</p>
            <p className="text-sm text-gray-400 mt-1">
              Try adjusting your filters or check back later
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

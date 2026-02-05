'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Button } from '@/components/ui/button'

const INCIDENT_TYPES = [
  { value: 'traffic_stop', label: 'Traffic Stop' },
  { value: 'arrest', label: 'Arrest' },
  { value: 'protest', label: 'Protest' },
  { value: 'ice_encounter', label: 'ICE Encounter' },
  { value: 'workplace_raid', label: 'Workplace Raid' },
  { value: 'other', label: 'Other' },
]

const STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'matched', label: 'Matched' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'live', label: 'Live' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

const TIERS = [
  { value: 'standard', label: 'Standard' },
  { value: 'premium', label: 'Premium' },
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'priority', label: 'Priority' },
]

export function CaseFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      if (value) {
        params.set(name, value)
      } else {
        params.delete(name)
      }
      return params.toString()
    },
    [searchParams]
  )

  const toggleArrayParam = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString())
      const current = params.get(name)?.split(',').filter(Boolean) || []

      if (current.includes(value)) {
        const updated = current.filter((v) => v !== value)
        if (updated.length > 0) {
          params.set(name, updated.join(','))
        } else {
          params.delete(name)
        }
      } else {
        params.set(name, [...current, value].join(','))
      }

      return params.toString()
    },
    [searchParams]
  )

  const isSelected = (name: string, value: string) => {
    const current = searchParams.get(name)?.split(',') || []
    return current.includes(value)
  }

  const clearFilters = () => {
    router.push('/dashboard/cases')
  }

  const hasFilters =
    searchParams.get('type') ||
    searchParams.get('status') ||
    searchParams.get('tier') ||
    searchParams.get('sort')

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-900">Filters</h3>
        {hasFilters && (
          <Button
            variant="ghost"
            size="xs"
            onClick={clearFilters}
            className="text-gray-500"
          >
            Clear all
          </Button>
        )}
      </div>

      {/* Incident Type Filter */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-2">
          Incident Type
        </label>
        <div className="flex flex-wrap gap-1.5">
          {INCIDENT_TYPES.map((type) => (
            <button
              key={type.value}
              onClick={() =>
                router.push(
                  `/dashboard/cases?${toggleArrayParam('type', type.value)}`
                )
              }
              className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                isSelected('type', type.value)
                  ? 'bg-blue-100 text-blue-800 border-blue-200'
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>

      {/* Status Filter */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-2">
          Status
        </label>
        <div className="flex flex-wrap gap-1.5">
          {STATUSES.map((status) => (
            <button
              key={status.value}
              onClick={() =>
                router.push(
                  `/dashboard/cases?${toggleArrayParam('status', status.value)}`
                )
              }
              className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                isSelected('status', status.value)
                  ? 'bg-blue-100 text-blue-800 border-blue-200'
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      {/* Client Tier Filter */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-2">
          Client Tier
        </label>
        <div className="flex flex-wrap gap-1.5">
          {TIERS.map((tier) => (
            <button
              key={tier.value}
              onClick={() =>
                router.push(
                  `/dashboard/cases?${toggleArrayParam('tier', tier.value)}`
                )
              }
              className={`px-2.5 py-1 text-xs rounded-full border transition-colors ${
                isSelected('tier', tier.value)
                  ? 'bg-blue-100 text-blue-800 border-blue-200'
                  : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {tier.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sort */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-2">
          Sort By
        </label>
        <select
          value={searchParams.get('sort') || 'newest'}
          onChange={(e) =>
            router.push(`/dashboard/cases?${createQueryString('sort', e.target.value)}`)
          }
          className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-md bg-white"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}

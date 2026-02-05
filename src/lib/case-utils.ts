import type { Attorney, Case, CaseStatus, IncidentType, AttorneyTier } from '@/types/database'

/**
 * Convert incident type from snake_case to readable format
 * e.g., "traffic_stop" -> "Traffic Stop"
 */
export function formatIncidentType(type: string | null): string {
  if (!type) return 'Unknown'

  const typeMap: Record<string, string> = {
    traffic_stop: 'Traffic Stop',
    arrest: 'Arrest',
    protest: 'Protest',
    ice_encounter: 'ICE Encounter',
    workplace_raid: 'Workplace Raid',
    other: 'Other',
  }

  return typeMap[type] || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
}

/**
 * Format a date to relative time string
 * e.g., "2 hours ago", "30 minutes ago", "just now"
 */
export function formatTimeAgo(date: Date | string | null): string {
  if (!date) return 'Unknown'

  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSeconds < 60) {
    return 'just now'
  } else if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
  } else {
    return past.toLocaleDateString()
  }
}

/**
 * Get Tailwind color class for status badges
 */
export function getStatusColor(status: CaseStatus): string {
  const colorMap: Record<CaseStatus, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    matched: 'bg-blue-100 text-blue-800',
    accepted: 'bg-green-100 text-green-800',
    live: 'bg-red-100 text-red-800',
    resolved: 'bg-gray-100 text-gray-800',
    closed: 'bg-gray-100 text-gray-600',
    rejected: 'bg-red-100 text-red-700',
  }

  return colorMap[status] || 'bg-gray-100 text-gray-800'
}

/**
 * Get icon name for incident type
 * Returns a descriptive icon string for use with an icon library
 */
export function getIncidentTypeIcon(type: string | null): string {
  const iconMap: Record<string, string> = {
    traffic_stop: 'car',
    arrest: 'handcuffs',
    protest: 'megaphone',
    ice_encounter: 'shield',
    workplace_raid: 'building',
    other: 'circle',
  }

  return iconMap[type || 'other'] || 'circle'
}

/**
 * Get background color for incident type badges
 */
export function getIncidentTypeColor(type: string | null): string {
  const colorMap: Record<string, string> = {
    traffic_stop: 'bg-blue-100 text-blue-800',
    arrest: 'bg-red-100 text-red-800',
    protest: 'bg-purple-100 text-purple-800',
    ice_encounter: 'bg-orange-100 text-orange-800',
    workplace_raid: 'bg-amber-100 text-amber-800',
    other: 'bg-gray-100 text-gray-800',
  }

  return colorMap[type || 'other'] || 'bg-gray-100 text-gray-800'
}

/**
 * Get confidence level label based on AI classification confidence
 */
export function getConfidenceLevel(confidence: number | null): {
  label: string
  color: string
} {
  if (confidence === null || confidence === undefined) {
    return { label: 'Unknown', color: 'bg-gray-100 text-gray-600' }
  }

  if (confidence >= 0.85) {
    return { label: 'High', color: 'bg-green-100 text-green-800' }
  } else if (confidence >= 0.65) {
    return { label: 'Medium', color: 'bg-yellow-100 text-yellow-800' }
  } else {
    return { label: 'Low', color: 'bg-red-100 text-red-800' }
  }
}

/**
 * Check if attorney can accept a case based on tier compatibility
 * Live tier: Both attorney AND client must be live tier
 * Standard/Priority: Can accept standard/premium clients
 */
export function canAcceptCase(
  attorney: Pick<Attorney, 'tier_commitment'>,
  caseData: Pick<Case, 'client_tier' | 'status'>
): { canAccept: boolean; canGoLive: boolean; reason?: string } {
  // Can only accept pending or matched cases
  if (caseData.status !== 'pending' && caseData.status !== 'matched') {
    return { canAccept: false, canGoLive: false, reason: 'Case is not available for acceptance' }
  }

  // Any tier can accept any case
  const canAccept = true

  // Live requires both parties to be live tier
  // Attorney live tier = 'live', client premium tier is closest equivalent
  const canGoLive = attorney.tier_commitment === 'live' && caseData.client_tier === 'premium'

  return { canAccept, canGoLive }
}

/**
 * Check if attorney can reject a case based on monthly limits
 */
export function canRejectCase(
  attorney: Pick<Attorney, 'tier_commitment' | 'current_month_rejections'>
): { canReject: boolean; remaining: number; limit: number } {
  const limit = getRejectionLimit(attorney.tier_commitment)
  const remaining = limit - attorney.current_month_rejections

  return {
    canReject: remaining > 0,
    remaining: Math.max(0, remaining),
    limit,
  }
}

/**
 * Get maximum rejections per month for a tier
 * Standard: 5 rejections/month
 * Priority: 10 rejections/month
 * Live: 3 rejections/month (expected to take most cases)
 */
export function getRejectionLimit(tier: AttorneyTier): number {
  const limits: Record<AttorneyTier, number> = {
    standard: 5,
    priority: 10,
    live: 3,
  }

  return limits[tier] || 5
}

/**
 * Format status for display
 */
export function formatStatus(status: CaseStatus): string {
  const statusMap: Record<CaseStatus, string> = {
    pending: 'Pending Review',
    matched: 'Matched',
    accepted: 'Accepted',
    live: 'Live Session',
    resolved: 'Resolved',
    closed: 'Closed',
    rejected: 'Rejected',
  }

  return statusMap[status] || status
}

/**
 * Extract city/state from full address for limited info display
 * Falls back to full address if parsing fails
 */
export function getCityStateFromAddress(address: string | null): string {
  if (!address) return 'Location unavailable'

  // Simple parsing - assumes format like "123 Main St, City, ST" or "City, ST"
  const parts = address.split(',').map(p => p.trim())

  if (parts.length >= 2) {
    // Return last two parts (city, state)
    return parts.slice(-2).join(', ')
  }

  return address
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string | null, maxLength: number = 150): string {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

/**
 * Format duration from seconds to readable string
 * e.g., 180 -> "3:00", 90 -> "1:30"
 */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return '--:--'

  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

/**
 * Format file size to readable string
 * e.g., 1024 -> "1 KB", 1048576 -> "1 MB"
 */
export function formatFileSize(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return 'Unknown size'

  const units = ['B', 'KB', 'MB', 'GB']
  let size = bytes
  let unitIndex = 0

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024
    unitIndex++
  }

  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`
}

/**
 * Get tier badge color
 */
export function getTierColor(tier: 'standard' | 'premium' | 'priority' | 'live'): string {
  const colorMap: Record<string, string> = {
    standard: 'bg-gray-100 text-gray-800',
    premium: 'bg-amber-100 text-amber-800',
    priority: 'bg-blue-100 text-blue-800',
    live: 'bg-red-100 text-red-800',
  }

  return colorMap[tier] || 'bg-gray-100 text-gray-800'
}

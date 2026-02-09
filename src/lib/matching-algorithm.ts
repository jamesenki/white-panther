import { createClient } from '@/lib/supabase/server'
import type { Attorney, Case, IncidentType } from '@/types/database'

/**
 * Score breakdown for attorney-case matching
 */
export type ScoreBreakdown = {
  proximity: number      // 0-30 points (closer = higher)
  jurisdiction: number   // 0-25 points (matching jurisdiction)
  specialization: number // 0-25 points (matching incident type specialty)
  availability: number   // 0-10 points (within availability hours)
  caseload: number       // 0-10 points (lower current cases = higher)
}

/**
 * Result of scoring an attorney for a case
 */
export type MatchScore = {
  attorney_id: string
  total_score: number
  breakdown: ScoreBreakdown
}

/**
 * Input data for matching a case
 */
export type CaseMatchInput = {
  id: string
  incident_type: string | null
  incident_location_lat: number | null
  incident_location_lng: number | null
  client_tier: 'standard' | 'premium'
}

// Maximum score for each component
const WEIGHTS = {
  PROXIMITY: 30,
  JURISDICTION: 25,
  SPECIALIZATION: 25,
  AVAILABILITY: 10,
  CASELOAD: 10,
} as const

// Total possible score
export const MAX_SCORE = Object.values(WEIGHTS).reduce((a, b) => a + b, 0)

/**
 * Maps incident types to related attorney specializations
 * Exact match = full points, related = partial points
 */
const INCIDENT_TO_SPECIALIZATION: Record<string, { exact: string[]; related: string[] }> = {
  traffic_stop: {
    exact: ['traffic_law', 'criminal_defense'],
    related: ['civil_rights', 'dui_defense'],
  },
  arrest: {
    exact: ['criminal_defense'],
    related: ['civil_rights', 'public_defender'],
  },
  protest: {
    exact: ['civil_rights', 'first_amendment'],
    related: ['criminal_defense'],
  },
  ice_encounter: {
    exact: ['immigration', 'immigration_defense'],
    related: ['civil_rights'],
  },
  workplace_raid: {
    exact: ['immigration', 'employment_law'],
    related: ['civil_rights', 'labor_law'],
  },
  other: {
    exact: ['general_practice'],
    related: ['criminal_defense', 'civil_rights'],
  },
}

/**
 * Extracts state from incident location using reverse geocoding
 * For now, we use a simple approach - incident_location_address parsing
 * In production, this would use a geocoding API
 */
async function getStateFromCoordinates(
  lat: number | null,
  lng: number | null
): Promise<string | null> {
  // TODO: Integrate with geocoding service (Google Maps, Mapbox, etc.)
  // For now, return null and let jurisdiction matching be lenient
  return null
}

/**
 * Calculate proximity score based on distance between case and attorney
 * Uses the Haversine formula for great-circle distance
 *
 * @param caseLat - Case incident latitude
 * @param caseLng - Case incident longitude
 * @param attorneyLat - Attorney practice location latitude
 * @param attorneyLng - Attorney practice location longitude
 * @param maxDistance - Attorney's max distance in miles (default 50)
 * @returns Score from 0-30 (closer = higher)
 */
function calculateProximityScore(
  caseLat: number | null,
  caseLng: number | null,
  attorneyLat: number | null,
  attorneyLng: number | null,
  maxDistance: number = 50
): number {
  // If either location is missing, give partial score (benefit of doubt)
  if (caseLat === null || caseLng === null || attorneyLat === null || attorneyLng === null) {
    return WEIGHTS.PROXIMITY * 0.5 // 15 points
  }

  // Haversine formula for distance calculation
  const R = 3959 // Earth's radius in miles
  const dLat = ((attorneyLat - caseLat) * Math.PI) / 180
  const dLng = ((attorneyLng - caseLng) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((caseLat * Math.PI) / 180) *
      Math.cos((attorneyLat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c

  // If beyond max distance, zero score
  if (distance > maxDistance) {
    return 0
  }

  // Linear decay: full points at 0 miles, 0 points at max_distance
  const score = WEIGHTS.PROXIMITY * (1 - distance / maxDistance)
  return Math.round(score * 100) / 100 // Round to 2 decimal places
}

/**
 * Calculate jurisdiction score based on matching state
 *
 * @param incidentState - State where incident occurred
 * @param attorneyJurisdictions - Array of states attorney is licensed in
 * @returns Score from 0-25
 */
function calculateJurisdictionScore(
  incidentState: string | null,
  attorneyJurisdictions: string[]
): number {
  // If we don't know the incident state, give partial credit
  if (!incidentState) {
    return WEIGHTS.JURISDICTION * 0.5 // 12.5 points
  }

  // Check if attorney is licensed in the incident state
  const normalizedState = incidentState.toUpperCase().trim()
  const isLicensed = attorneyJurisdictions.some(
    (j) => j.toUpperCase().trim() === normalizedState
  )

  return isLicensed ? WEIGHTS.JURISDICTION : 0
}

/**
 * Calculate specialization score based on incident type match
 *
 * @param incidentType - Type of incident
 * @param attorneySpecializations - Array of attorney's specializations
 * @returns Score from 0-25
 */
function calculateSpecializationScore(
  incidentType: string | null,
  attorneySpecializations: string[]
): number {
  // If no incident type, give partial credit
  if (!incidentType) {
    return WEIGHTS.SPECIALIZATION * 0.3 // 7.5 points
  }

  const mapping = INCIDENT_TO_SPECIALIZATION[incidentType] || INCIDENT_TO_SPECIALIZATION.other
  const normalizedSpecs = attorneySpecializations.map((s) => s.toLowerCase().trim())

  // Check for exact match first
  const hasExactMatch = mapping.exact.some((spec) =>
    normalizedSpecs.includes(spec.toLowerCase())
  )
  if (hasExactMatch) {
    return WEIGHTS.SPECIALIZATION // Full 25 points
  }

  // Check for related match
  const hasRelatedMatch = mapping.related.some((spec) =>
    normalizedSpecs.includes(spec.toLowerCase())
  )
  if (hasRelatedMatch) {
    return WEIGHTS.SPECIALIZATION * 0.6 // 15 points
  }

  // No match - general practice attorneys get some credit
  if (normalizedSpecs.includes('general_practice') || normalizedSpecs.length === 0) {
    return WEIGHTS.SPECIALIZATION * 0.2 // 5 points
  }

  return 0
}

/**
 * Calculate availability score based on current time and attorney's hours
 *
 * @param availabilityStart - Start time (HH:MM format)
 * @param availabilityEnd - End time (HH:MM format)
 * @param availabilityDays - Array of day names (e.g., ['monday', 'tuesday'])
 * @returns Score from 0-10
 */
function calculateAvailabilityScore(
  availabilityStart: string | null,
  availabilityEnd: string | null,
  availabilityDays: string[]
): number {
  // If no availability set, assume always available
  if (!availabilityStart || !availabilityEnd || availabilityDays.length === 0) {
    return WEIGHTS.AVAILABILITY // Full 10 points
  }

  const now = new Date()
  const currentTime = now.toTimeString().slice(0, 5) // HH:MM format
  const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase()

  // Check if today is an availability day
  const isAvailableDay = availabilityDays.some(
    (day) => day.toLowerCase() === currentDay
  )

  if (!isAvailableDay) {
    return WEIGHTS.AVAILABILITY * 0.3 // 3 points (might respond outside hours)
  }

  // Check if current time is within availability window
  const start = availabilityStart.slice(0, 5)
  const end = availabilityEnd.slice(0, 5)

  let isWithinHours: boolean
  if (start <= end) {
    // Normal hours (e.g., 09:00 - 17:00)
    isWithinHours = currentTime >= start && currentTime <= end
  } else {
    // Overnight hours (e.g., 22:00 - 06:00)
    isWithinHours = currentTime >= start || currentTime <= end
  }

  return isWithinHours ? WEIGHTS.AVAILABILITY : WEIGHTS.AVAILABILITY * 0.5
}

/**
 * Calculate caseload score based on current active cases
 * Lower caseload = higher score
 *
 * @param activeCaseCount - Number of active cases for attorney
 * @param maxCasesPerMonth - Attorney's max cases per month
 * @returns Score from 0-10
 */
function calculateCaseloadScore(activeCaseCount: number, maxCasesPerMonth: number): number {
  // If no limit set, assume default of 10
  const limit = maxCasesPerMonth || 10

  // Calculate utilization
  const utilization = activeCaseCount / limit

  // Full score if under 50% utilization, linear decay above that
  if (utilization <= 0.5) {
    return WEIGHTS.CASELOAD // Full 10 points
  }

  if (utilization >= 1) {
    return 0 // At capacity
  }

  // Linear decay from 50% to 100% utilization
  const score = WEIGHTS.CASELOAD * (2 - 2 * utilization)
  return Math.round(score * 100) / 100
}

/**
 * Score a single attorney for a case
 */
export async function scoreAttorney(
  attorney: Attorney & { active_case_count: number },
  caseData: CaseMatchInput,
  incidentState: string | null
): Promise<MatchScore> {
  const breakdown: ScoreBreakdown = {
    proximity: calculateProximityScore(
      caseData.incident_location_lat,
      caseData.incident_location_lng,
      attorney.practice_location_lat,
      attorney.practice_location_lng,
      attorney.max_distance_miles
    ),
    jurisdiction: calculateJurisdictionScore(incidentState, attorney.jurisdictions),
    specialization: calculateSpecializationScore(caseData.incident_type, attorney.specializations),
    availability: calculateAvailabilityScore(
      attorney.availability_start,
      attorney.availability_end,
      attorney.availability_days
    ),
    caseload: calculateCaseloadScore(attorney.active_case_count, attorney.max_cases_per_month),
  }

  const total_score = Object.values(breakdown).reduce((a, b) => a + b, 0)

  return {
    attorney_id: attorney.id,
    total_score: Math.round(total_score * 100) / 100,
    breakdown,
  }
}

/**
 * Find the best attorney match for a case
 *
 * @param caseData - Case to match
 * @param excludeAttorneyIds - Array of attorney IDs to exclude (e.g., already rejected)
 * @returns Best matching attorney score, or null if none found
 */
export async function findBestAttorney(
  caseData: CaseMatchInput,
  excludeAttorneyIds: string[] = []
): Promise<MatchScore | null> {
  const supabase = await createClient()

  // Get incident state from coordinates (for jurisdiction matching)
  const incidentState = await getStateFromCoordinates(
    caseData.incident_location_lat,
    caseData.incident_location_lng
  )

  // Build query for eligible attorneys
  let query = supabase
    .from('attorneys')
    .select('*')
    .eq('bar_verified', true)

  // Exclude specified attorneys
  if (excludeAttorneyIds.length > 0) {
    query = query.not('id', 'in', `(${excludeAttorneyIds.join(',')})`)
  }

  const { data: attorneys, error: attorneysError } = await query

  if (attorneysError || !attorneys || attorneys.length === 0) {
    console.log('No eligible attorneys found:', attorneysError)
    return null
  }

  // Get active case counts for each attorney
  const attorneyIds = attorneys.map((a) => a.id)
  const { data: caseCounts } = await supabase
    .from('cases')
    .select('attorney_id')
    .in('attorney_id', attorneyIds)
    .in('status', ['matched', 'accepted', 'live'])

  // Build case count map
  const caseCountMap: Record<string, number> = {}
  caseCounts?.forEach((c) => {
    if (c.attorney_id) {
      caseCountMap[c.attorney_id] = (caseCountMap[c.attorney_id] || 0) + 1
    }
  })

  // Score all attorneys
  const scores: MatchScore[] = []
  for (const attorney of attorneys) {
    const attorneyWithCount = {
      ...attorney,
      active_case_count: caseCountMap[attorney.id] || 0,
    }

    // Filter out attorneys at max capacity
    if (attorneyWithCount.active_case_count >= attorney.max_cases_per_month) {
      continue
    }

    const score = await scoreAttorney(attorneyWithCount, caseData, incidentState)

    // Only include attorneys with minimum viable score (at least 20%)
    if (score.total_score >= MAX_SCORE * 0.2) {
      scores.push(score)
    }
  }

  if (scores.length === 0) {
    return null
  }

  // Sort by total score descending and return the best
  scores.sort((a, b) => b.total_score - a.total_score)
  return scores[0]
}

/**
 * Calculate SLA deadline based on client tier
 * Premium: 15 minutes
 * Standard: 2 hours
 *
 * @param matchedAt - When the match was made
 * @param clientTier - Client's subscription tier
 * @returns ISO timestamp of SLA deadline
 */
export function calculateSlaDeadline(
  matchedAt: Date,
  clientTier: 'standard' | 'premium'
): string {
  const deadline = new Date(matchedAt)

  if (clientTier === 'premium') {
    deadline.setMinutes(deadline.getMinutes() + 15) // 15 minutes
  } else {
    deadline.setHours(deadline.getHours() + 2) // 2 hours
  }

  return deadline.toISOString()
}

/**
 * Log a match attempt to the matching_log table
 */
export async function logMatchAttempt(
  caseId: string,
  score: MatchScore,
  selected: boolean
): Promise<void> {
  const supabase = await createClient()

  const { error } = await supabase.from('matching_log').insert({
    case_id: caseId,
    attorney_id: score.attorney_id,
    score: score.total_score,
    score_breakdown: score.breakdown as unknown as import('@/types/database').Json,
    selected,
    rejected: false,
  })

  if (error) {
    console.error('Failed to log match attempt:', error)
  }
}

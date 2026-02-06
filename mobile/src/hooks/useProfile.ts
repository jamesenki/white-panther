import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { getProfile } from '@/api/profile'
import type { User } from '@/types/database'

interface UseProfileResult {
  profile: User | null
  loading: boolean
  error: Error | null
  refetch: () => Promise<void>
  isComplete: boolean
}

/**
 * Custom hook for fetching and caching user profile
 *
 * Profile is considered complete when:
 * - full_name is set and at least 2 characters
 * - phone is set (should be from auth)
 * - language_preference is set (has default)
 */
export function useProfile(): UseProfileResult {
  const { user: authUser } = useAuth()
  const [profile, setProfile] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const fetchProfile = useCallback(async () => {
    if (!authUser?.id) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      const data = await getProfile(authUser.id)
      setProfile(data)
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to fetch profile'))
    } finally {
      setLoading(false)
    }
  }, [authUser?.id])

  useEffect(() => {
    fetchProfile()
  }, [fetchProfile])

  // Check if profile is complete for main app access
  const isComplete = Boolean(
    profile &&
      profile.full_name &&
      profile.full_name.trim().length >= 2 &&
      profile.phone &&
      profile.phone.trim().length > 0 &&
      profile.tier
  )

  return {
    profile,
    loading,
    error,
    refetch: fetchProfile,
    isComplete,
  }
}

import { supabase } from '@/lib/supabase'

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || ''

/**
 * Get authentication token for API requests
 */
async function getAuthToken(): Promise<string | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  return session?.access_token || null
}

/**
 * Notify emergency contacts that an emergency recording has started.
 *
 * This triggers the backend to send SMS notifications to all of the
 * user's configured emergency contacts.
 *
 * @param caseId - The case ID associated with the recording
 * @returns Object indicating success/failure and number of contacts notified
 */
export async function notifyEmergencyContacts(caseId: string): Promise<{
  success: boolean
  notifiedCount: number
  errors?: string[]
}> {
  const token = await getAuthToken()
  if (!token) {
    return {
      success: false,
      notifiedCount: 0,
      errors: ['Not authenticated'],
    }
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/notify/emergency-contacts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ caseId }),
    })

    if (!response.ok) {
      const error = await response.json()
      return {
        success: false,
        notifiedCount: 0,
        errors: [error.error || 'Failed to notify emergency contacts'],
      }
    }

    const data = await response.json()
    return {
      success: true,
      notifiedCount: data.notifiedCount || 0,
      errors: data.errors,
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown error'
    return {
      success: false,
      notifiedCount: 0,
      errors: [errorMessage],
    }
  }
}

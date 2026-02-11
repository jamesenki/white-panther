/**
 * Role Checking Utilities
 *
 * Utilities for checking user roles from JWT claims.
 * These are used for authorization checks in server components and API routes.
 */

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database'

/**
 * Admin role types supported by the system.
 *
 * - system_admin: Full system access (privilege-blind by default)
 * - billing_admin: Access to billing and subscription management
 * - case_reviewer: Can access privileged case content (with audit trail)
 */
export type AdminRole = 'system_admin' | 'billing_admin' | 'case_reviewer'

/**
 * Decoded JWT payload structure with custom claims.
 */
interface JWTPayload {
  sub?: string
  email?: string
  user_role?: string
  exp?: number
  iat?: number
  [key: string]: unknown
}

/**
 * Decodes a JWT token payload without external dependencies.
 * Uses base64 decoding to extract the payload portion.
 *
 * @param token - The JWT access token
 * @returns Decoded payload object or null if decoding fails
 */
function decodeJWTPayload(token: string): JWTPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) {
      return null
    }

    const payload = parts[1]
    // Handle base64url encoding (replace - with +, _ with /)
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    // Add padding if needed
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const decoded = atob(padded)
    return JSON.parse(decoded) as JWTPayload
  } catch {
    return null
  }
}

/**
 * Gets the current user's role from their JWT claims.
 *
 * Uses getUser() instead of getSession() for security:
 * getSession() trusts the client-provided JWT, while getUser()
 * validates the JWT with Supabase servers.
 *
 * @returns The user's role or null if not authenticated or no role assigned
 */
export async function getUserRole(): Promise<string | null> {
  const cookieStore = await cookies()

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Called from Server Component - ignore
          }
        },
      },
    }
  )

  // Use getUser() to validate the JWT with Supabase (more secure than getSession())
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  // Get the session to access the access_token
  const { data: { session } } = await supabase.auth.getSession()

  if (!session?.access_token) {
    return null
  }

  // Decode the JWT to extract the user_role claim
  const decoded = decodeJWTPayload(session.access_token)

  return decoded?.user_role || null
}

/**
 * Checks if the given role is an admin role.
 *
 * @param role - The role to check (can be null)
 * @returns true if the role is system_admin, billing_admin, or case_reviewer
 */
export function isAdmin(role: string | null): boolean {
  return (
    role === 'system_admin' ||
    role === 'billing_admin' ||
    role === 'case_reviewer'
  )
}

/**
 * Gets the current user's role and checks if they are an admin.
 * Convenience function that combines getUserRole() and isAdmin().
 *
 * @returns Object with role and isAdmin status
 */
export async function checkAdminStatus(): Promise<{
  role: string | null
  isAdmin: boolean
}> {
  const role = await getUserRole()
  return {
    role,
    isAdmin: isAdmin(role),
  }
}

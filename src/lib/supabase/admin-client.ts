/**
 * Admin Supabase Client Factory
 *
 * SERVER-SIDE ONLY - Never import in client components
 *
 * This client uses the service_role key which bypasses Row-Level Security.
 * It should only be used in:
 * - API routes (app/api/*)
 * - Server Actions
 * - Server Components (with caution)
 *
 * NEVER expose this client or the service_role key to the browser.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * Creates a Supabase client with service_role privileges.
 * This client bypasses RLS and has full database access.
 *
 * @throws Error if called from browser environment
 * @throws Error if required environment variables are missing
 */
export function createAdminClient(): SupabaseClient<Database> {
  // Runtime check: prevent browser usage
  if (typeof window !== 'undefined') {
    throw new Error(
      'Admin client cannot be used in browser. ' +
      'This is a security violation - service_role key must never be exposed to clients.'
    )
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_URL')
  }

  if (!serviceRoleKey) {
    throw new Error(
      'Missing environment variable: SUPABASE_SERVICE_ROLE_KEY. ' +
      'Admin operations require the service role key.'
    )
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,    // Admin operations are stateless
      autoRefreshToken: false,  // No need for token refresh
    },
  })
}

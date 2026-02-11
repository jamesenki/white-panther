import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { checkAdminStatus } from '@/lib/supabase/role-utils'

/**
 * GET /api/admin/audit-logs
 * Query admin audit log with filtering and pagination
 *
 * Query parameters:
 * - limit: Number of records (default 50, max 100)
 * - offset: Pagination offset (default 0)
 * - action: Filter by action type
 * - entity_type: Filter by entity type
 * - admin_user_id: Filter by admin user
 * - from: Start date (ISO string)
 * - to: End date (ISO string)
 */
export async function GET(request: NextRequest) {
  // Verify caller is admin
  const { isAdmin } = await checkAdminStatus()
  if (!isAdmin) {
    return NextResponse.json(
      { error: 'Unauthorized - admin role required' },
      { status: 403 }
    )
  }

  const searchParams = request.nextUrl.searchParams

  // Parse pagination parameters
  let limit = parseInt(searchParams.get('limit') || '50', 10)
  if (isNaN(limit) || limit < 1) limit = 50
  if (limit > 100) limit = 100

  let offset = parseInt(searchParams.get('offset') || '0', 10)
  if (isNaN(offset) || offset < 0) offset = 0

  // Parse filter parameters
  const action = searchParams.get('action')
  const entityType = searchParams.get('entity_type')
  const adminUserId = searchParams.get('admin_user_id')
  const fromDate = searchParams.get('from')
  const toDate = searchParams.get('to')

  // Note: We use service_role client because RLS blocks SELECT on admin_audit_log
  // This is by design - audit logs are append-only for security, reads restricted to admin queries
  const supabase = createAdminClient()

  // Build query
  let query = supabase
    .from('admin_audit_log')
    .select('*', { count: 'exact' })

  // Apply filters
  if (action) {
    query = query.eq('action', action)
  }

  if (entityType) {
    query = query.eq('entity_type', entityType)
  }

  if (adminUserId) {
    query = query.eq('admin_user_id', adminUserId)
  }

  if (fromDate) {
    query = query.gte('created_at', fromDate)
  }

  if (toDate) {
    query = query.lte('created_at', toDate)
  }

  // Order and paginate
  query = query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  const { data, error, count } = await query

  if (error) {
    console.error('Failed to fetch audit logs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch audit logs' },
      { status: 500 }
    )
  }

  return NextResponse.json({
    data,
    pagination: {
      total: count || 0,
      limit,
      offset,
      hasMore: (count || 0) > offset + limit,
    },
  })
}

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin-client'
import { checkAdminStatus } from '@/lib/supabase/role-utils'
import { logAdminAction, extractRequestMetadata } from '@/lib/audit/logger'
import type { Json } from '@/types/database'

/**
 * GET /api/admin/settings
 * Fetch all system configuration values
 */
export async function GET() {
  // Verify caller is admin
  const { isAdmin } = await checkAdminStatus()
  if (!isAdmin) {
    return NextResponse.json(
      { error: 'Unauthorized - admin role required' },
      { status: 403 }
    )
  }

  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('system_config')
    .select('*')
    .order('id')

  if (error) {
    console.error('Failed to fetch system config:', error)
    return NextResponse.json(
      { error: 'Failed to fetch system configuration' },
      { status: 500 }
    )
  }

  return NextResponse.json({ data })
}

/**
 * PUT /api/admin/settings
 * Update a system configuration value
 */
export async function PUT(request: NextRequest) {
  // Verify caller is admin
  const { isAdmin, role } = await checkAdminStatus()
  if (!isAdmin) {
    return NextResponse.json(
      { error: 'Unauthorized - admin role required' },
      { status: 403 }
    )
  }

  // Get current user for audit log
  const userSupabase = await createClient()
  const { data: { user } } = await userSupabase.auth.getUser()
  if (!user) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // Parse request body
  let body: { config_key: string; value: Record<string, unknown> }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const { config_key, value } = body
  if (!config_key || value === undefined) {
    return NextResponse.json(
      { error: 'Missing required fields: config_key, value' },
      { status: 400 }
    )
  }

  const supabase = createAdminClient()

  // Fetch previous value first (for audit log)
  const { data: existing, error: fetchError } = await supabase
    .from('system_config')
    .select('*')
    .eq('id', config_key)
    .single()

  if (fetchError) {
    console.error('Failed to fetch existing config:', fetchError)
    return NextResponse.json(
      { error: 'Failed to fetch existing configuration' },
      { status: 500 }
    )
  }

  const previousValue = existing?.value

  // Update the config
  const { data: updated, error: updateError } = await supabase
    .from('system_config')
    .update({
      value: value as Json,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', config_key)
    .select()
    .single()

  if (updateError) {
    console.error('Failed to update config:', updateError)
    return NextResponse.json(
      { error: 'Failed to update configuration' },
      { status: 500 }
    )
  }

  // Log the admin action
  const requestMetadata = extractRequestMetadata(request)
  await logAdminAction({
    admin_user_id: user.id,
    admin_email: user.email || 'unknown',
    action: 'config_updated',
    entity_type: 'system_config',
    entity_id: config_key,
    previous_value: previousValue as Record<string, unknown>,
    new_value: value,
    metadata: {
      ...requestMetadata,
      config_key,
      admin_role: role,
    },
  })

  return NextResponse.json({ data: updated })
}

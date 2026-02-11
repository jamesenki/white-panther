/**
 * Audit Logging Interface
 *
 * All admin operations MUST use logAdminAction or withAuditLog.
 *
 * This module provides the interface for logging admin actions to the
 * tamper-evident admin_audit_log table. Audit logging is mandatory -
 * failures throw errors to prevent unlogged admin actions.
 */

import { createAdminClient } from '../supabase/admin-client'
import type { AdminAuditLogInsert, Json } from '@/types/database'
import type { AuditLogEntry, AuditedOperationResult, AuditMetadata } from './schema'

/**
 * Logs an admin action to the audit log.
 *
 * This function MUST be called for every admin operation.
 * If logging fails, an error is thrown to prevent unlogged actions.
 *
 * @param entry - The audit log entry to record
 * @throws Error if audit logging fails (prevents unlogged admin actions)
 *
 * @example
 * ```typescript
 * await logAdminAction({
 *   admin_user_id: admin.id,
 *   admin_email: admin.email,
 *   action: 'user_suspended',
 *   entity_type: 'user',
 *   entity_id: userId,
 *   previous_value: { status: 'active' },
 *   new_value: { status: 'suspended' },
 *   metadata: { reason: 'Terms of service violation', ip: request.ip }
 * })
 * ```
 */
export async function logAdminAction(entry: AuditLogEntry): Promise<void> {
  const supabase = createAdminClient()

  const insertData: AdminAuditLogInsert = {
    admin_user_id: entry.admin_user_id,
    admin_email: entry.admin_email,
    action: entry.action,
    entity_type: entry.entity_type,
    entity_id: entry.entity_id,
    previous_value: entry.previous_value as Json | undefined,
    new_value: entry.new_value as Json | undefined,
    metadata: (entry.metadata ?? {}) as Json,
  }

  const { error } = await supabase
    .from('admin_audit_log')
    .insert(insertData)

  if (error) {
    // Critical: audit logging failure should not be silent
    console.error('AUDIT LOG FAILURE:', error)
    throw new Error('Failed to log admin action - operation aborted')
  }
}

/**
 * Wraps an admin operation with automatic audit logging.
 *
 * This helper:
 * 1. Executes the operation to get before/after state
 * 2. Logs the action with previous_value and new_value
 * 3. Returns the operation result
 *
 * If the operation throws, an attempt is still made to log the error.
 *
 * @param entry - Base audit entry (without previous_value/new_value)
 * @param operation - Function that performs the action and returns before/after state
 * @returns The result from the operation
 * @throws Error if the operation fails or audit logging fails
 *
 * @example
 * ```typescript
 * const result = await withAuditLog(
 *   {
 *     admin_user_id: admin.id,
 *     admin_email: admin.email,
 *     action: 'config_updated',
 *     entity_type: 'system_config',
 *     entity_id: 'tier_pricing',
 *     metadata: { reason: 'Annual price adjustment' }
 *   },
 *   async () => {
 *     const { data: previous } = await supabase
 *       .from('system_config')
 *       .select('value')
 *       .eq('id', 'tier_pricing')
 *       .single()
 *
 *     await supabase
 *       .from('system_config')
 *       .update({ value: newPricing })
 *       .eq('id', 'tier_pricing')
 *
 *     return { previous: previous.value, result: newPricing }
 *   }
 * )
 * ```
 */
export async function withAuditLog<T>(
  entry: Omit<AuditLogEntry, 'previous_value' | 'new_value'>,
  operation: () => Promise<AuditedOperationResult<T>>
): Promise<T> {
  try {
    // Execute the operation to get before/after state
    const { previous, result } = await operation()

    // Log the action with state change
    await logAdminAction({
      ...entry,
      previous_value: previous as Record<string, unknown>,
      new_value: result as Record<string, unknown>,
    })

    return result
  } catch (operationError) {
    // Attempt to log the error even if operation failed
    try {
      await logAdminAction({
        ...entry,
        metadata: {
          ...entry.metadata,
          error: operationError instanceof Error ? operationError.message : 'Unknown error',
          error_occurred: true,
        } as AuditMetadata,
      })
    } catch (logError) {
      // Log both errors but prioritize throwing the operation error
      console.error('AUDIT LOG FAILURE (during error recovery):', logError)
    }

    // Re-throw the original operation error
    throw operationError
  }
}

/**
 * Helper to extract common metadata from a request.
 *
 * @param request - The incoming request object
 * @returns Metadata object with IP and user agent
 */
export function extractRequestMetadata(request: Request): Pick<AuditMetadata, 'ip' | 'user_agent'> {
  return {
    ip: request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? undefined,
    user_agent: request.headers.get('user-agent') ?? undefined,
  }
}

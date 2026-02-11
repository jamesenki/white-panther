/**
 * Audit Log Schema
 *
 * TypeScript types for admin audit logging.
 * These types define the structure of audit log entries.
 */

/**
 * Actions that can be logged in the admin audit log.
 */
export type AuditAction =
  | 'user_suspended'
  | 'user_reinstated'
  | 'attorney_verified'
  | 'attorney_suspended'
  | 'config_updated'
  | 'case_accessed'
  | 'admin_login'

/**
 * Entity types that can be the target of admin actions.
 */
export type AuditEntityType =
  | 'user'
  | 'attorney'
  | 'case'
  | 'system_config'
  | 'session'

/**
 * Metadata that can be included with audit log entries.
 */
export interface AuditMetadata {
  /** IP address of the admin performing the action */
  ip?: string
  /** User agent string of the admin's browser */
  user_agent?: string
  /** Human-readable reason for the action */
  reason?: string
  /** Additional arbitrary metadata */
  [key: string]: unknown
}

/**
 * Audit log entry structure for logging admin actions.
 */
export interface AuditLogEntry {
  /** UUID of the admin user performing the action */
  admin_user_id: string
  /** Email of the admin (denormalized for reliability) */
  admin_email: string
  /** The action being performed */
  action: AuditAction
  /** Type of entity being acted upon */
  entity_type: AuditEntityType
  /** UUID of the entity being acted upon (optional for some actions) */
  entity_id?: string
  /** State before the action (for change tracking) */
  previous_value?: Record<string, unknown>
  /** State after the action (for change tracking) */
  new_value?: Record<string, unknown>
  /** Additional context about the action */
  metadata?: AuditMetadata
}

/**
 * Result of an audited operation.
 * Used with withAuditLog to capture before/after state.
 */
export interface AuditedOperationResult<T> {
  /** State before the operation */
  previous: T
  /** State after the operation (or result of operation) */
  result: T
}

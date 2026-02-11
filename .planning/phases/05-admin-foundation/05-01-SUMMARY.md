---
phase: 05
plan: 01
subsystem: admin-auth
tags: [supabase, jwt, audit, rbac, postgresql]
dependency-graph:
  requires: [01-auth, 02-upload-pipeline]
  provides: [admin-client, role-utils, audit-logging, system-config]
  affects: [05-02, 06-admin-dashboard, 07-billing]
tech-stack:
  added: []
  patterns: [service-role-client, jwt-custom-claims, append-only-audit, rls-policies]
key-files:
  created:
    - supabase/migrations/00006_admin_foundation.sql
    - src/lib/supabase/admin-client.ts
    - src/lib/supabase/role-utils.ts
    - src/lib/audit/logger.ts
    - src/lib/audit/schema.ts
  modified:
    - src/types/database.ts
decisions:
  - key: audit-log-append-only
    choice: PostgreSQL triggers block UPDATE/DELETE
    rationale: Tamper-evident audit trail required for legal compliance
  - key: jwt-role-claims
    choice: Custom access token hook adds user_role claim
    rationale: Role available in middleware without database query
  - key: manual-jwt-decode
    choice: Base64 decode instead of jwt-decode library
    rationale: Avoid adding dependencies for simple operation
metrics:
  duration: 4 min
  completed: 2026-02-11
---

# Phase 5 Plan 1: Admin Foundation Summary

Service role client for admin operations, JWT role claims infrastructure, and tamper-evident audit logging with append-only PostgreSQL triggers.

## What Was Built

### 1. Database Migration (00006_admin_foundation.sql)

**admin_audit_log table:**
- Stores all admin actions with full context (who, what, when, why)
- Append-only enforcement via PostgreSQL triggers
- Indexes for efficient querying by admin, entity, and action
- REVOKE UPDATE/DELETE from all roles including service_role

**system_config table:**
- Key-value store for admin-configurable settings
- Initial rows: tier_pricing and sla_thresholds
- RLS allows authenticated SELECT, service_role for UPDATE

**custom_access_token_hook:**
- Adds user_role claim to JWT tokens
- Reads from auth.users.raw_app_metadata
- Requires manual enable in Supabase Dashboard > Auth > Hooks

### 2. Admin Client (src/lib/supabase/admin-client.ts)

```typescript
// Creates service_role client that bypasses RLS
export function createAdminClient(): SupabaseClient<Database>
```

**Security features:**
- Runtime browser detection throws error
- Validates SUPABASE_SERVICE_ROLE_KEY exists
- Stateless sessions (no token persistence)

### 3. Role Utilities (src/lib/supabase/role-utils.ts)

```typescript
export type AdminRole = 'system_admin' | 'billing_admin' | 'case_reviewer'
export async function getUserRole(): Promise<string | null>
export function isAdmin(role: string | null): boolean
export async function checkAdminStatus(): Promise<{ role: string | null; isAdmin: boolean }>
```

**Security features:**
- Uses getUser() (validates JWT) instead of getSession() (trusts client)
- Manual base64 JWT decode (no external dependency)

### 4. Audit Logging (src/lib/audit/)

```typescript
export type AuditAction = 'user_suspended' | 'user_reinstated' | ...
export async function logAdminAction(entry: AuditLogEntry): Promise<void>
export async function withAuditLog<T>(entry, operation): Promise<T>
```

**Features:**
- Mandatory error handling (throws on failure)
- withAuditLog helper captures before/after state
- extractRequestMetadata helper for IP/user agent

### 5. TypeScript Types (src/types/database.ts)

Added to Database type:
- admin_audit_log (Row/Insert/Update)
- system_config (Row/Insert/Update)

Convenience exports:
- AdminAuditLog, AdminAuditLogInsert
- SystemConfig, SystemConfigInsert, SystemConfigUpdate

## Decisions Made

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Audit log immutability | PostgreSQL triggers | Database-level enforcement cannot be bypassed by application code |
| Role storage | auth.users.raw_app_metadata | JWT hook exposes role in token, no DB query needed for auth checks |
| JWT decode approach | Manual base64 decode | Avoids jwt-decode dependency for simple payload extraction |
| Admin client pattern | createClient with service_role | Bypasses RLS for admin operations, matches Supabase best practices |
| Error handling | Throw on audit failure | Admin actions must be logged - silent failures unacceptable for compliance |

## Integration Points

**For middleware (upcoming 05-02):**
```typescript
import { getUserRole, isAdmin } from '@/lib/supabase/role-utils'
const role = await getUserRole()
if (!isAdmin(role)) redirect('/dashboard')
```

**For admin API routes:**
```typescript
import { createAdminClient } from '@/lib/supabase/admin-client'
import { logAdminAction } from '@/lib/audit/logger'

const supabase = createAdminClient()
// ... perform admin operation
await logAdminAction({
  admin_user_id: admin.id,
  admin_email: admin.email,
  action: 'user_suspended',
  entity_type: 'user',
  entity_id: userId,
  previous_value: { status: 'active' },
  new_value: { status: 'suspended' },
  metadata: { reason: 'ToS violation', ip: request.ip }
})
```

## Manual Setup Required

**Enable custom access token hook:**
1. Go to Supabase Dashboard > Auth > Hooks
2. Enable "Custom Access Token Hook"
3. Select function: `custom_access_token_hook`

**Grant admin role to first admin:**
```sql
UPDATE auth.users
SET raw_app_metadata = jsonb_set(
  COALESCE(raw_app_metadata, '{}'::jsonb),
  '{role}',
  '"system_admin"'
)
WHERE email = 'admin@example.com';
```

## Deviations from Plan

None - plan executed exactly as written.

## Files Changed

| File | Change |
|------|--------|
| supabase/migrations/00006_admin_foundation.sql | Created (150 lines) |
| src/lib/supabase/admin-client.ts | Created (50 lines) |
| src/lib/supabase/role-utils.ts | Created (141 lines) |
| src/lib/audit/schema.ts | Created (68 lines) |
| src/lib/audit/logger.ts | Created (157 lines) |
| src/types/database.ts | Modified (+75 lines) |

## Next Phase Readiness

**Ready for 05-02:**
- Admin client available for service-role operations
- Role utilities available for middleware
- Audit logging ready for all admin actions

**Blockers:** None

**Concerns:**
- Custom access token hook requires manual enable in Supabase Dashboard
- First admin user must be manually granted role via SQL

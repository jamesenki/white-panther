-- Migration: Admin Foundation
-- Phase: 05 Admin Foundation
-- Purpose: Create admin audit logging, system config, and JWT role claims infrastructure

-- =====================================================
-- 1. ADMIN AUDIT LOG TABLE (append-only)
-- =====================================================
-- Stores all admin actions for compliance and auditing
-- This table is tamper-evident: UPDATE and DELETE are blocked

CREATE TABLE admin_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id UUID NOT NULL,  -- auth.users.id of admin performing action
  admin_email TEXT NOT NULL,     -- denormalized for reliability (email may change)
  action TEXT NOT NULL,          -- e.g., 'user_suspended', 'config_updated', 'attorney_verified'
  entity_type TEXT NOT NULL,     -- 'user', 'attorney', 'case', 'system_config', 'session'
  entity_id UUID,                -- ID of affected entity (nullable - some actions don't have entity)
  previous_value JSONB,          -- state before action
  new_value JSONB,               -- state after action
  metadata JSONB DEFAULT '{}'::jsonb,  -- IP, user agent, reason, etc.
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes for efficient querying
CREATE INDEX idx_admin_audit_log_admin ON admin_audit_log(admin_user_id, created_at DESC);
CREATE INDEX idx_admin_audit_log_entity ON admin_audit_log(entity_type, entity_id, created_at DESC);
CREATE INDEX idx_admin_audit_log_action ON admin_audit_log(action, created_at DESC);

-- =====================================================
-- 2. APPEND-ONLY ENFORCEMENT TRIGGERS
-- =====================================================
-- Prevent any modification or deletion of audit records

CREATE OR REPLACE FUNCTION prevent_audit_log_changes()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Audit log is append-only - updates and deletes are not permitted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_immutable_update
  BEFORE UPDATE ON admin_audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_changes();

CREATE TRIGGER audit_log_immutable_delete
  BEFORE DELETE ON admin_audit_log
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_log_changes();

-- =====================================================
-- 3. SYSTEM CONFIG TABLE
-- =====================================================
-- Admin-configurable system settings (tier pricing, SLA thresholds, etc.)

CREATE TABLE system_config (
  id TEXT PRIMARY KEY,            -- config key name (e.g., 'tier_pricing')
  value JSONB NOT NULL,           -- config value
  updated_by UUID,                -- admin who last changed it
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  description TEXT                -- human-readable description
);

-- Initial configuration rows
INSERT INTO system_config (id, value, description) VALUES
  ('tier_pricing', '{"free": 0, "basic": 9.99, "premium": 29.99}'::jsonb, 'Monthly subscription pricing by tier in USD'),
  ('sla_thresholds', '{"free_hours": 24, "basic_hours": 4, "premium_minutes": 15}'::jsonb, 'Response time SLA thresholds by tier');

-- =====================================================
-- 4. CUSTOM ACCESS TOKEN HOOK FOR JWT ROLE CLAIMS
-- =====================================================
-- This function adds the user_role claim to JWT tokens
-- Enable in Supabase Dashboard > Auth > Hooks > Custom Access Token Hook

CREATE OR REPLACE FUNCTION custom_access_token_hook(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  claims jsonb;
  user_role text;
BEGIN
  -- Fetch role from user metadata
  SELECT raw_app_metadata->>'role' INTO user_role
  FROM auth.users
  WHERE id = (event->>'user_id')::uuid;

  claims := event->'claims';

  -- Add custom claim if role exists
  IF user_role IS NOT NULL THEN
    claims := jsonb_set(claims, '{user_role}', to_jsonb(user_role));
  END IF;

  event := jsonb_set(event, '{claims}', claims);
  RETURN event;
END;
$$;

-- Grant execute permission to supabase_auth_admin for the hook
GRANT EXECUTE ON FUNCTION custom_access_token_hook(jsonb) TO supabase_auth_admin;

-- =====================================================
-- 5. ROW LEVEL SECURITY POLICIES
-- =====================================================

-- Enable RLS on admin_audit_log
ALTER TABLE admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can INSERT audit log entries
-- (The actual role check happens in application code before insert)
CREATE POLICY "Authenticated users can insert audit logs"
  ON admin_audit_log
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Note: No SELECT policy for authenticated role
-- Admins use service_role client to query audit logs

-- Enable RLS on system_config
ALTER TABLE system_config ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can read system config
CREATE POLICY "Authenticated users can read system config"
  ON system_config
  FOR SELECT
  TO authenticated
  USING (true);

-- Note: UPDATE/DELETE on system_config requires service_role client
-- This is enforced by having no authenticated policy for UPDATE/DELETE

-- =====================================================
-- 6. REVOKE UPDATE/DELETE ON AUDIT LOG
-- =====================================================
-- Extra protection: explicitly revoke UPDATE and DELETE
-- Even service_role cannot modify audit logs (triggers will block anyway)

REVOKE UPDATE, DELETE ON admin_audit_log FROM authenticated;
REVOKE UPDATE, DELETE ON admin_audit_log FROM service_role;

-- Grant INSERT to authenticated (for application-level audit logging)
GRANT INSERT ON admin_audit_log TO authenticated;

-- Grant full access to system_config for service_role only
GRANT ALL ON system_config TO service_role;
GRANT SELECT ON system_config TO authenticated;

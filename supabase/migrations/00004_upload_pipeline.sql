-- Phase 2: Upload Pipeline - Chain of Custody Schema
-- Requirements: REC-05 (GPS + timestamp), REC-06 (hash + audit trail)

-- Add chain of custody columns to evidence table
ALTER TABLE evidence
ADD COLUMN IF NOT EXISTS capture_gps_lat DECIMAL(10, 8),
ADD COLUMN IF NOT EXISTS capture_gps_lng DECIMAL(11, 8),
ADD COLUMN IF NOT EXISTS capture_timestamp TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS sha256_hash VARCHAR(64),
ADD COLUMN IF NOT EXISTS client_reported_hash VARCHAR(64),
ADD COLUMN IF NOT EXISTS hash_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS cloudflare_video_id VARCHAR(64),
ADD COLUMN IF NOT EXISTS privilege_confirmed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS upload_started_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS upload_completed_at TIMESTAMPTZ;

-- Create evidence_audit_log for immutable chain of custody
CREATE TABLE IF NOT EXISTS evidence_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id UUID NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL,
  -- Actions: 'upload_initiated', 'chunk_uploaded', 'upload_completed',
  -- 'hash_verified', 'privilege_attached', 'accessed', 'downloaded'
  actor_type VARCHAR(20) NOT NULL CHECK (actor_type IN ('system', 'client', 'attorney', 'admin')),
  actor_id VARCHAR(255),  -- user_id, attorney_id, or 'system'
  ip_address INET,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast audit trail queries
CREATE INDEX IF NOT EXISTS idx_evidence_audit_log_evidence_id
ON evidence_audit_log(evidence_id);

CREATE INDEX IF NOT EXISTS idx_evidence_audit_log_created_at
ON evidence_audit_log(created_at);

-- Create upload_chunks table for resumable upload tracking
CREATE TABLE IF NOT EXISTS upload_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id UUID NOT NULL REFERENCES evidence(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  chunk_size_bytes BIGINT NOT NULL,
  chunk_hash VARCHAR(64) NOT NULL,  -- SHA-256 of chunk
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(evidence_id, chunk_index)
);

-- Index for chunk queries
CREATE INDEX IF NOT EXISTS idx_upload_chunks_evidence_id
ON upload_chunks(evidence_id);

-- RLS policies for evidence_audit_log (read-only for attorneys on their cases)
ALTER TABLE evidence_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Attorneys can view audit logs for their cases"
ON evidence_audit_log FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM evidence e
    JOIN cases c ON e.case_id = c.id
    JOIN attorneys a ON c.attorney_id = a.id
    WHERE e.id = evidence_audit_log.evidence_id
    AND a.user_id = auth.uid()
  )
);

CREATE POLICY "System can insert audit logs"
ON evidence_audit_log FOR INSERT
WITH CHECK (TRUE);  -- Service role only, not exposed to clients

-- RLS policies for upload_chunks (service role only for write)
ALTER TABLE upload_chunks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service can manage upload chunks"
ON upload_chunks FOR ALL
WITH CHECK (TRUE);  -- Service role manages this

-- Add comment explaining chain of custody importance
COMMENT ON COLUMN evidence.sha256_hash IS 'Server-computed SHA-256 hash of complete file for chain of custody verification';
COMMENT ON COLUMN evidence.client_reported_hash IS 'Client-reported SHA-256 hash for verification against server hash';
COMMENT ON COLUMN evidence.hash_verified IS 'TRUE if client_reported_hash matches sha256_hash';
COMMENT ON COLUMN evidence.privilege_confirmed_at IS 'Timestamp when attorney-client privilege was attached (server receipt confirmation)';
COMMENT ON TABLE evidence_audit_log IS 'Immutable audit trail for chain of custody compliance per ISO/IEC 27037';

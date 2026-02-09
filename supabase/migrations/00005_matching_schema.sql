-- Migration: 00005_matching_schema.sql
-- Purpose: Add PostGIS extension and matching-related schema for attorney-case matching
-- Requires: PostGIS extension must be enabled in Supabase settings

-- Enable PostGIS extension for geospatial queries
CREATE EXTENSION IF NOT EXISTS postgis;

-- Add location columns to attorneys table
ALTER TABLE attorneys
ADD COLUMN IF NOT EXISTS practice_location_lat DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS practice_location_lng DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS practice_location_point GEOGRAPHY(POINT, 4326),
ADD COLUMN IF NOT EXISTS max_distance_miles INTEGER DEFAULT 50;

-- Create function to auto-update geography point from lat/lng
CREATE OR REPLACE FUNCTION update_attorney_location_point()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.practice_location_lat IS NOT NULL AND NEW.practice_location_lng IS NOT NULL THEN
    NEW.practice_location_point = ST_SetSRID(
      ST_MakePoint(NEW.practice_location_lng, NEW.practice_location_lat),
      4326
    )::geography;
  ELSE
    NEW.practice_location_point = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update point on insert/update
DROP TRIGGER IF EXISTS attorney_location_point_trigger ON attorneys;
CREATE TRIGGER attorney_location_point_trigger
BEFORE INSERT OR UPDATE OF practice_location_lat, practice_location_lng ON attorneys
FOR EACH ROW EXECUTE FUNCTION update_attorney_location_point();

-- Add matching-related columns to cases
ALTER TABLE cases
ADD COLUMN IF NOT EXISTS matching_started_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS matching_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMPTZ;

-- Create matching_log table for debugging and SLA tracking
CREATE TABLE IF NOT EXISTS matching_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  attorney_id UUID NOT NULL REFERENCES attorneys(id) ON DELETE CASCADE,
  score DECIMAL(5,4) NOT NULL,
  score_breakdown JSONB NOT NULL DEFAULT '{}',
  selected BOOLEAN DEFAULT FALSE,
  rejected BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast matching queries
CREATE INDEX IF NOT EXISTS idx_attorneys_location ON attorneys USING GIST(practice_location_point);
CREATE INDEX IF NOT EXISTS idx_attorneys_jurisdictions ON attorneys USING GIN(jurisdictions);
CREATE INDEX IF NOT EXISTS idx_attorneys_specializations ON attorneys USING GIN(specializations);
CREATE INDEX IF NOT EXISTS idx_matching_log_case ON matching_log(case_id);
CREATE INDEX IF NOT EXISTS idx_matching_log_attorney ON matching_log(attorney_id);
CREATE INDEX IF NOT EXISTS idx_cases_sla_deadline ON cases(sla_deadline) WHERE sla_deadline IS NOT NULL;

-- RLS for matching_log
ALTER TABLE matching_log ENABLE ROW LEVEL SECURITY;

-- Attorneys can view their own matching history
CREATE POLICY "Attorneys can view their own matching history"
ON matching_log FOR SELECT
USING (attorney_id IN (
  SELECT id FROM attorneys WHERE user_id = auth.uid()
));

-- System can insert matching log entries (via service role)
CREATE POLICY "Service role can manage matching_log"
ON matching_log FOR ALL
USING (auth.role() = 'service_role');

-- Add comment for documentation
COMMENT ON TABLE matching_log IS 'Audit trail for attorney-case matching decisions, includes scoring breakdown';
COMMENT ON COLUMN attorneys.practice_location_point IS 'PostGIS geography point auto-computed from lat/lng';
COMMENT ON COLUMN attorneys.max_distance_miles IS 'Maximum distance attorney is willing to travel for cases';
COMMENT ON COLUMN cases.sla_deadline IS 'Deadline for attorney response (Premium: 15min, Standard: 2hr)';
COMMENT ON COLUMN cases.matching_attempts IS 'Number of times this case has been matched/re-matched';

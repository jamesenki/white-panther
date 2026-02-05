-- Users table (clients who record incidents)
-- Note: This is a placeholder - full user table comes in Phase 3
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  language_preference TEXT DEFAULT 'en',
  tier TEXT CHECK (tier IN ('standard', 'premium')) DEFAULT 'standard',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cases table
CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  attorney_id UUID REFERENCES attorneys(id) ON DELETE SET NULL,

  -- Incident details
  incident_type TEXT, -- AI-classified: traffic_stop, arrest, protest, ice_encounter, workplace_raid, other
  incident_timestamp TIMESTAMPTZ,
  incident_location_lat DECIMAL(10, 8),
  incident_location_lng DECIMAL(11, 8),
  incident_location_address TEXT,

  -- AI-generated content (visible to all attorneys)
  ai_summary TEXT,
  ai_classification_confidence DECIMAL(3, 2),

  -- Status workflow
  status TEXT CHECK (status IN ('pending', 'matched', 'accepted', 'live', 'resolved', 'closed', 'rejected')) DEFAULT 'pending',

  -- Matching metadata
  matched_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,

  -- Client tier affects SLA
  client_tier TEXT CHECK (client_tier IN ('standard', 'premium')) DEFAULT 'standard',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Emergency contacts (only visible after attorney accepts case)
CREATE TABLE emergency_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  relationship TEXT,
  priority INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Evidence table (videos, photos)
CREATE TABLE evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  type TEXT CHECK (type IN ('video', 'photo', 'audio', 'document')) NOT NULL,
  storage_key TEXT NOT NULL, -- S3/Cloudflare key
  storage_url TEXT, -- CDN URL for playback
  thumbnail_url TEXT,
  duration_seconds INTEGER, -- for video/audio
  file_size_bytes BIGINT,
  mime_type TEXT,
  upload_status TEXT CHECK (upload_status IN ('uploading', 'processing', 'ready', 'failed')) DEFAULT 'uploading',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Case rejection tracking
CREATE TABLE case_rejections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID REFERENCES cases(id) ON DELETE CASCADE NOT NULL,
  attorney_id UUID REFERENCES attorneys(id) ON DELETE CASCADE NOT NULL,
  reason TEXT,
  rejected_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(case_id, attorney_id) -- Attorney can only reject a case once
);

-- Row Level Security
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_rejections ENABLE ROW LEVEL SECURITY;

-- Cases: Attorneys can view cases matched to them OR pending cases in their jurisdiction
CREATE POLICY "Attorneys can view matched or pending cases"
  ON cases FOR SELECT
  USING (
    attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid())
    OR (status = 'matched' AND attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid()))
    OR status = 'pending' -- For demo: attorneys can see all pending cases
  );

-- Cases: Only matched attorney can update
CREATE POLICY "Attorneys can update their cases"
  ON cases FOR UPDATE
  USING (attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid()));

-- Users (clients): Attorneys can only see client details for accepted cases
CREATE POLICY "Attorneys see client info for accepted cases"
  ON users FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.user_id = users.id
      AND cases.attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid())
      AND cases.status IN ('accepted', 'live', 'resolved')
    )
  );

-- Emergency contacts: Only visible for accepted cases
CREATE POLICY "Attorneys see emergency contacts for accepted cases"
  ON emergency_contacts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.user_id = emergency_contacts.user_id
      AND cases.attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid())
      AND cases.status IN ('accepted', 'live', 'resolved')
    )
  );

-- Evidence: Viewable for any case attorney has access to
CREATE POLICY "Attorneys see evidence for their cases"
  ON evidence FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM cases
      WHERE cases.id = evidence.case_id
      AND (
        cases.attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid())
        OR cases.status = 'pending'
      )
    )
  );

-- Rejections: Attorneys can insert their own rejections
CREATE POLICY "Attorneys can reject cases"
  ON case_rejections FOR INSERT
  WITH CHECK (attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid()));

CREATE POLICY "Attorneys can view their rejections"
  ON case_rejections FOR SELECT
  USING (attorney_id = (SELECT id FROM attorneys WHERE user_id = auth.uid()));

-- Trigger for updated_at on cases
CREATE TRIGGER cases_updated_at
  BEFORE UPDATE ON cases
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Indexes for performance
CREATE INDEX idx_cases_user_id ON cases(user_id);
CREATE INDEX idx_cases_attorney_id ON cases(attorney_id);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_created_at ON cases(created_at DESC);
CREATE INDEX idx_evidence_case_id ON evidence(case_id);
CREATE INDEX idx_emergency_contacts_user_id ON emergency_contacts(user_id);
CREATE INDEX idx_case_rejections_attorney_id ON case_rejections(attorney_id);

-- Seed some test data for development
INSERT INTO users (id, email, full_name, phone, tier) VALUES
  ('11111111-1111-1111-1111-111111111111', 'testuser1@example.com', 'Test User One', '+1555123456', 'standard'),
  ('22222222-2222-2222-2222-222222222222', 'testuser2@example.com', 'Test User Two', '+1555234567', 'premium'),
  ('33333333-3333-3333-3333-333333333333', 'testuser3@example.com', 'Test User Three', '+1555345678', 'standard');

INSERT INTO emergency_contacts (user_id, name, phone, relationship, priority) VALUES
  ('11111111-1111-1111-1111-111111111111', 'John Doe', '+1555111222', 'Spouse', 1),
  ('11111111-1111-1111-1111-111111111111', 'Jane Doe', '+1555111333', 'Parent', 2),
  ('22222222-2222-2222-2222-222222222222', 'Bob Smith', '+1555222333', 'Friend', 1);

INSERT INTO cases (id, user_id, incident_type, incident_timestamp, incident_location_lat, incident_location_lng, incident_location_address, ai_summary, ai_classification_confidence, status, client_tier) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'traffic_stop', NOW() - INTERVAL '2 hours', 34.0522, -118.2437, 'Los Angeles, CA', 'Traffic stop on I-405. Client was asked to exit vehicle. Officer requested license and registration. No physical confrontation reported.', 0.85, 'pending', 'standard'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'ice_encounter', NOW() - INTERVAL '1 hour', 33.7490, -84.3880, 'Atlanta, GA', 'ICE agents approached client at workplace. Client recorded interaction. Agents asked for documentation. Client asserted rights and requested warrant.', 0.92, 'pending', 'premium'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', 'arrest', NOW() - INTERVAL '30 minutes', 40.7128, -74.0060, 'New York, NY', 'Client arrested during protest. Recording shows peaceful assembly before police intervention. Client was handcuffed and placed in vehicle.', 0.78, 'pending', 'standard');

INSERT INTO evidence (case_id, type, storage_key, storage_url, thumbnail_url, duration_seconds, upload_status) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'video', 'videos/case-aaa/main.mp4', 'https://example.com/video1', 'https://example.com/thumb1.jpg', 180, 'ready'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'video', 'videos/case-bbb/main.mp4', 'https://example.com/video2', 'https://example.com/thumb2.jpg', 240, 'ready'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'video', 'videos/case-ccc/main.mp4', 'https://example.com/video3', 'https://example.com/thumb3.jpg', 300, 'ready');

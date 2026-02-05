-- Attorneys table (extends Supabase auth.users)
CREATE TABLE attorneys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  email TEXT NOT NULL,
  full_name TEXT,
  bar_number TEXT,
  bar_state TEXT,
  bar_verified BOOLEAN DEFAULT FALSE,
  jurisdictions TEXT[] DEFAULT '{}',
  specializations TEXT[] DEFAULT '{}',
  availability_start TIME,
  availability_end TIME,
  availability_days TEXT[] DEFAULT '{}',
  tier_commitment TEXT CHECK (tier_commitment IN ('standard', 'priority', 'live')) DEFAULT 'standard',
  max_cases_per_month INTEGER DEFAULT 10,
  current_month_rejections INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE attorneys ENABLE ROW LEVEL SECURITY;

-- Attorneys can only see/edit their own profile
CREATE POLICY "Attorneys can view own profile"
  ON attorneys FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Attorneys can update own profile"
  ON attorneys FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Attorneys can insert own profile"
  ON attorneys FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER attorneys_updated_at
  BEFORE UPDATE ON attorneys
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Index for faster lookups
CREATE INDEX idx_attorneys_user_id ON attorneys(user_id);
CREATE INDEX idx_attorneys_bar_state ON attorneys(bar_state);
CREATE INDEX idx_attorneys_tier ON attorneys(tier_commitment);

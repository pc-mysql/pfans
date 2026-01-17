CREATE TABLE p_speeches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE video_p_speeches (
  video_id UUID REFERENCES videos(id) ON DELETE CASCADE,
  p_speech_id UUID REFERENCES p_speeches(id) ON DELETE CASCADE,
  PRIMARY KEY (video_id, p_speech_id)
);

-- Policies for p_speeches
ALTER TABLE p_speeches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read p_speeches" 
  ON p_speeches FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can create p_speeches" 
  ON p_speeches FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

-- Policies for video_p_speeches
ALTER TABLE video_p_speeches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read video_p_speeches" 
  ON video_p_speeches FOR SELECT 
  USING (true);

CREATE POLICY "Authenticated users can insert video_p_speeches" 
  ON video_p_speeches FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

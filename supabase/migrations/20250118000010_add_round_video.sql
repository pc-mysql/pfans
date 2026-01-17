-- Add video_id to match_rounds
ALTER TABLE match_rounds ADD COLUMN video_id UUID REFERENCES videos(id) ON DELETE SET NULL;

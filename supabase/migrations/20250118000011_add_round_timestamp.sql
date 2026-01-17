-- Add timestamp to match_rounds
ALTER TABLE match_rounds ADD COLUMN video_timestamp INTEGER; -- stored in seconds

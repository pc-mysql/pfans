-- Create live_messages table
CREATE TABLE live_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    content TEXT, -- Text content or NULL for voice
    type VARCHAR(20) DEFAULT 'text', -- 'text' or 'voice'
    file_path TEXT, -- URL for voice message
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE live_messages ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view live messages" ON live_messages
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert live messages" ON live_messages
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create voice bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('live_voice', 'live_voice', true);

-- Storage policies
CREATE POLICY "Anyone can view live voice" ON storage.objects
    FOR SELECT USING (bucket_id = 'live_voice');

CREATE POLICY "Authenticated users can upload live voice" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'live_voice' AND auth.role() = 'authenticated');

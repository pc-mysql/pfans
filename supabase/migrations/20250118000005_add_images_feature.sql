-- Create images table
CREATE TABLE images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    file_path TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for images
ALTER TABLE images ENABLE ROW LEVEL SECURITY;

-- Policies for images
CREATE POLICY "Anyone can view images" ON images
    FOR SELECT USING (true);

CREATE POLICY "Authenticated users can upload images" ON images
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own images" ON images
    FOR DELETE USING (auth.uid() = user_id);

-- Create gallery bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('gallery', 'gallery', true);

-- Storage policies for gallery
CREATE POLICY "Anyone can view gallery" ON storage.objects
    FOR SELECT USING (bucket_id = 'gallery');

CREATE POLICY "Authenticated users can upload to gallery" ON storage.objects
    FOR INSERT WITH CHECK (bucket_id = 'gallery' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete from gallery" ON storage.objects
    FOR DELETE USING (bucket_id = 'gallery' AND auth.uid() = (storage.foldername(name))[1]::uuid);

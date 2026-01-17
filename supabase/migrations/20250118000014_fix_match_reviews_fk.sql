-- Drop the old foreign key constraint referencing auth.users
ALTER TABLE match_reviews DROP CONSTRAINT IF EXISTS match_reviews_user_id_fkey;

-- Add new foreign key constraint referencing public.users
-- This enables PostgREST to detect the relationship for embedding
ALTER TABLE match_reviews ADD CONSTRAINT match_reviews_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;

-- Also verify/fix RLS policies just in case
DROP POLICY IF EXISTS "Public can view all reviews" ON match_reviews;
CREATE POLICY "Public can view all reviews" ON match_reviews
    FOR SELECT USING (true);

-- Ensure insert policy exists (if it was accidentally dropped or needs refresh)
DROP POLICY IF EXISTS "Users can insert own reviews" ON match_reviews;
CREATE POLICY "Users can insert own reviews" ON match_reviews
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Ensure update policy exists
DROP POLICY IF EXISTS "Users can update own reviews" ON match_reviews;
CREATE POLICY "Users can update own reviews" ON match_reviews
    FOR UPDATE USING (auth.uid() = user_id);

-- Ensure delete policy exists
DROP POLICY IF EXISTS "Users can delete own reviews" ON match_reviews;
CREATE POLICY "Users can delete own reviews" ON match_reviews
    FOR DELETE USING (auth.uid() = user_id);

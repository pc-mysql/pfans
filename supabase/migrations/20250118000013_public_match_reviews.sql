-- Update policies for match_reviews to allow public read
DROP POLICY IF EXISTS "Users can view own reviews" ON match_reviews;
CREATE POLICY "Public can view all reviews" ON match_reviews
    FOR SELECT USING (true);

-- Update policies for match_rounds to allow public read
DROP POLICY IF EXISTS "Users can view own match rounds" ON match_rounds;
CREATE POLICY "Public can view all match rounds" ON match_rounds
    FOR SELECT USING (true);

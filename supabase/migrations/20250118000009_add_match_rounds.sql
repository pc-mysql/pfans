-- Create match_rounds table
CREATE TABLE match_rounds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    match_review_id UUID REFERENCES match_reviews(id) ON DELETE CASCADE NOT NULL,
    round_score VARCHAR(20) NOT NULL, -- e.g. "5-8"
    description TEXT,
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE match_rounds ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own match rounds" ON match_rounds
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM match_reviews
            WHERE match_reviews.id = match_rounds.match_review_id
            AND match_reviews.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert own match rounds" ON match_rounds
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM match_reviews
            WHERE match_reviews.id = match_rounds.match_review_id
            AND match_reviews.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update own match rounds" ON match_rounds
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM match_reviews
            WHERE match_reviews.id = match_rounds.match_review_id
            AND match_reviews.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete own match rounds" ON match_rounds
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM match_reviews
            WHERE match_reviews.id = match_rounds.match_review_id
            AND match_reviews.user_id = auth.uid()
        )
    );

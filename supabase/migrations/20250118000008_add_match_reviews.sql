-- Create match_reviews table
CREATE TABLE match_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    match_date DATE NOT NULL DEFAULT CURRENT_DATE,
    map_name TEXT NOT NULL,
    game_mode TEXT NOT NULL,
    agent_played TEXT,
    result TEXT CHECK (result IN ('Win', 'Loss', 'Draw')),
    kda TEXT,
    rank_score_change INTEGER,
    tags TEXT[],
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE match_reviews ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own reviews" ON match_reviews
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reviews" ON match_reviews
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews" ON match_reviews
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own reviews" ON match_reviews
    FOR DELETE USING (auth.uid() = user_id);

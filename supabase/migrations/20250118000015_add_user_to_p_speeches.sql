-- Add user_id column to p_speeches table
ALTER TABLE p_speeches ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.users(id) ON DELETE SET NULL;

-- Update existing records to have a default user if needed (optional, or leave null)
-- We'll leave them null for now as "anonymous" or "system"

-- Update insert policy to include user_id
DROP POLICY IF EXISTS "Authenticated users can create p_speeches" ON p_speeches;
CREATE POLICY "Authenticated users can create p_speeches" 
  ON p_speeches FOR INSERT 
  WITH CHECK (auth.role() = 'authenticated');

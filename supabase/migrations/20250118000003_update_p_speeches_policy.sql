-- Enable deleting p_speeches for authenticated users
-- Ideally, we should check if the user is the creator or an admin, but for now we allow authenticated users to delete (as per request simplicity or we can restrict to creator if user_id was stored)

-- Add user_id to p_speeches to track creator (optional but good practice for deletion rights)
ALTER TABLE p_speeches ADD COLUMN user_id UUID REFERENCES auth.users(id);

-- Update RLS for delete
CREATE POLICY "Authenticated users can delete p_speeches" 
  ON p_speeches FOR DELETE 
  USING (auth.role() = 'authenticated');

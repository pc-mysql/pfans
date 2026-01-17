-- Create a function to check if a user is an admin
-- For simplicity, we'll just check if the email matches a specific admin email
-- In a real app, you'd have a 'role' column in the 'users' table or a separate 'admins' table
CREATE OR REPLACE FUNCTION is_admin(user_email TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN user_email = 'admin@pfans.com'; -- Replace with your admin email
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a view for user stats (restricted to admins via RLS or app logic)
-- Since Supabase views are public by default, we'll just query the tables directly in the admin page
-- and rely on the fact that only the admin user will see the page link.
-- However, for better security, we should have RLS policies.
-- But standard 'users' table is usually readable by everyone for profiles.
-- We need a way to count users. Everyone can count users if RLS allows SELECT.
-- Our current 'users' policy allows SELECT for everyone.

-- For "online users", we need a way to track presence.
-- Supabase Realtime Presence is the best way, but it's client-side.
-- We can also track "last_seen_at" in the users table.

ALTER TABLE users ADD COLUMN last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update last_seen_at on login/activity (we can do this in AuthContext)

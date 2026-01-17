-- Update existing p_speeches to link to a default admin user if possible
-- Or link to the first available user as a fallback since we don't know the original creator
-- This is a one-time fix for existing data

DO $$
DECLARE
    admin_id UUID;
BEGIN
    -- Try to find the admin user 'pc' or 'admin@pfans.com'
    SELECT id INTO admin_id FROM public.users WHERE username = 'pc' OR email = 'admin@pfans.com' LIMIT 1;
    
    -- If not found, just pick the first user (likely the creator/admin in a small app)
    IF admin_id IS NULL THEN
        SELECT id INTO admin_id FROM public.users ORDER BY created_at ASC LIMIT 1;
    END IF;

    -- Update records that have NULL user_id
    IF admin_id IS NOT NULL THEN
        UPDATE public.p_speeches SET user_id = admin_id WHERE user_id IS NULL;
    END IF;
END $$;

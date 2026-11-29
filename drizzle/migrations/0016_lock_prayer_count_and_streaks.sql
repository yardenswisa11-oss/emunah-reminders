REVOKE INSERT, UPDATE ON public.user_streaks FROM authenticated, anon;
DROP POLICY IF EXISTS "Users insert own streak" ON public.user_streaks;
DROP POLICY IF EXISTS "Users update own streak" ON public.user_streaks;
REVOKE INSERT, UPDATE ON public.prayer_requests FROM authenticated, anon;
GRANT INSERT (user_id, name_for_prayer, category, note, is_active, expires_at) ON public.prayer_requests TO authenticated;
GRANT UPDATE (name_for_prayer, category, note, is_active) ON public.prayer_requests TO authenticated;
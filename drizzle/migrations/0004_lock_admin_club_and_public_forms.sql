-- 1. Admin role is no longer granted automatically by signup email (admin already exists).
DROP TRIGGER IF EXISTS on_auth_user_created_assign_admin ON auth.users;
CREATE OR REPLACE FUNCTION public.assign_admin_on_signup()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$ BEGIN RETURN NEW; END; $$;
COMMENT ON FUNCTION public.assign_admin_on_signup() IS 'DEPRECATED: admin roles are managed only in user_roles by admins';

-- 2. Helper: the signed-in user's confirmed email (null when not signed in or unconfirmed)
CREATE OR REPLACE FUNCTION public.current_verified_email()
 RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT lower(u.email::text) FROM auth.users u
  WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.current_verified_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_verified_email() TO authenticated, service_role;

-- 3. is_club_member: server may ask about any email; visitors only about their own confirmed email
CREATE OR REPLACE FUNCTION public.is_club_member(_email text)
 RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF _email IS NULL THEN RETURN false; END IF;
  IF coalesce(auth.role(), '') <> 'service_role'
     AND lower(trim(_email)) IS DISTINCT FROM public.current_verified_email() THEN
    RETURN false;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.newsletter_subscribers
    WHERE lower(email) = lower(trim(_email)) AND unsubscribed_at IS NULL
  );
END;
$$;
REVOKE ALL ON FUNCTION public.is_club_member(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_club_member(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.am_i_club_member()
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT COALESCE(EXISTS (
    SELECT 1 FROM public.newsletter_subscribers
    WHERE lower(email) = public.current_verified_email() AND unsubscribed_at IS NULL
  ), false);
$$;
REVOKE ALL ON FUNCTION public.am_i_club_member() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.am_i_club_member() TO authenticated, service_role;

-- 4. Joining the club only with your own confirmed email
CREATE OR REPLACE FUNCTION public.join_club(_email text, _source text DEFAULT 'checkout'::text)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE me text := public.current_verified_email();
BEGIN
  IF me IS NULL THEN
    RAISE EXCEPTION 'יש להתחבר לחשבון עם מייל מאומת כדי להצטרף למועדון';
  END IF;
  IF _email IS NOT NULL AND length(trim(_email)) > 0 AND lower(trim(_email)) <> me THEN
    RAISE EXCEPTION 'אפשר להצטרף למועדון רק עם המייל של החשבון שלך';
  END IF;
  INSERT INTO public.newsletter_subscribers (email, source)
  VALUES (me, left(coalesce(_source, 'checkout'), 40))
  ON CONFLICT (email) DO UPDATE
    SET unsubscribed_at = NULL, updated_at = now();
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.join_club(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.join_club(text, text) TO authenticated, service_role;

-- 5. Saved checkout details only for the signed-in member's own email
CREATE OR REPLACE FUNCTION public.get_club_member_checkout_details(_email text)
 RETURNS TABLE(customer_name text, customer_phone text, shipping_address jsonb)
 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
DECLARE me text := public.current_verified_email();
BEGIN
  IF me IS NULL OR _email IS NULL OR lower(trim(_email)) <> me THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.newsletter_subscribers s
                 WHERE lower(s.email) = me AND s.unsubscribed_at IS NULL) THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT
    (SELECT o.customer_name FROM public.orders o
      WHERE lower(o.customer_email) = me AND o.customer_name IS NOT NULL AND length(trim(o.customer_name)) > 0
      ORDER BY o.created_at DESC LIMIT 1),
    (SELECT o.customer_phone FROM public.orders o
      WHERE lower(o.customer_email) = me AND o.customer_phone IS NOT NULL AND length(trim(o.customer_phone)) > 0
      ORDER BY o.created_at DESC LIMIT 1),
    (SELECT o.shipping_address FROM public.orders o
      WHERE lower(o.customer_email) = me AND o.shipping_address IS NOT NULL
      ORDER BY o.created_at DESC LIMIT 1);
END;
$$;
REVOKE ALL ON FUNCTION public.get_club_member_checkout_details(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_club_member_checkout_details(text) TO authenticated, service_role;

-- 6. Newsletter sign-up goes only through the server function
DROP POLICY IF EXISTS "Anyone can subscribe to newsletter" ON public.newsletter_subscribers;

-- 7. Giveaway entries are not collected from the site
DROP POLICY IF EXISTS "Anyone can enter the giveaway" ON public.giveaway_entries;

-- 8. Install tracking: own user id only, bounded fields
DROP POLICY IF EXISTS "Anyone can insert install" ON public.pwa_installations;
CREATE POLICY "Visitors record their own install" ON public.pwa_installations
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND length(install_id) BETWEEN 8 AND 64
    AND (platform IS NULL OR length(platform) <= 40)
    AND (user_agent IS NULL OR length(user_agent) <= 500)
  );

-- 9. Feedback: own user id only, bounded fields, never pre-resolved
DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.feedback;
CREATE POLICY "Visitors submit feedback" ON public.feedback
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    (user_id IS NULL OR user_id = auth.uid())
    AND is_resolved = false
    AND length(message) BETWEEN 1 AND 2000
    AND (name IS NULL OR length(name) <= 200)
    AND (email IS NULL OR length(email) <= 255)
    AND (phone IS NULL OR length(phone) <= 40)
    AND (page_url IS NULL OR length(page_url) <= 500)
  );

-- 10. Pin lookup path on email queue helpers
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = pg_catalog, public;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = pg_catalog, public;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = pg_catalog, public;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = pg_catalog, public;
ALTER TABLE public.discount_codes ADD COLUMN club_owner_email text;
CREATE UNIQUE INDEX discount_codes_club_owner_unique ON public.discount_codes (club_owner_email) WHERE club_owner_email IS NOT NULL;
CREATE POLICY "Members read own coupon" ON public.discount_codes FOR SELECT TO authenticated USING (club_owner_email = public.current_verified_email() AND public.am_i_club_member());
GRANT SELECT ON public.discount_codes TO authenticated;
CREATE OR REPLACE FUNCTION public.ensure_my_club_coupon() RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE me text := public.current_verified_email(); coupon text;
BEGIN
 IF me IS NULL OR NOT public.am_i_club_member() THEN RAISE EXCEPTION 'Verified club member required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me, 1));
 SELECT code INTO coupon FROM public.discount_codes WHERE club_owner_email = me;
 IF coupon IS NULL THEN
  coupon := 'CLUB-' || upper(replace(gen_random_uuid()::text, '-', ''));
  INSERT INTO public.discount_codes(code, description, percent_off, first_order_only, club_owner_email) VALUES(coupon, 'קופון אישי לחברת מועדון', 10, true, me);
 END IF;
 RETURN coupon;
END;
$fn$;
REVOKE ALL ON FUNCTION public.ensure_my_club_coupon() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ensure_my_club_coupon() TO authenticated;
CREATE OR REPLACE FUNCTION public.guard_personal_club_coupon_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE owner_email text; verified_email text;
BEGIN
 IF NEW.discount_code = 'WELCOME10' THEN RAISE EXCEPTION 'יש להשתמש בקופון האישי מהמועדון'; END IF;
 SELECT club_owner_email INTO owner_email FROM public.discount_codes WHERE code = NEW.discount_code;
 IF owner_email IS NOT NULL THEN
  SELECT lower(email::text) INTO verified_email FROM auth.users WHERE id = NEW.user_id AND email_confirmed_at IS NOT NULL;
  IF verified_email IS DISTINCT FROM owner_email OR lower(NEW.customer_email) IS DISTINCT FROM owner_email OR NOT EXISTS(SELECT 1 FROM public.newsletter_subscribers WHERE email=owner_email AND unsubscribed_at IS NULL) THEN
   RAISE EXCEPTION 'הקופון האישי שייך לחברת מועדון אחרת';
  END IF;
 END IF;
 RETURN NEW;
END;
$fn$;
CREATE TRIGGER orders_guard_personal_club_coupon BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.guard_personal_club_coupon_order();
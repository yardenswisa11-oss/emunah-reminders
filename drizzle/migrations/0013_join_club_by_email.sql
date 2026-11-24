CREATE OR REPLACE FUNCTION public.join_club_by_email(_email text, _mailing_consent boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me text := lower(trim(_email)); existing public.newsletter_subscribers%ROWTYPE; already_member boolean; coupon text;
BEGIN
 IF me IS NULL OR me !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(me) > 255 THEN RAISE EXCEPTION 'INVALID_EMAIL'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me, 0));
 SELECT * INTO existing FROM public.newsletter_subscribers WHERE email = me;
 already_member := FOUND AND existing.unsubscribed_at IS NULL;
 IF NOT already_member THEN
  IF _mailing_consent IS DISTINCT FROM TRUE THEN RAISE EXCEPTION 'CLUB_MAILING_CONSENT_REQUIRED'; END IF;
  INSERT INTO public.newsletter_subscribers(email, source, club_mailing_consent_at, club_mailing_consent_version)
  VALUES(me, 'shop-email', now(), 'club-mailing-v1')
  ON CONFLICT(email) DO UPDATE SET unsubscribed_at = NULL, updated_at = now(), club_mailing_consent_at = now(), club_mailing_consent_version = 'club-mailing-v1';
 END IF;
 SELECT code INTO coupon FROM public.discount_codes WHERE club_owner_email = me;
 IF coupon IS NULL THEN
  coupon := 'CLUB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  INSERT INTO public.discount_codes(code, description, percent_off, first_order_only, club_owner_email) VALUES(coupon, 'קופון אישי לחברת מועדון', 10, true, me);
 END IF;
 SELECT * INTO existing FROM public.newsletter_subscribers WHERE email = me;
 RETURN jsonb_build_object('id',existing.id,'alreadyMember',already_member,'mailingConsent',existing.club_mailing_consent_at IS NOT NULL,'welcomeSent',existing.welcome_sent_at IS NOT NULL,'coupon',coupon);
END; $$;
REVOKE ALL ON FUNCTION public.join_club_by_email(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_club_by_email(text, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.guard_personal_club_coupon_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner_email text;
BEGIN
 IF NEW.discount_code = 'WELCOME10' THEN RAISE EXCEPTION 'יש להשתמש בקופון האישי מהמועדון'; END IF;
 SELECT club_owner_email INTO owner_email FROM public.discount_codes WHERE code = NEW.discount_code;
 IF owner_email IS NOT NULL THEN
  IF lower(trim(NEW.customer_email)) IS DISTINCT FROM owner_email OR NOT EXISTS(SELECT 1 FROM public.newsletter_subscribers WHERE email=owner_email AND unsubscribed_at IS NULL) THEN
   RAISE EXCEPTION 'הקופון האישי שייך לחברת מועדון אחרת';
  END IF;
 END IF;
 RETURN NEW;
END; $$;
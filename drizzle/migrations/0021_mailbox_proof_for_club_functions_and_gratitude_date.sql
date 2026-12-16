CREATE OR REPLACE FUNCTION public.has_mailbox_code_proof()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(auth.jwt()->'amr') = 'array' THEN auth.jwt()->'amr' ELSE '[]'::jsonb END
    ) AS methods(value) WHERE methods.value->>'method' = 'otp'
  );
$function$;
REVOKE EXECUTE ON FUNCTION public.has_mailbox_code_proof() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_mailbox_code_proof() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.register_verified_club(_mailing_consent boolean DEFAULT NULL::boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE me text := public.current_verified_email(); existing public.newsletter_subscribers%ROWTYPE; already_member boolean;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Verified account required'; END IF;
 -- A confirmed address alone is not ownership: the session must come from a code sent to the mailbox.
 IF NOT public.has_mailbox_code_proof() THEN RAISE EXCEPTION 'CLUB_EMAIL_CODE_REQUIRED'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me, 0));
 SELECT * INTO existing FROM public.newsletter_subscribers WHERE email = me;
 already_member := FOUND AND existing.unsubscribed_at IS NULL;
 IF NOT already_member AND _mailing_consent IS DISTINCT FROM TRUE THEN
  RAISE EXCEPTION 'CLUB_MAILING_CONSENT_REQUIRED';
 END IF;
 IF NOT already_member THEN
  INSERT INTO public.newsletter_subscribers(email, source, club_mailing_consent_at, club_mailing_consent_version)
  VALUES(me, 'shop-email', now(), 'club-mailing-v1')
  ON CONFLICT(email) DO UPDATE SET unsubscribed_at = NULL, updated_at = now(), club_mailing_consent_at = EXCLUDED.club_mailing_consent_at, club_mailing_consent_version = EXCLUDED.club_mailing_consent_version;
 ELSIF _mailing_consent IS TRUE AND existing.club_mailing_consent_at IS NULL THEN
  UPDATE public.newsletter_subscribers SET club_mailing_consent_at = now(), club_mailing_consent_version = 'club-mailing-v1', updated_at = now() WHERE email = me;
 END IF;
 SELECT * INTO existing FROM public.newsletter_subscribers WHERE email = me;
 RETURN jsonb_build_object('id',existing.id,'alreadyMember',already_member,'mailingConsent',existing.club_mailing_consent_at IS NOT NULL,'welcomeSent',existing.welcome_sent_at IS NOT NULL);
END;
$function$;

CREATE OR REPLACE FUNCTION public.ensure_my_club_coupon()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE me text := public.current_verified_email(); coupon text;
BEGIN
 IF me IS NULL OR NOT public.am_i_club_member() THEN RAISE EXCEPTION 'Verified club member required'; END IF;
 IF NOT public.has_mailbox_code_proof() THEN RAISE EXCEPTION 'CLUB_EMAIL_CODE_REQUIRED'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me, 1));
 SELECT code INTO coupon FROM public.discount_codes WHERE club_owner_email = me;
 IF coupon IS NULL THEN
  coupon := 'CLUB-' || upper(replace(gen_random_uuid()::text, '-', ''));
  INSERT INTO public.discount_codes(code, description, percent_off, first_order_only, club_owner_email) VALUES(coupon, 'קופון אישי לחברת מועדון', 10, true, me);
 END IF;
 RETURN coupon;
END;
$function$;

CREATE OR REPLACE FUNCTION public.check_gratitude_daily_limit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  cnt INTEGER;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- The day and the owner of an entry never change after it is written.
    NEW.entry_date := OLD.entry_date;
    NEW.user_id := OLD.user_id;
    RETURN NEW;
  END IF;
  -- The day is always today; a caller-chosen date would spread entries past the daily cap.
  NEW.entry_date := (now() AT TIME ZONE 'Asia/Jerusalem')::date;
  SELECT COUNT(*) INTO cnt
  FROM public.gratitude_entries
  WHERE user_id = NEW.user_id AND entry_date = NEW.entry_date;
  IF cnt >= 3 THEN
    RAISE EXCEPTION 'הגעת למקסימום של 3 רישומי הכרת הטוב היום';
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.check_gratitude_daily_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS gratitude_lock_entry_day ON public.gratitude_entries;
CREATE TRIGGER gratitude_lock_entry_day BEFORE UPDATE ON public.gratitude_entries
FOR EACH ROW EXECUTE FUNCTION public.check_gratitude_daily_limit();
CREATE OR REPLACE FUNCTION public.register_verified_club(_mailing_consent boolean DEFAULT NULL::boolean)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE me text := public.current_verified_email(); existing public.newsletter_subscribers%ROWTYPE; already_member boolean;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Verified account required'; END IF;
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
CREATE OR REPLACE FUNCTION public.join_club(_email text, _source text DEFAULT 'checkout'::text)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE me text := public.current_verified_email();
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Verified account required'; END IF;
 IF _email IS NOT NULL AND length(trim(_email)) > 0 AND lower(trim(_email)) <> me THEN
  RAISE EXCEPTION 'אפשר להצטרף למועדון רק עם המייל של החשבון שלך';
 END IF;
 PERFORM public.register_verified_club(NULL);
 RETURN true;
END;
$function$;
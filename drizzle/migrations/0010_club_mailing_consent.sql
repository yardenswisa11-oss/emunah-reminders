ALTER TABLE public.newsletter_subscribers ADD COLUMN IF NOT EXISTS club_mailing_consent_at timestamptz, ADD COLUMN IF NOT EXISTS club_mailing_consent_version text;
CREATE OR REPLACE FUNCTION public.register_verified_club(_mailing_consent boolean DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
DECLARE me text := public.current_verified_email(); existing public.newsletter_subscribers%ROWTYPE; already_member boolean;
BEGIN
 IF me IS NULL THEN RAISE EXCEPTION 'Verified account required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me, 0));
 SELECT * INTO existing FROM public.newsletter_subscribers WHERE email = me;
 already_member := FOUND AND existing.unsubscribed_at IS NULL;
 IF NOT already_member THEN
  INSERT INTO public.newsletter_subscribers(email, source, club_mailing_consent_at, club_mailing_consent_version)
  VALUES(me, 'shop-email', CASE WHEN _mailing_consent IS TRUE THEN now() ELSE NULL END, CASE WHEN _mailing_consent IS TRUE THEN 'club-mailing-v1' ELSE NULL END)
  ON CONFLICT(email) DO UPDATE SET unsubscribed_at = NULL, updated_at = now(), club_mailing_consent_at = EXCLUDED.club_mailing_consent_at, club_mailing_consent_version = EXCLUDED.club_mailing_consent_version;
 ELSIF _mailing_consent IS TRUE AND existing.club_mailing_consent_at IS NULL THEN
  UPDATE public.newsletter_subscribers SET club_mailing_consent_at = now(), club_mailing_consent_version = 'club-mailing-v1', updated_at = now() WHERE email = me;
 END IF;
 SELECT * INTO existing FROM public.newsletter_subscribers WHERE email = me;
 RETURN jsonb_build_object('id',existing.id,'alreadyMember',already_member,'mailingConsent',existing.club_mailing_consent_at IS NOT NULL,'welcomeSent',existing.welcome_sent_at IS NOT NULL);
END;
$fn$;
REVOKE ALL ON FUNCTION public.register_verified_club(boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_verified_club(boolean) TO authenticated, service_role;
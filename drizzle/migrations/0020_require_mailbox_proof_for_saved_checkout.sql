CREATE OR REPLACE FUNCTION public.get_club_member_checkout_details(_email text)
RETURNS TABLE(customer_name text, customer_phone text, shipping_address jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE me text := public.current_verified_email();
BEGIN
  IF me IS NULL OR _email IS NULL OR lower(trim(_email)) <> me THEN RETURN; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(auth.jwt()->'amr') = 'array' THEN auth.jwt()->'amr' ELSE '[]'::jsonb END
    ) AS methods(value) WHERE methods.value->>'method' = 'otp'
  ) THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.newsletter_subscribers s
                 WHERE lower(s.email) = me AND s.unsubscribed_at IS NULL) THEN RETURN; END IF;
  RETURN QUERY SELECT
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
$function$;
REVOKE ALL ON FUNCTION public.get_club_member_checkout_details(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_club_member_checkout_details(text) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.get_club_member_checkout_details(_email text)
 RETURNS TABLE(customer_name text, customer_phone text, shipping_address jsonb)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF _email IS NULL OR length(trim(_email)) = 0 THEN
    RETURN;
  END IF;
  IF NOT public.is_club_member(_email) THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT
    (SELECT o.customer_name  FROM public.orders o
      WHERE lower(o.customer_email) = lower(trim(_email))
        AND o.customer_name IS NOT NULL AND length(trim(o.customer_name)) > 0
      ORDER BY o.created_at DESC LIMIT 1) AS customer_name,
    (SELECT o.customer_phone FROM public.orders o
      WHERE lower(o.customer_email) = lower(trim(_email))
        AND o.customer_phone IS NOT NULL AND length(trim(o.customer_phone)) > 0
      ORDER BY o.created_at DESC LIMIT 1) AS customer_phone,
    (SELECT o.shipping_address FROM public.orders o
      WHERE lower(o.customer_email) = lower(trim(_email))
        AND o.shipping_address IS NOT NULL
      ORDER BY o.created_at DESC LIMIT 1) AS shipping_address;
END;
$function$;
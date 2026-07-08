
CREATE OR REPLACE FUNCTION public.get_club_member_checkout_details(_email text)
RETURNS TABLE(customer_name text, customer_phone text, shipping_address jsonb)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _email IS NULL OR length(trim(_email)) = 0 THEN
    RETURN;
  END IF;
  IF NOT public.is_club_member(_email) THEN
    RETURN;
  END IF;
  RETURN QUERY
  SELECT o.customer_name, o.customer_phone, o.shipping_address
  FROM public.orders o
  WHERE lower(o.customer_email) = lower(trim(_email))
  ORDER BY o.created_at DESC
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_member_checkout_details(text) TO anon, authenticated;

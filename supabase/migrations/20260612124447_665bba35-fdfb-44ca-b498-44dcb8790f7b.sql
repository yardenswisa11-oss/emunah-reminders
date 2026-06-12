
-- Allow guests and authenticated users to create their own orders
CREATE POLICY "Anyone can create orders"
ON public.orders FOR INSERT
TO anon, authenticated
WITH CHECK (
  (user_id IS NULL) OR (user_id = auth.uid())
);

CREATE POLICY "Anyone can add items to their order"
ON public.order_items FOR INSERT
TO anon, authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
      AND ((o.user_id IS NULL) OR (o.user_id = auth.uid()))
  )
);

GRANT INSERT ON public.orders TO anon, authenticated;
GRANT INSERT ON public.order_items TO anon, authenticated;

-- Club membership helpers
CREATE OR REPLACE FUNCTION public.is_club_member(_email text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.newsletter_subscribers
    WHERE lower(email) = lower(_email)
      AND unsubscribed_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.join_club(_email text, _source text DEFAULT 'checkout')
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _email IS NULL OR length(trim(_email)) = 0 THEN
    RAISE EXCEPTION 'Email required';
  END IF;
  INSERT INTO public.newsletter_subscribers (email, source)
  VALUES (lower(trim(_email)), _source)
  ON CONFLICT (email) DO UPDATE
    SET unsubscribed_at = NULL,
        updated_at = now();
  RETURN true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.is_club_member(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_club(text, text) TO anon, authenticated;

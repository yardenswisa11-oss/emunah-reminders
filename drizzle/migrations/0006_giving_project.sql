CREATE TABLE public.giving_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grant_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Jerusalem')::date),
  scarves_count integer NOT NULL DEFAULT 1 CHECK (scarves_count >= 0 AND scarves_count <= 1000),
  amount_spent numeric NOT NULL DEFAULT 0 CHECK (amount_spent >= 0 AND amount_spent <= 1000000),
  note text CHECK (note IS NULL OR length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.giving_grants TO authenticated;
GRANT ALL ON public.giving_grants TO service_role;

ALTER TABLE public.giving_grants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage giving grants" ON public.giving_grants
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER giving_grants_updated_at
  BEFORE UPDATE ON public.giving_grants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Admin-only summary. Counts scarves (not volumizers) in orders that are
-- actually paid and not cancelled; failed/refunded/pending orders never count.
CREATE OR REPLACE FUNCTION public.giving_stats()
RETURNS TABLE(scarves_sold bigint, paid_orders bigint, amount_raised numeric, amount_spent numeric, scarves_granted bigint, grants_count bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE per_scarf constant numeric := 5;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  RETURN QUERY
  WITH sold AS (
    SELECT COALESCE(SUM(i.quantity), 0)::bigint AS qty,
           COUNT(DISTINCT o.id)::bigint AS orders
    FROM public.orders o
    JOIN public.order_items i ON i.order_id = o.id
    LEFT JOIN public.products p ON p.id = i.product_id
    WHERE o.payment_status = 'paid'
      AND o.fulfillment_status <> 'cancelled'
      AND NOT ('נפחים' = ANY(COALESCE(p.product_type, '{}'::text[])))
  ), used AS (
    SELECT COALESCE(SUM(g.amount_spent), 0)::numeric AS spent,
           COALESCE(SUM(g.scarves_count), 0)::bigint AS granted,
           COUNT(*)::bigint AS n
    FROM public.giving_grants g
  )
  SELECT sold.qty, sold.orders, sold.qty * per_scarf, used.spent, used.granted, used.n
  FROM sold, used;
END;
$$;

REVOKE ALL ON FUNCTION public.giving_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.giving_stats() TO authenticated;
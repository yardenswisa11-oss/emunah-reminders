ALTER TABLE public.giving_grants
  ADD COLUMN brides_count integer NOT NULL DEFAULT 1 CHECK (brides_count >= 0 AND brides_count <= 1000);

-- Public: only the total number of brides helped, nothing else.
CREATE OR REPLACE FUNCTION public.giving_brides_total()
RETURNS bigint
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT COALESCE(SUM(brides_count), 0)::bigint FROM public.giving_grants;
$$;

REVOKE ALL ON FUNCTION public.giving_brides_total() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.giving_brides_total() TO anon, authenticated;

DROP FUNCTION public.giving_stats();
CREATE FUNCTION public.giving_stats()
RETURNS TABLE(scarves_sold bigint, paid_orders bigint, amount_raised numeric, amount_spent numeric, scarves_granted bigint, grants_count bigint, brides_count bigint)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE per_item constant numeric := 5;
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
    WHERE o.payment_status = 'paid'
      AND o.fulfillment_status <> 'cancelled'
  ), used AS (
    SELECT COALESCE(SUM(g.amount_spent), 0)::numeric AS spent,
           COALESCE(SUM(g.scarves_count), 0)::bigint AS granted,
           COUNT(*)::bigint AS n,
           COALESCE(SUM(g.brides_count), 0)::bigint AS brides
    FROM public.giving_grants g
  )
  SELECT sold.qty, sold.orders, sold.qty * per_item, used.spent, used.granted, used.n, used.brides
  FROM sold, used;
END;
$$;

REVOKE ALL ON FUNCTION public.giving_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.giving_stats() TO authenticated;
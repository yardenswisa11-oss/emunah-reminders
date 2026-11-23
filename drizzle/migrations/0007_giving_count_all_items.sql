CREATE OR REPLACE FUNCTION public.giving_stats()
RETURNS TABLE(scarves_sold bigint, paid_orders bigint, amount_raised numeric, amount_spent numeric, scarves_granted bigint, grants_count bigint)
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
           COUNT(*)::bigint AS n
    FROM public.giving_grants g
  )
  SELECT sold.qty, sold.orders, sold.qty * per_item, used.spent, used.granted, used.n
  FROM sold, used;
END;
$$;

REVOKE ALL ON FUNCTION public.giving_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.giving_stats() TO authenticated;
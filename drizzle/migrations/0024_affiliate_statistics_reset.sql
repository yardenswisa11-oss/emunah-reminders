ALTER TABLE public.affiliates ADD COLUMN stats_reset_at timestamptz;
CREATE OR REPLACE FUNCTION public.reset_affiliate_stats(_affiliate_id uuid)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _reset_at timestamptz := clock_timestamp();
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(), 'admin'), false) THEN RAISE EXCEPTION 'forbidden'; END IF;
 UPDATE public.affiliates SET stats_reset_at = _reset_at WHERE id = _affiliate_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'affiliate_not_found'; END IF;
 RETURN _reset_at;
END $$;
REVOKE ALL ON FUNCTION public.reset_affiliate_stats(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_affiliate_stats(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.affiliate_stats()
RETURNS TABLE(affiliate_id uuid, visits bigint, unique_visitors bigint, add_to_carts bigint, purchases bigint, revenue numeric, cancelled_orders bigint, pending_orders bigint, commission numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT coalesce(public.has_role(auth.uid(),'admin'), false) THEN RAISE EXCEPTION 'forbidden'; END IF;
 RETURN QUERY
 SELECT a.id,
 (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at)),
 (SELECT count(DISTINCT e.visitor_id) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at)),
 (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='add_to_cart' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at)),
 (SELECT count(DISTINCT o.id) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
 (SELECT coalesce(sum(o.total),0) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
 (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND (o.payment_status IN ('refunded','failed') OR o.fulfillment_status='cancelled') AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
 (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='pending' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
 round((SELECT coalesce(sum(o.total-o.shipping),0) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)) * a.commission_percent/100,2)
 FROM affiliates a;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_stats() TO authenticated;
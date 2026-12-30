CREATE OR REPLACE FUNCTION public.affiliate_period_start(_period text)
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _period = 'today' THEN (((now() AT TIME ZONE 'Asia/Jerusalem')::date)::timestamp AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period = 'yesterday' THEN ((((now() AT TIME ZONE 'Asia/Jerusalem')::date - 1)::timestamp) AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period = '7d' THEN ((((now() AT TIME ZONE 'Asia/Jerusalem')::date - 6)::timestamp) AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period = '30d' THEN ((((now() AT TIME ZONE 'Asia/Jerusalem')::date - 29)::timestamp) AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period = '90d' THEN ((((now() AT TIME ZONE 'Asia/Jerusalem')::date - 89)::timestamp) AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period ~ '^custom:[0-9]{4}-[0-9]{2}-[0-9]{2}:[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      THEN ((split_part(_period, ':', 2)::date)::timestamp AT TIME ZONE 'Asia/Jerusalem')
    ELSE NULL
  END
$$;
REVOKE ALL ON FUNCTION public.affiliate_period_start(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_period_start(text) TO authenticated;

CREATE FUNCTION public.affiliate_period_end(_period text)
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT CASE
    WHEN _period = 'all' THEN NULL
    WHEN _period = 'yesterday' THEN (((now() AT TIME ZONE 'Asia/Jerusalem')::date)::timestamp AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period IN ('today', '7d', '30d', '90d') THEN ((((now() AT TIME ZONE 'Asia/Jerusalem')::date + 1)::timestamp) AT TIME ZONE 'Asia/Jerusalem')
    WHEN _period ~ '^custom:[0-9]{4}-[0-9]{2}-[0-9]{2}:[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      THEN (((split_part(_period, ':', 3)::date + 1)::timestamp) AT TIME ZONE 'Asia/Jerusalem')
    ELSE NULL
  END
$$;
REVOKE ALL ON FUNCTION public.affiliate_period_end(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_period_end(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.affiliate_stats(_period text DEFAULT 'all')
RETURNS TABLE(affiliate_id uuid, visits bigint, unique_visitors bigint, add_to_carts bigint, purchases bigint, revenue numeric, cancelled_orders bigint, pending_orders bigint, commission numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  period_start timestamptz;
  period_end timestamptz;
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'), false) THEN RAISE EXCEPTION 'forbidden'; END IF;
  _period := coalesce(_period, 'all');
  IF _period NOT IN ('all', 'today', 'yesterday', '7d', '30d', '90d')
     AND _period !~ '^custom:[0-9]{4}-[0-9]{2}-[0-9]{2}:[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
    RAISE EXCEPTION 'invalid_period';
  END IF;
  IF _period LIKE 'custom:%' AND split_part(_period, ':', 2)::date > split_part(_period, ':', 3)::date THEN
    RAISE EXCEPTION 'invalid_period';
  END IF;
  period_start := public.affiliate_period_start(_period);
  period_end := public.affiliate_period_end(_period);
  RETURN QUERY
  SELECT a.id,
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at) AND (period_start IS NULL OR e.created_at >= period_start) AND (period_end IS NULL OR e.created_at < period_end)),
    (SELECT count(DISTINCT e.visitor_id) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at) AND (period_start IS NULL OR e.created_at >= period_start) AND (period_end IS NULL OR e.created_at < period_end)),
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='add_to_cart' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at) AND (period_start IS NULL OR e.created_at >= period_start) AND (period_end IS NULL OR e.created_at < period_end)),
    (SELECT count(DISTINCT o.id) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    (SELECT coalesce(sum(o.total),0) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND (o.payment_status IN ('refunded','failed') OR o.fulfillment_status='cancelled') AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='pending' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    round((SELECT coalesce(sum(o.total-o.shipping),0) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)) * a.commission_percent/100,2)
  FROM affiliates a;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_stats(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_stats(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.affiliate_campaign_stats(_period text DEFAULT 'all')
RETURNS TABLE(affiliate_id uuid, campaign text, visits bigint, unique_visitors bigint, add_to_carts bigint, purchases bigint, revenue numeric, cancelled_orders bigint, pending_orders bigint, commission numeric)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  period_start timestamptz;
  period_end timestamptz;
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'), false) THEN RAISE EXCEPTION 'forbidden'; END IF;
  _period := coalesce(_period, 'all');
  IF _period NOT IN ('all', 'today', 'yesterday', '7d', '30d', '90d')
     AND _period !~ '^custom:[0-9]{4}-[0-9]{2}-[0-9]{2}:[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN
    RAISE EXCEPTION 'invalid_period';
  END IF;
  IF _period LIKE 'custom:%' AND split_part(_period, ':', 2)::date > split_part(_period, ':', 3)::date THEN
    RAISE EXCEPTION 'invalid_period';
  END IF;
  period_start := public.affiliate_period_start(_period);
  period_end := public.affiliate_period_end(_period);
  RETURN QUERY
  SELECT a.id, c.campaign,
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.campaign=c.campaign AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at) AND (period_start IS NULL OR e.created_at >= period_start) AND (period_end IS NULL OR e.created_at < period_end)),
    (SELECT count(DISTINCT e.visitor_id) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.campaign=c.campaign AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at) AND (period_start IS NULL OR e.created_at >= period_start) AND (period_end IS NULL OR e.created_at < period_end)),
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.campaign=c.campaign AND e.event_type='add_to_cart' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at) AND (period_start IS NULL OR e.created_at >= period_start) AND (period_end IS NULL OR e.created_at < period_end)),
    (SELECT count(DISTINCT o.id) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    (SELECT coalesce(sum(o.total),0) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND (o.payment_status IN ('refunded','failed') OR o.fulfillment_status='cancelled') AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='pending' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)),
    round((SELECT coalesce(sum(o.total-o.shipping),0) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at) AND (period_start IS NULL OR o.created_at >= period_start) AND (period_end IS NULL OR o.created_at < period_end)) * a.commission_percent/100,2)
  FROM affiliates a
  CROSS JOIN (VALUES ('scarves'::text), ('volume'::text), ('daily'::text)) AS c(campaign);
END $function$;
REVOKE ALL ON FUNCTION public.affiliate_campaign_stats(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_campaign_stats(text) TO authenticated;
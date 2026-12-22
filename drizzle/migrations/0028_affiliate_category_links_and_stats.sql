ALTER TABLE public.affiliate_events ADD COLUMN campaign text;
ALTER TABLE public.orders ADD COLUMN affiliate_campaign text;

CREATE INDEX affiliate_events_campaign_idx ON public.affiliate_events(affiliate_id, campaign, event_type);
CREATE INDEX orders_affiliate_campaign_idx ON public.orders(affiliate_id, affiliate_campaign);

DROP FUNCTION public.track_affiliate_event(text, text, text);
CREATE FUNCTION public.track_affiliate_event(_slug text, _event text, _visitor text, _campaign text DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _id uuid;
BEGIN
  IF _event NOT IN ('visit','add_to_cart') THEN RETURN false; END IF;
  SELECT id INTO _id FROM affiliates WHERE slug = lower(_slug) AND active;
  IF _id IS NULL THEN RETURN false; END IF;
  IF _visitor IS NOT NULL AND length(_visitor) > 64 THEN _visitor := NULL; END IF;
  _campaign := lower(trim(_campaign));
  IF _campaign IS NULL OR _campaign !~ '^[a-z0-9-]{2,40}$' THEN _campaign := NULL; END IF;
  INSERT INTO affiliate_events(affiliate_id, event_type, visitor_id, campaign)
  VALUES (_id, _event, _visitor, _campaign);
  RETURN true;
END $function$;
REVOKE ALL ON FUNCTION public.track_affiliate_event(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_affiliate_event(text,text,text,text) TO anon, authenticated;

CREATE FUNCTION public.affiliate_campaign_stats()
RETURNS TABLE(affiliate_id uuid, campaign text, visits bigint, unique_visitors bigint, add_to_carts bigint, purchases bigint, revenue numeric, cancelled_orders bigint, pending_orders bigint, commission numeric)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT coalesce(public.has_role(auth.uid(),'admin'), false) THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
  SELECT a.id, c.campaign,
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.campaign=c.campaign AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at)),
    (SELECT count(DISTINCT e.visitor_id) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.campaign=c.campaign AND e.event_type='visit' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at)),
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.campaign=c.campaign AND e.event_type='add_to_cart' AND (a.stats_reset_at IS NULL OR e.created_at >= a.stats_reset_at)),
    (SELECT count(DISTINCT o.id) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
    (SELECT coalesce(sum(o.total),0) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND (o.payment_status IN ('refunded','failed') OR o.fulfillment_status='cancelled') AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='pending' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)),
    round((SELECT coalesce(sum(o.total-o.shipping),0) FROM orders o WHERE o.affiliate_id=a.id AND o.affiliate_campaign=c.campaign AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled' AND (a.stats_reset_at IS NULL OR o.created_at >= a.stats_reset_at)) * a.commission_percent/100,2)
  FROM affiliates a
  CROSS JOIN (VALUES ('scarves'::text), ('volume'::text), ('daily'::text)) AS c(campaign);
END $function$;
REVOKE ALL ON FUNCTION public.affiliate_campaign_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_campaign_stats() TO authenticated;
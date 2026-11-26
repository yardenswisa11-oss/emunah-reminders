CREATE TABLE public.affiliates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,40}$'),
  channel text NOT NULL DEFAULT 'influencer' CHECK (channel IN ('influencer','facebook','instagram','google','other')),
  commission_percent numeric NOT NULL DEFAULT 0 CHECK (commission_percent >= 0 AND commission_percent <= 100),
  active boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.affiliates TO authenticated;
GRANT ALL ON public.affiliates TO service_role;
ALTER TABLE public.affiliates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage affiliates" ON public.affiliates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER affiliates_updated BEFORE UPDATE ON public.affiliates FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.affiliate_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  affiliate_id uuid NOT NULL REFERENCES public.affiliates(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('visit','add_to_cart')),
  visitor_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX affiliate_events_aff_idx ON public.affiliate_events(affiliate_id, event_type);
GRANT SELECT ON public.affiliate_events TO authenticated;
GRANT ALL ON public.affiliate_events TO service_role;
ALTER TABLE public.affiliate_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read affiliate events" ON public.affiliate_events FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.orders ADD COLUMN affiliate_id uuid REFERENCES public.affiliates(id) ON DELETE SET NULL;
CREATE INDEX orders_affiliate_idx ON public.orders(affiliate_id);

CREATE OR REPLACE FUNCTION public.track_affiliate_event(_slug text, _event text, _visitor text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF _event NOT IN ('visit','add_to_cart') THEN RETURN false; END IF;
  SELECT id INTO _id FROM affiliates WHERE slug = lower(_slug) AND active;
  IF _id IS NULL THEN RETURN false; END IF;
  IF _visitor IS NOT NULL AND length(_visitor) > 64 THEN _visitor := NULL; END IF;
  -- one add-to-cart / visit per visitor per affiliate per 30 minutes
  IF _visitor IS NOT NULL AND EXISTS (SELECT 1 FROM affiliate_events WHERE affiliate_id=_id AND event_type=_event
     AND visitor_id=_visitor AND created_at > now() - interval '30 minutes') THEN RETURN true; END IF;
  INSERT INTO affiliate_events(affiliate_id, event_type, visitor_id) VALUES (_id, _event, _visitor);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.track_affiliate_event(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_affiliate_event(text,text,text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.affiliate_stats()
RETURNS TABLE(affiliate_id uuid, visits bigint, unique_visitors bigint, add_to_carts bigint, purchases bigint,
  revenue numeric, cancelled_orders bigint, pending_orders bigint, commission numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  RETURN QUERY
  SELECT a.id,
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='visit'),
    (SELECT count(DISTINCT e.visitor_id) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='visit'),
    (SELECT count(*) FROM affiliate_events e WHERE e.affiliate_id=a.id AND e.event_type='add_to_cart'),
    (SELECT count(DISTINCT o.id) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled'),
    (SELECT coalesce(sum(o.total),0) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled'),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND (o.payment_status IN ('refunded','failed') OR o.fulfillment_status='cancelled')),
    (SELECT count(*) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='pending' AND o.fulfillment_status<>'cancelled'),
    round((SELECT coalesce(sum(o.total - o.shipping),0) FROM orders o WHERE o.affiliate_id=a.id AND o.payment_status='paid' AND o.fulfillment_status<>'cancelled') * a.commission_percent / 100, 2)
  FROM affiliates a;
END $$;
REVOKE ALL ON FUNCTION public.affiliate_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.affiliate_stats() TO authenticated;

INSERT INTO public.affiliates(name, slug, channel) VALUES
 ('פייסבוק ממומן','facebook-ads','facebook'),
 ('אינסטגרם ממומן','instagram-ads','instagram'),
 ('גוגל ממומן','google-ads','google');
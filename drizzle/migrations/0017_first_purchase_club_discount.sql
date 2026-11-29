ALTER TABLE public.orders ADD COLUMN club_discount_amount numeric NOT NULL DEFAULT 0;
CREATE INDEX orders_customer_email_normalized_idx ON public.orders (lower(trim(customer_email)));

CREATE OR REPLACE FUNCTION public.first_purchase_club_eligible(_email text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
 SELECT public.is_club_member(lower(trim(_email)))
 AND NOT EXISTS (
   SELECT 1 FROM public.orders o
   WHERE lower(trim(o.customer_email)) = lower(trim(_email))
     AND o.payment_status NOT IN ('failed', 'refunded')
     AND o.fulfillment_status <> 'cancelled'
 );
$$;
REVOKE ALL ON FUNCTION public.first_purchase_club_eligible(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.first_purchase_club_eligible(text) TO service_role;

CREATE OR REPLACE FUNCTION public.guard_first_purchase_club_discount()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE me text := lower(trim(NEW.customer_email)); needs_check boolean := false;
BEGIN
 IF NEW.club_discount_amount < 0 THEN RAISE EXCEPTION 'INVALID_CLUB_DISCOUNT' USING ERRCODE = '23514'; END IF;
 IF NEW.club_discount_amount = 0 OR NEW.payment_status IN ('failed', 'refunded') OR NEW.fulfillment_status = 'cancelled' THEN RETURN NEW; END IF;
 IF TG_OP = 'INSERT' THEN
   needs_check := true;
 ELSE
   needs_check := NEW.customer_email IS DISTINCT FROM OLD.customer_email
     OR NEW.club_discount_amount IS DISTINCT FROM OLD.club_discount_amount
     OR OLD.payment_status IN ('failed', 'refunded') OR OLD.fulfillment_status = 'cancelled';
 END IF;
 IF NOT needs_check THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(me, 72510));
 IF NOT EXISTS (SELECT 1 FROM public.newsletter_subscribers s WHERE lower(trim(s.email)) = me AND s.unsubscribed_at IS NULL)
 OR EXISTS (SELECT 1 FROM public.orders o WHERE lower(trim(o.customer_email)) = me AND o.id <> NEW.id
   AND o.payment_status NOT IN ('failed', 'refunded') AND o.fulfillment_status <> 'cancelled') THEN
   RAISE EXCEPTION 'CLUB_FIRST_PURCHASE_ONLY' USING ERRCODE = '23514';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_first_purchase_club_discount() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guard_first_purchase_club_discount() TO service_role;
CREATE TRIGGER orders_guard_first_purchase_club_discount BEFORE INSERT OR UPDATE OF customer_email, club_discount_amount, payment_status, fulfillment_status ON public.orders FOR EACH ROW EXECUTE FUNCTION public.guard_first_purchase_club_discount();

CREATE TABLE public.club_discount_request_limits (
 bucket text PRIMARY KEY,
 window_start timestamptz NOT NULL DEFAULT now(),
 requests integer NOT NULL DEFAULT 1
);
GRANT ALL ON public.club_discount_request_limits TO service_role;
ALTER TABLE public.club_discount_request_limits ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_club_discount_request_limit(_bucket text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE used integer;
BEGIN
 IF _bucket IS NULL OR length(_bucket) <> 64 THEN RETURN false; END IF;
 INSERT INTO public.club_discount_request_limits AS limits(bucket) VALUES (_bucket)
 ON CONFLICT (bucket) DO UPDATE SET
 requests = CASE WHEN limits.window_start < now() - interval '10 minutes' THEN 1 ELSE limits.requests + 1 END,
 window_start = CASE WHEN limits.window_start < now() - interval '10 minutes' THEN now() ELSE limits.window_start END
 RETURNING requests INTO used;
 RETURN used <= 30;
END;
$$;
REVOKE ALL ON FUNCTION public.check_club_discount_request_limit(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_club_discount_request_limit(text) TO service_role;
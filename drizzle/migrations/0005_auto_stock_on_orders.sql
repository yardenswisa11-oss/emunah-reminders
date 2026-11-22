ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stock_reserved boolean NOT NULL DEFAULT false;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stock_released boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.orders.stock_reserved IS 'true while this order''s quantities are taken out of product_variants.stock';
COMMENT ON COLUMN public.orders.stock_released IS 'true when a cancelled/failed order gave its quantities back (re-taken if reactivated)';

-- Atomically take an order's quantities out of stock. All-or-nothing.
CREATE OR REPLACE FUNCTION public.reserve_order_stock(_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  r record;
  n integer;
BEGIN
  IF EXISTS (SELECT 1 FROM public.orders WHERE id = _order_id AND stock_reserved) THEN
    RETURN true;
  END IF;
  FOR r IN
    SELECT variant_id, SUM(quantity)::int AS qty
    FROM public.order_items
    WHERE order_id = _order_id AND variant_id IS NOT NULL
    GROUP BY variant_id
    ORDER BY variant_id
  LOOP
    UPDATE public.product_variants SET stock = stock - r.qty
      WHERE id = r.variant_id AND stock >= r.qty;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 THEN
      RAISE EXCEPTION 'out_of_stock:%', r.variant_id;
    END IF;
  END LOOP;
  UPDATE public.orders SET stock_reserved = true WHERE id = _order_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_order_stock(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_order_stock(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.orders_sync_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  was_void boolean;
  is_void boolean;
  oid uuid;
  sign int := 0;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.stock_reserved THEN
      UPDATE public.product_variants v SET stock = v.stock + i.qty
      FROM (SELECT variant_id, SUM(quantity)::int qty FROM public.order_items
            WHERE order_id = OLD.id AND variant_id IS NOT NULL GROUP BY variant_id) i
      WHERE v.id = i.variant_id;
    END IF;
    RETURN OLD;
  END IF;

  was_void := OLD.fulfillment_status = 'cancelled' OR OLD.payment_status IN ('failed','refunded');
  is_void  := NEW.fulfillment_status = 'cancelled' OR NEW.payment_status IN ('failed','refunded');

  IF is_void AND NEW.stock_reserved THEN
    -- give the quantities back
    UPDATE public.product_variants v SET stock = v.stock + i.qty
    FROM (SELECT variant_id, SUM(quantity)::int qty FROM public.order_items
          WHERE order_id = NEW.id AND variant_id IS NOT NULL GROUP BY variant_id) i
    WHERE v.id = i.variant_id;
    NEW.stock_reserved := false;
    NEW.stock_released := true;
  ELSIF was_void AND NOT is_void AND NEW.stock_released AND NOT NEW.stock_reserved THEN
    -- reactivated: take them again (never below zero)
    UPDATE public.product_variants v SET stock = GREATEST(0, v.stock - i.qty)
    FROM (SELECT variant_id, SUM(quantity)::int qty FROM public.order_items
          WHERE order_id = NEW.id AND variant_id IS NOT NULL GROUP BY variant_id) i
    WHERE v.id = i.variant_id;
    NEW.stock_reserved := true;
    NEW.stock_released := false;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.orders_sync_stock() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_orders_sync_stock
BEFORE UPDATE OR DELETE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.orders_sync_stock();
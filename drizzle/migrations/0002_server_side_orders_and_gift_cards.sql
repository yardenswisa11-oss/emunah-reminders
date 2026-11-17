-- Orders and their items are now created only by the store's server, which
-- recalculates every price. Visitors can no longer insert them directly.
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can add items to their order" ON public.order_items;

-- Buyer phone for gift card requests so the owner can collect payment.
ALTER TABLE public.gift_cards ADD COLUMN IF NOT EXISTS sender_phone text;

-- Atomic gift card redemption used by the order server.
CREATE OR REPLACE FUNCTION public.redeem_gift_card(_code text, _amount numeric)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  updated integer;
BEGIN
  IF _amount IS NULL OR _amount <= 0 THEN
    RETURN true;
  END IF;
  UPDATE public.gift_cards
    SET balance = balance - _amount,
        status = CASE WHEN balance - _amount <= 0 THEN 'redeemed' ELSE status END
    WHERE code = upper(_code)
      AND status = 'active'
      AND balance >= _amount;
  GET DIAGNOSTICS updated = ROW_COUNT;
  RETURN updated = 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_gift_card(_code text, _amount numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF _amount IS NULL OR _amount <= 0 THEN
    RETURN;
  END IF;
  UPDATE public.gift_cards
    SET balance = LEAST(amount, balance + _amount),
        status = 'active'
    WHERE code = upper(_code);
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_gift_card(text, numeric) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.restore_gift_card(text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_gift_card(text, numeric) TO service_role;
GRANT EXECUTE ON FUNCTION public.restore_gift_card(text, numeric) TO service_role;
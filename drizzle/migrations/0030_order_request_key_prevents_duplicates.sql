ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS request_key text;
CREATE UNIQUE INDEX IF NOT EXISTS orders_request_key_live_idx ON public.orders (request_key)
  WHERE request_key IS NOT NULL AND payment_status <> 'failed';
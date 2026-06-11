
-- Discount codes
CREATE TABLE public.discount_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  description TEXT,
  percent_off INTEGER CHECK (percent_off >= 0 AND percent_off <= 100),
  amount_off NUMERIC(10,2) CHECK (amount_off >= 0),
  min_order_amount NUMERIC(10,2) DEFAULT 0,
  first_order_only BOOLEAN NOT NULL DEFAULT false,
  max_uses INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (percent_off IS NOT NULL OR amount_off IS NOT NULL)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.discount_codes TO authenticated;
GRANT ALL ON public.discount_codes TO service_role;

ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage codes" ON public.discount_codes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER discount_codes_updated_at
  BEFORE UPDATE ON public.discount_codes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add discount & gift card fields to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS discount_code TEXT,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gift_card_code TEXT,
  ADD COLUMN IF NOT EXISTS gift_card_amount NUMERIC(10,2) NOT NULL DEFAULT 0;

-- Seed the welcome code
INSERT INTO public.discount_codes (code, description, percent_off, first_order_only, active)
VALUES ('WELCOME10', '10% הנחה למצטרפות חדשות למועדון', 10, true, true)
ON CONFLICT (code) DO NOTHING;

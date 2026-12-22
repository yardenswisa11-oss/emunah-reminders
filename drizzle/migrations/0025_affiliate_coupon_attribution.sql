ALTER TABLE public.discount_codes ADD COLUMN affiliate_id uuid REFERENCES public.affiliates(id);
CREATE UNIQUE INDEX discount_codes_affiliate_id_idx ON public.discount_codes(affiliate_id) WHERE affiliate_id IS NOT NULL;
COMMENT ON COLUMN public.discount_codes.affiliate_id IS 'Affiliate credited for orders using this coupon; takes precedence over link attribution.';
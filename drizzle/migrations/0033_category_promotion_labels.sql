ALTER TABLE public.category_images ADD COLUMN promo_text text;
ALTER TABLE public.category_images ADD CONSTRAINT category_promo_text_length CHECK (char_length(promo_text) <= 100);
COMMENT ON COLUMN public.category_images.promo_text IS 'Display-only category promotion label. NULL uses default; empty string hides label. Does not change pricing.';
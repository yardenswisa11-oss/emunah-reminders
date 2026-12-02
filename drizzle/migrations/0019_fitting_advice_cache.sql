CREATE TABLE public.fitting_advice_cache (
  product_id uuid NOT NULL,
  tying_style text NOT NULL,
  image_url text NOT NULL,
  advice text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, tying_style)
);
GRANT ALL ON public.fitting_advice_cache TO service_role;
ALTER TABLE public.fitting_advice_cache ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.fitting_advice_cache IS 'Server-only cache of AI styling advice per product + tying style; no policies on purpose.';
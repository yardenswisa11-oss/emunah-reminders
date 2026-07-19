
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS baseline_stock integer NOT NULL DEFAULT 0;

UPDATE public.product_variants SET baseline_stock = GREATEST(baseline_stock, stock);

CREATE OR REPLACE FUNCTION public.product_variants_track_baseline()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.baseline_stock := GREATEST(COALESCE(NEW.baseline_stock,0), COALESCE(NEW.stock,0));
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.stock > COALESCE(OLD.baseline_stock,0) THEN
      NEW.baseline_stock := NEW.stock;
    ELSE
      NEW.baseline_stock := COALESCE(OLD.baseline_stock, NEW.stock);
    END IF;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_product_variants_baseline ON public.product_variants;
CREATE TRIGGER trg_product_variants_baseline
BEFORE INSERT OR UPDATE OF stock ON public.product_variants
FOR EACH ROW EXECUTE FUNCTION public.product_variants_track_baseline();

CREATE OR REPLACE FUNCTION public.get_bestsellers(_limit integer DEFAULT 12)
RETURNS TABLE(product_id uuid, sold bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v.product_id,
         SUM(GREATEST(v.baseline_stock - v.stock, 0))::bigint AS sold
  FROM public.product_variants v
  JOIN public.products p ON p.id = v.product_id
  WHERE p.active = true
  GROUP BY v.product_id
  HAVING SUM(GREATEST(v.baseline_stock - v.stock, 0)) > 0
  ORDER BY sold DESC
  LIMIT _limit;
$$;

GRANT EXECUTE ON FUNCTION public.get_bestsellers(integer) TO anon, authenticated;

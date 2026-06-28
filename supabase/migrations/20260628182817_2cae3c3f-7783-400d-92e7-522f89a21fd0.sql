
CREATE TABLE public.hilula_lightings (
  hilula_id TEXT PRIMARY KEY,
  count BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.hilula_lightings TO anon, authenticated;
GRANT ALL ON public.hilula_lightings TO service_role;

ALTER TABLE public.hilula_lightings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view counts"
  ON public.hilula_lightings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE OR REPLACE FUNCTION public.light_hilula_candle(_hilula_id TEXT)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count BIGINT;
BEGIN
  IF _hilula_id IS NULL OR length(trim(_hilula_id)) = 0 THEN
    RAISE EXCEPTION 'hilula_id required';
  END IF;
  INSERT INTO public.hilula_lightings (hilula_id, count)
  VALUES (_hilula_id, 1)
  ON CONFLICT (hilula_id) DO UPDATE
    SET count = public.hilula_lightings.count + 1,
        updated_at = now()
  RETURNING count INTO new_count;
  RETURN new_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.light_hilula_candle(TEXT) TO anon, authenticated;

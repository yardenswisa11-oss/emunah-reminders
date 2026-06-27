CREATE TABLE public.virtual_tryon_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  usage_date date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Jerusalem')::date,
  count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, usage_date)
);
GRANT SELECT ON public.virtual_tryon_usage TO authenticated;
GRANT ALL ON public.virtual_tryon_usage TO service_role;
ALTER TABLE public.virtual_tryon_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own tryon usage" ON public.virtual_tryon_usage
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
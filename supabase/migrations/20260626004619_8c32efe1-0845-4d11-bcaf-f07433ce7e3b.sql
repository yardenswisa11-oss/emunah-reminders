CREATE TABLE public.halacha_chat_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Jerusalem')::date,
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
GRANT SELECT ON public.halacha_chat_usage TO authenticated;
GRANT ALL ON public.halacha_chat_usage TO service_role;
ALTER TABLE public.halacha_chat_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own halacha usage" ON public.halacha_chat_usage FOR SELECT TO authenticated USING (auth.uid() = user_id);
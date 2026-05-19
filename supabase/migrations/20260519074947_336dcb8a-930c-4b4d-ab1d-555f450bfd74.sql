-- Track which rabbi each user is subscribed to for new-lesson push notifications
CREATE TABLE public.rabbi_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  channel_key TEXT NOT NULL,
  last_video_id TEXT,
  last_checked_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.rabbi_subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own rabbi subscription"
  ON public.rabbi_subscriptions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own rabbi subscription"
  ON public.rabbi_subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own rabbi subscription"
  ON public.rabbi_subscriptions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own rabbi subscription"
  ON public.rabbi_subscriptions FOR DELETE
  USING (auth.uid() = user_id);

CREATE TRIGGER update_rabbi_subscriptions_updated_at
  BEFORE UPDATE ON public.rabbi_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Schedule hourly check for new Torah lessons via pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT cron.schedule(
  'check-new-torah-lessons-hourly',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://miqjlevntrncqoxhaoxk.supabase.co/functions/v1/check-new-torah-lessons',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
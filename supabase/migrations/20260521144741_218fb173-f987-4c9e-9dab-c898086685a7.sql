
-- Wave 3: Personalization fields on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS spouse_name TEXT,
  ADD COLUMN IF NOT EXISTS children_names TEXT,
  ADD COLUMN IF NOT EXISTS prayer_names TEXT,
  ADD COLUMN IF NOT EXISTS life_stage TEXT;

-- Wave 3: 7-day journeys
CREATE TABLE IF NOT EXISTS public.user_journeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  journey_key TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  current_day INTEGER NOT NULL DEFAULT 1,
  last_completed_day INTEGER NOT NULL DEFAULT 0,
  last_completed_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, journey_key)
);

ALTER TABLE public.user_journeys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own journeys" ON public.user_journeys
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own journeys" ON public.user_journeys
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own journeys" ON public.user_journeys
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own journeys" ON public.user_journeys
  FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_user_journeys_updated_at
  BEFORE UPDATE ON public.user_journeys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Wave 2: function to count "live" people praying now
CREATE OR REPLACE FUNCTION public.live_prayer_count(window_minutes INTEGER DEFAULT 5)
RETURNS INTEGER
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(DISTINCT user_id)::INTEGER
  FROM public.prayer_acknowledgments
  WHERE created_at > now() - (window_minutes || ' minutes')::interval;
$$;

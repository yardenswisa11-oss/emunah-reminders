CREATE TABLE public.daily_prayers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  prayer_date DATE NOT NULL,
  chapter_number INTEGER NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, prayer_date, chapter_number)
);

ALTER TABLE public.daily_prayers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own prayers" ON public.daily_prayers FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own prayers" ON public.daily_prayers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own prayers" ON public.daily_prayers FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own prayers" ON public.daily_prayers FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_daily_prayers_updated_at
BEFORE UPDATE ON public.daily_prayers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_daily_prayers_user_date ON public.daily_prayers(user_id, prayer_date);
CREATE TABLE public.gratitude_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  entry_date DATE NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Jerusalem')::date,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_gratitude_user_date ON public.gratitude_entries(user_id, entry_date DESC);

ALTER TABLE public.gratitude_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own gratitude entries"
ON public.gratitude_entries FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own gratitude entries"
ON public.gratitude_entries FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own gratitude entries"
ON public.gratitude_entries FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own gratitude entries"
ON public.gratitude_entries FOR DELETE
USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.check_gratitude_daily_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cnt INTEGER;
BEGIN
  SELECT COUNT(*) INTO cnt
  FROM public.gratitude_entries
  WHERE user_id = NEW.user_id AND entry_date = NEW.entry_date;
  IF cnt >= 3 THEN
    RAISE EXCEPTION 'הגעת למקסימום של 3 רישומי הכרת הטוב היום';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER gratitude_daily_limit
BEFORE INSERT ON public.gratitude_entries
FOR EACH ROW
EXECUTE FUNCTION public.check_gratitude_daily_limit();
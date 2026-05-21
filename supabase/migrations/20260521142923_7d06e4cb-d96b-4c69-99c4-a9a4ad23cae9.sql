
-- 1) Streaks: per-user current/longest streak
CREATE TABLE public.user_streaks (
  user_id uuid PRIMARY KEY,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  last_active_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own streak" ON public.user_streaks FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own streak" ON public.user_streaks FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own streak" ON public.user_streaks FOR UPDATE USING (auth.uid() = user_id);

-- 2) Daily mission completion log
CREATE TABLE public.daily_mission_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  mission_date date NOT NULL,
  mission_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, mission_date)
);
ALTER TABLE public.daily_mission_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own missions" ON public.daily_mission_completions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own missions" ON public.daily_mission_completions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own missions" ON public.daily_mission_completions FOR DELETE USING (auth.uid() = user_id);

-- 3) Prayer wall: anyone signed in can post, anyone signed in can read & "pray"
CREATE TYPE public.prayer_category AS ENUM ('refuah','shidduch','parnasa','zera','shalom_bayit','aliyat_neshama','other');

CREATE TABLE public.prayer_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name_for_prayer text NOT NULL,
  category public.prayer_category NOT NULL DEFAULT 'other',
  note text,
  prayer_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '60 days')
);
ALTER TABLE public.prayer_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone signed in views active prayers" ON public.prayer_requests
  FOR SELECT TO authenticated USING (is_active = true AND expires_at > now());
CREATE POLICY "Users insert own prayer requests" ON public.prayer_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own prayer requests" ON public.prayer_requests
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own prayer requests" ON public.prayer_requests
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 4) Prayer acknowledgments — one per user per prayer per day
CREATE TABLE public.prayer_acknowledgments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prayer_id uuid NOT NULL REFERENCES public.prayer_requests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  ack_date date NOT NULL DEFAULT (now() at time zone 'Asia/Jerusalem')::date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (prayer_id, user_id, ack_date)
);
ALTER TABLE public.prayer_acknowledgments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own acks" ON public.prayer_acknowledgments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own acks" ON public.prayer_acknowledgments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 5) Trigger to bump prayer_count on each new ack
CREATE OR REPLACE FUNCTION public.bump_prayer_count()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.prayer_requests
    SET prayer_count = prayer_count + 1
    WHERE id = NEW.prayer_id;
  RETURN NEW;
END; $$;

CREATE TRIGGER prayer_ack_bump
AFTER INSERT ON public.prayer_acknowledgments
FOR EACH ROW EXECUTE FUNCTION public.bump_prayer_count();

-- 6) Streak update RPC (called from client when user opens app)
CREATE OR REPLACE FUNCTION public.touch_streak()
RETURNS TABLE (current_streak integer, longest_streak integer, last_active_date date)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() at time zone 'Asia/Jerusalem')::date;
  existing public.user_streaks%ROWTYPE;
  new_current integer;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO existing FROM public.user_streaks WHERE user_id = uid;

  IF NOT FOUND THEN
    INSERT INTO public.user_streaks (user_id, current_streak, longest_streak, last_active_date)
    VALUES (uid, 1, 1, today);
    RETURN QUERY SELECT 1, 1, today;
    RETURN;
  END IF;

  IF existing.last_active_date = today THEN
    new_current := existing.current_streak;
  ELSIF existing.last_active_date = today - 1 THEN
    new_current := existing.current_streak + 1;
  ELSE
    new_current := 1;
  END IF;

  UPDATE public.user_streaks
    SET current_streak = new_current,
        longest_streak = GREATEST(existing.longest_streak, new_current),
        last_active_date = today,
        updated_at = now()
    WHERE user_id = uid;

  RETURN QUERY SELECT new_current,
                       GREATEST(existing.longest_streak, new_current),
                       today;
END; $$;

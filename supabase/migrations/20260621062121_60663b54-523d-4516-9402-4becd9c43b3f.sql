CREATE TABLE public.personal_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  recurrence text NOT NULL DEFAULT 'once' CHECK (recurrence IN ('once','daily','weekly','monthly')),
  remind_time text NOT NULL,
  remind_date date,
  weekday smallint CHECK (weekday IS NULL OR (weekday >= 0 AND weekday <= 6)),
  day_of_month smallint CHECK (day_of_month IS NULL OR (day_of_month >= 1 AND day_of_month <= 31)),
  is_active boolean NOT NULL DEFAULT true,
  last_sent_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.personal_reminders TO authenticated;
GRANT ALL ON public.personal_reminders TO service_role;

ALTER TABLE public.personal_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own personal reminders"
  ON public.personal_reminders FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own personal reminders"
  ON public.personal_reminders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own personal reminders"
  ON public.personal_reminders FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own personal reminders"
  ON public.personal_reminders FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_personal_reminders_user ON public.personal_reminders(user_id);
CREATE INDEX idx_personal_reminders_active ON public.personal_reminders(is_active) WHERE is_active = true;

CREATE TRIGGER set_personal_reminders_updated
  BEFORE UPDATE ON public.personal_reminders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
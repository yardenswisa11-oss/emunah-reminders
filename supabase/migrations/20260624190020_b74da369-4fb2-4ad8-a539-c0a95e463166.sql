ALTER TABLE public.personal_reminders 
  ADD COLUMN IF NOT EXISTS hebrew_month smallint,
  ADD COLUMN IF NOT EXISTS hebrew_day smallint;
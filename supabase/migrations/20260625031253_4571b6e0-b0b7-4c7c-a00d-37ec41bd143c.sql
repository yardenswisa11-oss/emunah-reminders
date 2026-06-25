ALTER TABLE public.personal_reminders DROP CONSTRAINT IF EXISTS personal_reminders_recurrence_check;
ALTER TABLE public.personal_reminders ADD CONSTRAINT personal_reminders_recurrence_check CHECK (recurrence = ANY (ARRAY['once'::text,'daily'::text,'weekly'::text,'monthly'::text,'hebrew_yearly'::text]));
ALTER TABLE public.personal_reminders DROP CONSTRAINT IF EXISTS personal_reminders_hebrew_month_check;
ALTER TABLE public.personal_reminders ADD CONSTRAINT personal_reminders_hebrew_month_check CHECK (hebrew_month IS NULL OR (hebrew_month BETWEEN 1 AND 13));
ALTER TABLE public.personal_reminders DROP CONSTRAINT IF EXISTS personal_reminders_hebrew_day_check;
ALTER TABLE public.personal_reminders ADD CONSTRAINT personal_reminders_hebrew_day_check CHECK (hebrew_day IS NULL OR (hebrew_day BETWEEN 1 AND 30));
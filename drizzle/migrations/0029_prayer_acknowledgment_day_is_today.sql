CREATE OR REPLACE FUNCTION public.set_prayer_ack_date()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  -- The day is always today; a caller-chosen date would let one person count many times.
  NEW.ack_date := (now() AT TIME ZONE 'Asia/Jerusalem')::date;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prayer_ack_lock_day ON public.prayer_acknowledgments;
CREATE TRIGGER prayer_ack_lock_day
BEFORE INSERT ON public.prayer_acknowledgments
FOR EACH ROW EXECUTE FUNCTION public.set_prayer_ack_date();
ALTER TABLE public.push_subscriptions
  ADD CONSTRAINT push_subscriptions_endpoint_unique UNIQUE (endpoint);

ALTER TABLE public.push_send_log
  ADD CONSTRAINT push_send_log_unique UNIQUE (user_id, reminder_id, sent_for_date);

CREATE INDEX IF NOT EXISTS idx_reminders_user_title ON public.reminders(user_id, title);
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON public.push_subscriptions(user_id);
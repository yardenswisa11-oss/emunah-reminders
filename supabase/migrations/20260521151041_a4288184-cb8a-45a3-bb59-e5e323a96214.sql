
CREATE TYPE public.miracle_scope AS ENUM ('private', 'family', 'public');

CREATE TABLE public.personal_miracles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  transcript TEXT,
  location TEXT,
  miracle_date DATE,
  audio_path TEXT,
  scope public.miracle_scope NOT NULL DEFAULT 'private',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.personal_miracles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own miracles" ON public.personal_miracles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Anyone signed in views public miracles" ON public.personal_miracles
  FOR SELECT TO authenticated USING (scope = 'public');

CREATE POLICY "Users insert own miracles" ON public.personal_miracles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own miracles" ON public.personal_miracles
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users delete own miracles" ON public.personal_miracles
  FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER update_personal_miracles_updated_at
  BEFORE UPDATE ON public.personal_miracles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_personal_miracles_user ON public.personal_miracles(user_id, created_at DESC);
CREATE INDEX idx_personal_miracles_public ON public.personal_miracles(scope, created_at DESC) WHERE scope = 'public';

INSERT INTO storage.buckets (id, name, public) VALUES ('miracles-audio', 'miracles-audio', false);

CREATE POLICY "Users read own miracle audio" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'miracles-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users upload own miracle audio" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'miracles-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users delete own miracle audio" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'miracles-audio' AND auth.uid()::text = (storage.foldername(name))[1]);

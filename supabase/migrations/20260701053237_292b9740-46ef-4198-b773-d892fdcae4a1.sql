
CREATE TABLE public.pwa_installations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  install_id TEXT NOT NULL UNIQUE,
  platform TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.pwa_installations TO authenticated;
GRANT SELECT, INSERT ON public.pwa_installations TO anon;
GRANT ALL ON public.pwa_installations TO service_role;

ALTER TABLE public.pwa_installations ENABLE ROW LEVEL SECURITY;

-- Anyone (even anonymous) can record their own install
CREATE POLICY "Anyone can insert install" ON public.pwa_installations
  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Only admins can read
CREATE POLICY "Admins can read installs" ON public.pwa_installations
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_pwa_installations_created_at ON public.pwa_installations(created_at DESC);

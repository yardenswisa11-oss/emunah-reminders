CREATE TABLE public.giveaway_entries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  consent BOOLEAN NOT NULL DEFAULT false,
  source TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
GRANT INSERT ON public.giveaway_entries TO anon, authenticated;
GRANT SELECT ON public.giveaway_entries TO authenticated;
GRANT ALL ON public.giveaway_entries TO service_role;
ALTER TABLE public.giveaway_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can enter the giveaway" ON public.giveaway_entries FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Admins can view entries" ON public.giveaway_entries FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
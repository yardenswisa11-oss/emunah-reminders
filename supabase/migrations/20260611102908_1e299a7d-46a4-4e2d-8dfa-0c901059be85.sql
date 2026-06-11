ALTER TABLE public.category_images 
  ADD COLUMN IF NOT EXISTS label text,
  ADD COLUMN IF NOT EXISTS subtitle text;
ALTER TABLE public.product_images ADD COLUMN thumb_url text;
COMMENT ON COLUMN public.product_images.thumb_url IS 'Small copy of the photo for product cards and thumbnails. NULL falls back to url.';
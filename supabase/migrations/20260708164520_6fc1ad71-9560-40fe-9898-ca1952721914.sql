-- החזרת סף משלוח חינם ל-350 ₪
UPDATE public.shipping_settings
SET free_shipping_threshold = 350
WHERE free_shipping_threshold IS NULL;

-- שינוי ברירת המחדל לשורות חדשות
ALTER TABLE public.shipping_settings
ALTER COLUMN free_shipping_threshold SET DEFAULT 350;
-- בשלב ההרצה כל ההזמנות נשלחות בדואר רשום בעלות 25 ₪.
-- נוסיף אפשרות לשמור העדפה עתידית למשלוח שליח (37 ₪).

-- עדכון מחיר ברירת המחדל לדואר רשום
UPDATE public.shipping_settings
SET flat_rate = 25
WHERE flat_rate = 35;

-- שינוי ברירת מחדל לשורות חדשות
ALTER TABLE public.shipping_settings
ALTER COLUMN flat_rate SET DEFAULT 25;

-- ביטול סף משלוח חינם לשלב ההרצה
UPDATE public.shipping_settings
SET free_shipping_threshold = NULL
WHERE free_shipping_threshold IS NOT NULL;

-- עמודה לשמירת העדפת משלוח בעתיד
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_preference text NOT NULL DEFAULT 'registered_mail';

ALTER TABLE public.orders
DROP CONSTRAINT IF EXISTS orders_delivery_preference_check;

ALTER TABLE public.orders
ADD CONSTRAINT orders_delivery_preference_check
CHECK (delivery_preference IN ('registered_mail', 'courier')); 
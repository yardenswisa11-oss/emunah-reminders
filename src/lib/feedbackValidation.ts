import { z } from "zod";
import { isValidInquiryPhone } from "../../supabase/functions/_shared/inquiryValidation";

export const feedbackSchema = z.object({
  name: z.string().trim().max(120, "השם ארוך מדי").optional(),
  message: z.string().trim().min(3, "אנא תארי את הפנייה (לפחות 3 תווים)").max(2000, "התיאור ארוך מדי"),
  phone: z.string().trim().max(30, "מספר טלפון ארוך מדי")
    .refine(isValidInquiryPhone, "מספר הטלפון לא תקין. לדוגמה: 050-1234567")
    .optional(),
  email: z.string().trim().email("כתובת מייל לא תקינה").max(255).optional().or(z.literal("")),
});
import { useAuth } from "@/hooks/useAuth";

/**
 * Hook לקבלת מגדר המשתמש/ת והתאמת מלל בהתאם.
 *
 * שימוש:
 *   const { g, isFemale, isGuest } = useGender();
 *   <h1>{g("ברוכה הבאה", "ברוך הבא", "ברוכים הבאים")}</h1>
 *
 * - משתמש/ת מחובר/ת: נבחר לפי המגדר בפרופיל (ברירת מחדל נקבה).
 * - אורח/ת (טרם התחברות): אם הועבר טקסט ניטרלי — הוא ייבחר. אחרת נקבה.
 */
export function useGender() {
  const { user, profile } = useAuth();
  const isGuest = !user;
  const isFemale = profile?.gender !== "male";
  const g = (female: string, male: string, neutral?: string) => {
    if (isGuest && neutral !== undefined) return neutral;
    return isFemale ? female : male;
  };
  return { isFemale, isGuest, g, gender: isFemale ? ("female" as const) : ("male" as const) };
}

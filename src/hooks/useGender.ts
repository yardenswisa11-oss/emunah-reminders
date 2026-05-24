import { useAuth } from "@/hooks/useAuth";

/**
 * Hook לקבלת מגדר המשתמש/ת והתאמת מלל בהתאם.
 *
 * שימוש:
 *   const { g, isFemale } = useGender();
 *   <h1>{g("ברוכה הבאה", "ברוך הבא")}</h1>
 *
 * ברירת המחדל היא נקבה (אם אין מגדר בפרופיל).
 */
export function useGender() {
  const { profile } = useAuth();
  const isFemale = profile?.gender !== "male";
  const g = (female: string, male: string) => (isFemale ? female : male);
  return { isFemale, g, gender: isFemale ? ("female" as const) : ("male" as const) };
}

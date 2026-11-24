import { createFileRoute } from "@tanstack/react-router";
import { GIVING_NAME, GIVING_PATH, GIVING_PER_SCARF } from "@/lib/giving";
import { seoHead } from "@/lib/seo";
import Giving from "@/pages/Giving";

export const Route = createFileRoute("/giving")({
  head: () =>
    seoHead({
      title: `${GIVING_NAME} — מיזם החסד של באמונה שלמה`,
      description: `מכל מטפחת שנרכשת בבאמונה שלמה, ${GIVING_PER_SCARF} ₪ מוקדשים למימון מטפחות חגיגיות לכלות שזקוקות לסיוע. כי לכל כלה מגיע להרגיש מלכה ביום המיוחד שלה 🤍`,
      path: GIVING_PATH,
    }),
  component: Giving,
});

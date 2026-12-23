import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import Index from "@/pages/Index";

export const Route = createFileRoute("/app")({
  head: () => {
    const seo = seoHead({
      title: "באמונה שלמה — אפליקציית תזכורות דתיות וניהול אורח חיים יהודי",
      description: "אפליקציית תזכורות דתיות עם תפילות יומיות, ברכות, ספירת העומר, פרשת השבוע, ראש חודש, סגולות, הלכות, תזכורות לתפילה ועוד. ניהול אורח חיים יהודי במקום אחד.",
      path: "/app",
    });
    return { ...seo, links: [...seo.links, { rel: "manifest", href: "/manifest.webmanifest" }] };
  },
  // The reminders app reads saved settings while drawing, so it renders in the browser only (the page title/description still come from the server).
  ssr: false,
  component: Index,
});

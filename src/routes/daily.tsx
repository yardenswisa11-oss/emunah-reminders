import { createFileRoute } from "@tanstack/react-router";
import dailyScarvesModel from "@/assets/daily-scarves-model-small.jpg.asset.json";
import { seoHead } from "@/lib/seo";
import DailyScarves from "@/pages/DailyScarves";

export const Route = createFileRoute("/daily")({
  head: () => {
    const h = seoHead({
      title: "מטפחות יומיום עד 60 ₪ — 3 ב־120 ₪ | באמונה שלמה",
      description: "מטפחות יפות ונוחות לכל יום, במחירים של עד 60 ₪ בלבד — ובמבצע 3 ב־120 ₪. לצפייה בדגמים בוואטסאפ 💕",
      path: "/daily",
      image: `https://bemunashlema.co.il${dailyScarvesModel.url}`,
    });
    return {
      ...h,
      links: [
        ...h.links,
        { rel: "preload", as: "image", href: dailyScarvesModel.url, fetchPriority: "high" },
      ],
    };
  },
  component: DailyScarves,
});

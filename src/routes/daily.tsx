import { createFileRoute } from "@tanstack/react-router";
import dailyScarvesModel from "@/assets/daily-scarves-model-small.jpg.asset.json";
import { seoHead } from "@/lib/seo";
import DailyScarves from "@/pages/DailyScarves";

export const Route = createFileRoute("/daily")({
  head: () => {
    const h = seoHead({
      title: "מטפחות יומיום 60 ₪ למטפחת — 2+1 מתנה | באמונה שלמה",
      description:
        "✨ 60 ₪ למטפחת | 🎁 2+1 מתנה | 🔥 רק 40 ₪ למטפחת בקניית 3! לצפייה בדגמים בוואטסאפ 💕",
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

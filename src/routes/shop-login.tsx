import { createFileRoute } from "@tanstack/react-router";
import { seoHead } from "@/lib/seo";
import ShopFittingLogin from "@/components/shop/ShopFittingLogin";

export const Route = createFileRoute("/shop-login")({
  head: () => seoHead({
    title: "כניסה למדידה לחברות מועדון | באמונה שלמה",
    description: "כניסה למדידה הווירטואלית של באמונה שלמה עם קוד אימות שנשלח למייל הרשום במועדון, או הצטרפות למועדון בחינם.",
    path: "/shop-login",
  }),
  component: ShopFittingLogin,
});
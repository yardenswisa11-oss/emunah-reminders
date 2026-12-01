import { HeartHandshake, ScanFace, Truck, ShieldCheck, Bell, MessageCircle } from "lucide-react";
import { GIVING_PER_ORDER } from "@/lib/giving";

const benefits = [
  { icon: HeartHandshake, title: "קנייה שעושה טוב", detail: `${GIVING_PER_ORDER} ₪ מכל קנייה מוקדשים לשמח כלה — ללא תוספת לתשלום שלך.` },
  { icon: ScanFace, title: "מדידה וירטואלית", detail: "ראי איך המטפחת נראית עלייך לפני הקנייה. לחברות מועדון, פעם ביום." },
  { icon: Truck, title: "משלוח מהיר עד הבית", detail: "המטפחות בדרך אלייך עם שליח עד הבית." },
  { icon: ShieldCheck, title: "תשלום בטוח בקישור", detail: "לא מזינים אשראי באתר — קישור אישי לתשלום מאובטח נשלח אלייך בווצאפ." },
  { icon: Bell, title: "אפליקציה דתית במתנה", detail: "אפליקציית התזכורות בחינם — קישור להורדה במייל אישור ההזמנה." },
  { icon: MessageCircle, title: "יחס אישי", detail: "אנחנו כאן בשבילך גם בוואטסאפ, לבחירה ולכל שאלה." },
];

export default function ShopBenefits() {
  return (
    <section dir="rtl" aria-labelledby="shop-benefits-title" className="mb-10 border-y border-gold/25 py-8 md:py-10">
      <h2 id="shop-benefits-title" className="mb-7 text-center font-shop text-2xl font-bold text-gold md:text-3xl">
        למה לקנות בבאמונה שלמה?
      </h2>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-3 md:gap-x-10 md:gap-y-8">
        {benefits.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="min-w-0 text-center">
            <Icon aria-hidden="true" strokeWidth={1.5} className="mx-auto mb-3 h-7 w-7 text-gold md:h-8 md:w-8" />
            <h3 className="font-shop text-sm font-bold leading-snug text-warm-white md:text-base">{title}</h3>
            <p className="mx-auto mt-2 max-w-xs font-shop-body text-xs leading-relaxed text-warm-white/70 md:text-sm">{detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
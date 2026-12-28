import { HeartHandshake, ScanFace, Truck, ShieldCheck, Bell, MessageCircle } from "lucide-react";
import { GIVING_PER_ORDER } from "@/lib/giving";

const benefits = [
  { icon: HeartHandshake, title: "קנייה שעושה טוב", detail: `${GIVING_PER_ORDER} ₪ מכל קנייה לשמח כלה — על חשבוננו.` },
  { icon: ScanFace, title: "מדידה וירטואלית", detail: "לחברות מועדון · פעם ביום." },
  { icon: Truck, title: "משלוח חינם מ־270 ₪", detail: "עם שליח עד אלייך, לכל הארץ." },
  { icon: ShieldCheck, title: "בלי להזין אשראי באתר", detail: "קישור לתשלום נשלח בוואטסאפ." },
  { icon: Bell, title: "אפליקציית תזכורות במתנה", detail: "הקישור במייל אישור ההזמנה." },
  { icon: MessageCircle, title: "יחס אישי", detail: "עזרה בבחירה ובכל שאלה בוואטסאפ." },
];

export default function ShopBenefits() {
  return (
    <section dir="rtl" aria-labelledby="shop-benefits-title" className="mb-10 border-y border-gold/25 py-8 md:py-10">
      <h2 id="shop-benefits-title" className="mb-7 text-center font-shop text-2xl font-bold text-gold md:text-3xl">
        למה לקנות בבאמונה שלמה?
      </h2>
      <ul className="grid grid-cols-1 gap-5 md:grid-cols-3 md:gap-x-10 md:gap-y-8">
        {benefits.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-3 text-right md:block md:text-center">
            <Icon aria-hidden="true" strokeWidth={1.5} className="mt-1 h-8 w-8 shrink-0 text-gold md:mx-auto md:mb-3 md:mt-0" />
            <div className="min-w-0">
              <h3 className="font-shop text-lg font-bold leading-snug text-warm-white md:text-base">{title}</h3>
              <p className="mt-1 font-shop-body text-base leading-relaxed text-warm-white/90 md:mx-auto md:mt-2 md:max-w-xs md:text-sm md:text-warm-white/70">{detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
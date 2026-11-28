import { useState } from "react";
import { installRemindersApp } from "@/lib/installApp";
import { Bell, Download, Sparkles, Check } from "lucide-react";
import InstallGuideDialog from "./InstallGuideDialog";

const perks = ["תזכורות לתפילה ולימוד", "ספירת העומר וראש חודש", "זמני הדלקת נרות"];

export const RemindersAppBanner = () => {
  const [guide, setGuide] = useState(false);
  const install = async () => {
    if ((await installRemindersApp()) === "manual") setGuide(true);
  };
  return (
    <section dir="rtl" className="relative mb-10 overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-black via-gold/10 to-black shadow-gold-lg">
      <div className="pointer-events-none absolute inset-0 opacity-[0.12] bg-[radial-gradient(circle_at_top_right,hsl(var(--gold))_0%,transparent_55%)]" />
      <div className="pointer-events-none absolute -top-px inset-x-0 h-px bg-gradient-to-l from-transparent via-gold to-transparent" />
      <div className="relative flex flex-col items-center gap-6 p-6 md:flex-row md:p-10">
        <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-3xl border border-gold/50 bg-gradient-to-br from-gold/30 to-gold/5 shadow-gold md:h-32 md:w-32">
          <Bell className="h-12 w-12 text-gold md:h-16 md:w-16" strokeWidth={1.75} />
        </div>
        <div className="flex-1 text-center md:text-right">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-gold/20 px-3 py-1 text-xs font-bold text-gold-light font-shop">
            <Sparkles className="h-3.5 w-3.5" /> מתנה מאיתנו — בחינם לגמרי
          </span>
          <h2 className="mt-3 font-shop text-2xl font-black leading-tight text-warm-white md:text-4xl">
            אתן מקבלות <span className="text-gold">אפליקציה דתית</span> בחינם
          </h2>
          <p className="mt-2 font-shop-body text-sm text-warm-white/75 md:text-base">
            אפליקציית התזכורות של באמונה שלמה — שומרת לך על הרגעים החשובים, ישר בטלפון.
          </p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2 md:justify-start">
            {perks.map((p) => (
              <li key={p} className="inline-flex items-center gap-1 rounded-full border border-gold/25 px-3 py-1 text-xs text-warm-white/85 font-shop-body">
                <Check className="h-3.5 w-3.5 text-gold" /> {p}
              </li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={() => void install()}
          className="inline-flex flex-shrink-0 items-center gap-2 rounded-full border border-gold-dark/60 bg-gradient-gold px-8 py-4 font-shop text-lg font-black text-black shadow-gold transition hover:scale-105 hover:brightness-110"
        >
          <Download className="h-5 w-5" strokeWidth={2.5} /> הורידי עכשיו
        </button>
      </div>
      <InstallGuideDialog open={guide} onOpenChange={setGuide} />
    </section>
  );
};

export default RemindersAppBanner;

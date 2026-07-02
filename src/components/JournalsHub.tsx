import { useEffect, useState } from "react";
import { BookHeart, Plus, Minus, Sparkles } from "lucide-react";
import GratitudeJournal from "@/components/GratitudeJournal";
import MiraclesBook from "@/components/MiraclesBook";
import PersonalPrayer from "@/components/PersonalPrayer";
import SevenDayJourney from "@/components/SevenDayJourney";
import { scrollToSectionAfterLayoutSettles } from "@/lib/scrollToSection";

const JournalsHub = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openForNestedTarget = () => {
      const id = window.location.hash.slice(1);
      if (id !== "journeys" && id !== "gratitude") return;

      setOpen(true);
      scrollToSectionAfterLayoutSettles(id, [120, 500, 1000]);
    };

    openForNestedTarget();
    window.addEventListener("hashchange", openForNestedTarget);
    return () => window.removeEventListener("hashchange", openForNestedTarget);
  }, []);

  return (
    <section id="journals" className="scroll-mt-24 px-4 py-6">
      <div className="max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="group w-full rounded-2xl border-2 border-gold/50 bg-gradient-to-br from-navy-deep via-navy to-navy-deep p-4 shadow-gold hover:shadow-gold-lg hover:border-gold transition-all flex items-center gap-3 text-right relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-gold/5 to-transparent pointer-events-none" />
          <div className="h-12 w-12 rounded-full bg-gradient-gold flex items-center justify-center text-navy-deep shadow-gold shrink-0">
            <BookHeart className="h-6 w-6" strokeWidth={2.2} />
          </div>
          <div className="flex-1 min-w-0 relative">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              <h2 className="font-heading text-gradient-gold text-lg font-bold">
                יומנים, ניסים ומסעות
              </h2>
            </div>
            <p className="text-sm text-warm-white/80 mt-0.5">
              הכרת הטוב · ספר הניסים · תפילה אישית · מסע 7 ימים
            </p>
          </div>
          <div className="h-10 w-10 rounded-full bg-gradient-gold border-2 border-gold flex items-center justify-center text-navy-deep shadow-gold shrink-0 transition-transform group-hover:scale-110">
            {open ? <Minus className="h-5 w-5" strokeWidth={2.6} /> : <Plus className="h-5 w-5" strokeWidth={2.6} />}
          </div>
        </button>

        {open && (
          <div className="mt-3 space-y-2 animate-fade-in-up">
            <GratitudeJournal />
            <MiraclesBook />
            <PersonalPrayer />
            <SevenDayJourney />
          </div>
        )}
      </div>
    </section>
  );
};

export default JournalsHub;

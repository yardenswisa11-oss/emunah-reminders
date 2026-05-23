import { useState } from "react";
import { BookHeart, Plus, Minus } from "lucide-react";
import GratitudeJournal from "@/components/GratitudeJournal";
import MiraclesBook from "@/components/MiraclesBook";
import PersonalPrayer from "@/components/PersonalPrayer";

const JournalsHub = () => {
  const [open, setOpen] = useState(false);

  return (
    <section id="journals" className="scroll-mt-24 px-4 py-6">
      <div className="max-w-3xl mx-auto">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="w-full rounded-2xl border-2 border-rose-400/60 dark:border-rose-500/50 bg-gradient-to-br from-rose-100 via-amber-50 to-pink-100 dark:from-rose-950/60 dark:via-amber-950/40 dark:to-pink-950/60 p-4 shadow-md hover:shadow-lg transition-all flex items-center gap-3 text-right"
        >
          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-md shrink-0">
            <BookHeart className="h-6 w-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-rose-950 dark:text-rose-50 text-lg">
              יומנים, ניסים ותפילות אישיות
            </h2>
            <p className="text-sm text-rose-900 dark:text-rose-100">
              הכרת הטוב · ספר הניסים · תפילה אישית
            </p>
          </div>
          <div className="h-10 w-10 rounded-full bg-white/80 dark:bg-rose-950/60 border-2 border-rose-400 dark:border-rose-500 flex items-center justify-center text-rose-700 dark:text-rose-200 shrink-0">
            {open ? <Minus className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          </div>
        </button>

        {open && (
          <div className="mt-3 space-y-2 animate-fade-in-up">
            <GratitudeJournal />
            <MiraclesBook />
            <PersonalPrayer />
          </div>
        )}
      </div>
    </section>
  );
};

export default JournalsHub;

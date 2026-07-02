import { useEffect, useState } from "react";
import { Share2, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { getVerseOfDay } from "@/lib/dailyVerses";
import SpeakButton from "@/components/SpeakButton";

const SEEN_KEY = "daily_verse_seen_date";

const todayKey = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

const DailyVerseModal = () => {
  const [open, setOpen] = useState(false);
  const verse = getVerseOfDay();

  useEffect(() => {
    // Don't interrupt deep-links (e.g. ?parasha=...) with the daily verse modal
    if (typeof window !== "undefined" && window.location.search) return;
    const seen = localStorage.getItem(SEEN_KEY);
    if (seen !== todayKey()) {
      // Slight delay so it doesn't block initial paint
      const t = setTimeout(() => setOpen(true), 1200);
      return () => clearTimeout(t);
    }
  }, []);

  const close = () => {
    localStorage.setItem(SEEN_KEY, todayKey());
    setOpen(false);
  };

  const share = async () => {
    const text = `"${verse.text}"\n— ${verse.source}\n\nהפסוק היומי שלי מ"באמונה שלמה" 💛`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        /* user cancelled */
      }
    } else {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        /* ignore */
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
      <DialogContent
        dir="rtl"
        className="max-w-sm bg-gradient-to-br from-navy-deep via-black to-navy-deep border-gold/50 text-warm-white p-6 text-center"
      >
        <DialogTitle className="sr-only">הפסוק היומי</DialogTitle>
        <DialogDescription className="sr-only">{verse.text} — {verse.source}</DialogDescription>
        <div className="flex justify-center mb-2">
          <Sparkles className="w-6 h-6 text-gold animate-pulse" />
        </div>
        <p className="text-xs uppercase tracking-widest text-gold/80 mb-3">
          רגע של אמונה — הפסוק היומי
        </p>
        <p className="text-xl leading-relaxed font-serif text-warm-white mb-3 px-2">
          "{verse.text}"
        </p>
        <p className="text-sm text-gold/80 mb-5">— {verse.source}</p>

        <div className="flex justify-center mb-3">
          <SpeakButton text={`${verse.text}. ${verse.source}`} label="הקריאי לי" />
        </div>

        <div className="flex flex-col gap-2">
          <button
            onClick={share}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gold/20 hover:bg-gold/30 text-gold border border-gold/40 px-4 py-2.5 text-sm font-bold transition-colors"
          >
            <Share2 className="w-4 h-4" />
            שתפי עם חברה
          </button>
          <button
            onClick={close}
            className="w-full rounded-xl px-4 py-2.5 text-sm text-warm-white/70 hover:text-warm-white transition-colors"
          >
            המשיכי לאתר
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DailyVerseModal;

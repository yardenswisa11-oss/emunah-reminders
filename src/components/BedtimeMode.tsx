import { useState } from "react";
import { Moon, X, Stars } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import SpeakButton from "@/components/SpeakButton";
import { BEDTIME_INTRO, SHEMA_SHORT, HAMAPIL, FULL_TEXT } from "@/lib/bedtimeShema";
import { cn } from "@/lib/utils";

const isNightHour = () => {
  const h = new Date().getHours();
  return h >= 20 || h < 5;
};

const BedtimeMode = () => {
  const [open, setOpen] = useState(false);
  const isNight = isNightHour();


  return (
    <section id="bedtime" className="scroll-mt-24 px-4 py-6">
      <div className="max-w-2xl mx-auto">
        <button
          onClick={() => setOpen(true)}
          aria-label="קריאת שמע על המיטה"
          className={cn(
            "w-full rounded-2xl border-2 p-4 text-right shadow-md hover:shadow-lg transition-all flex items-center gap-3",
            isNight
              ? "bg-gradient-to-br from-indigo-900 to-slate-900 border-indigo-400/50 text-indigo-50"
              : "bg-gradient-to-br from-indigo-700/90 to-purple-800/90 border-indigo-300/50 text-indigo-50",
          )}
          dir="rtl"
        >
          <div className="relative h-12 w-12 rounded-full bg-indigo-500/30 border border-indigo-300/40 flex items-center justify-center shrink-0">
            <Moon className="w-6 h-6 text-indigo-200" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-yellow-300 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base">קריאת שמע על המיטה</h3>
            <p className="text-xs text-indigo-100/80">לילה טוב, רגע של נחת לפני השינה</p>
          </div>
          <Stars className="w-5 h-5 text-yellow-300 shrink-0" />
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          dir="rtl"
          className={cn(
            "max-w-md p-0 border-indigo-500/40 overflow-hidden",
            "bg-gradient-to-b from-indigo-950 via-slate-950 to-black text-indigo-50",
          )}
        >
          <DialogTitle className="sr-only">קריאת שמע על המיטה</DialogTitle>
          <DialogDescription className="sr-only">תפילת קריאת שמע ושאר התפילות לפני השינה</DialogDescription>
          {/* Starry background */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-60">
            {Array.from({ length: 30 }).map((_, i) => (
              <span
                key={i}
                className="absolute rounded-full bg-white animate-pulse"
                style={{
                  width: Math.random() < 0.7 ? 2 : 3,
                  height: Math.random() < 0.7 ? 2 : 3,
                  top: `${Math.random() * 100}%`,
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 4}s`,
                  animationDuration: `${2 + Math.random() * 3}s`,
                }}
              />
            ))}
          </div>

          <div className="relative max-h-[85vh] overflow-y-auto p-6">
            <button
              onClick={() => setOpen(false)}
              className="absolute left-3 top-3 p-2 rounded-full hover:bg-white/10 text-indigo-200"
              aria-label="סגור"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-5">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-indigo-500/20 border border-indigo-300/40 mb-3">
                <Stars className="w-7 h-7 text-yellow-300" />
              </div>
              <h2 className="text-xl font-bold text-indigo-50">קריאת שמע על המיטה</h2>
              <p className="text-xs text-indigo-200/80 mt-1">לילה טוב, רגע של נחת לפני השינה</p>
            </div>

            <div className="flex justify-center mb-5">
              <SpeakButton
                text={FULL_TEXT}
                label="השמיעי את קריאת שמע"
                className="w-full justify-center px-5 py-3 text-base bg-yellow-400/95 hover:bg-yellow-300 text-indigo-950 border-yellow-200 shadow-gold-lg"
              />
            </div>

            <Section title="ריבונו של עולם" body={BEDTIME_INTRO} />
            <Section title="שמע ישראל" body={SHEMA_SHORT} large />
            <Section title="ברכת המפיל" body={HAMAPIL} />

            <p className="text-center text-xs text-indigo-200/70 mt-6 italic">
              שינה ערבה ובשורות טובות 💫
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

const Section = ({ title, body, large }: { title: string; body: string; large?: boolean }) => (
  <div className="mb-5 rounded-xl bg-white/5 border border-indigo-400/20 p-4">
    <div className="flex items-center justify-between gap-3 mb-2">
      <h3 className="text-sm font-bold text-yellow-300">{title}</h3>
      <SpeakButton
        text={body}
        label="השמיעי"
        className="bg-yellow-400/90 hover:bg-yellow-300 text-indigo-950 border-yellow-200 font-bold"
      />
    </div>
    <p
      className={cn(
        "whitespace-pre-wrap leading-relaxed text-indigo-50",
        large ? "text-lg font-serif" : "text-sm",
      )}
    >
      {body}
    </p>
  </div>
);

export default BedtimeMode;

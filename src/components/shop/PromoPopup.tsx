import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Crown } from "lucide-react";
import { LAUNCH_PERCENT } from "@/lib/promo";

const LAUNCH_LINES = ["מטפחות משולבות", "מטפחות בעיצוב מיוחד", "מטפחות פרימיום"];

const SESSION_KEY = "promo_popup_shown_v1";
export const PROMO_POPUP_CLOSED_EVENT = "promo-popup-closed";
// Temporarily off at the owner's request: shop popups open only when a shopper taps their button.
// Set back to true to restore the automatic popups (promo + club signup).
export const AUTO_POPUPS_ENABLED: boolean = false;

// Shown once per visit, shortly after the shop opens. Can be reopened from the top strip.
export const PromoPopup = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openHandler = () => setOpen(true);
    window.addEventListener("open-promo-popup", openHandler);

    let t: ReturnType<typeof setTimeout> | undefined;
    try {
      if (AUTO_POPUPS_ENABLED && !sessionStorage.getItem(SESSION_KEY)) {
        t = setTimeout(() => {
          // Never interrupt a shopper who is choosing a color or using another dialog.
          if (document.querySelector('[role="dialog"][data-state="open"]')) return;
          setOpen(true);
          try { sessionStorage.setItem(SESSION_KEY, "1"); } catch {}
        }, 2500);
      }
    } catch {}

    return () => {
      window.removeEventListener("open-promo-popup", openHandler);
      if (t) clearTimeout(t);
    };
  }, []);

  const close = () => {
    setOpen(false);
    window.dispatchEvent(new Event(PROMO_POPUP_CLOSED_EVENT));
  };

  const goShop = () => {
    close();
    setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) close(); }}>
      <DialogContent dir="rtl" className="max-w-md border-2 border-gold/60 bg-gradient-to-b from-black via-black to-navy-deep text-warm-white overflow-hidden">
        <div className="absolute -top-16 -right-16 h-44 w-44 rounded-full bg-gold/25 blur-3xl" />
        <div className="absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-gold/15 blur-3xl" />

        <div className="relative text-center space-y-4 py-2">
          <div className="mx-auto h-16 w-16 rounded-full bg-gradient-gold flex items-center justify-center shadow-gold">
            <Crown className="h-8 w-8 text-black" />
          </div>
          <DialogTitle className="font-shop text-3xl text-gold text-center">מבצע השקה 👑</DialogTitle>
          <DialogDescription className="font-shop-body text-warm-white/85 text-center text-base">
            לרגל ההשקה — <span className="text-promo-highlight font-extrabold">{LAUNCH_PERCENT}% הנחה</span> על כל המטפחות האלה:
          </DialogDescription>

          <div className="space-y-2 pt-1">
            {LAUNCH_LINES.map((name) => (
              <div
                key={name}
                className="flex items-center justify-between rounded-xl border border-gold/50 bg-black/60 px-4 py-3"
              >
                <span className="font-shop-body text-warm-white">{name}</span>
                <span className="font-shop text-xl font-extrabold text-promo-highlight">{LAUNCH_PERCENT}% הנחה</span>
              </div>
            ))}
          </div>

          <p className="text-xs text-warm-white/60 font-shop-body">
            המחיר אחרי ההנחה כבר מופיע על כל מטפחת · משלוח חינם מעל 450 ₪
          </p>

          <button
            onClick={goShop}
            className="w-full h-12 rounded-full bg-gradient-gold text-black font-shop font-bold shadow-gold hover:shadow-gold-lg transition-all"
          >
            לבחירת מטפחות
          </button>
          <button
            type="button"
            onClick={close}
            className="text-xs text-warm-white/50 hover:text-warm-white/80 font-shop-body"
          >
            אולי אחר כך
          </button>
          <p className="text-[10px] text-warm-white/40 font-shop-body">
            * החנות רשאית להפסיק את המבצע בכל עת.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PromoPopup;

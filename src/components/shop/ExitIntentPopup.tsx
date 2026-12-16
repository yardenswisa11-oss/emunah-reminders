import { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLocation } from "@/lib/router-compat";
import {
  EXIT_MIN_AWAY_MS,
  EXIT_MIN_BROWSE_MS,
  EXIT_WHATSAPP_URL,
  isExitIntentPath,
  isFastScrollUp,
} from "@/lib/exitIntent";

const SESSION_KEY = "exit_popup_shown_v1";

/** Shown once per visit when a shopper seems about to leave the shop without finding what she wanted. */
const ExitIntentPopup = () => {
  const { pathname } = useLocation();
  const active = isExitIntentPath(pathname);
  const [open, setOpen] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!active) return;
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      return;
    }
    if (!startedAt.current) startedAt.current = Date.now();

    const show = () => {
      if (Date.now() - startedAt.current < EXIT_MIN_BROWSE_MS) return;
      // Never interrupt a shopper who is choosing a color or using another dialog.
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return;
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {}
      setOpen(true);
    };

    // Computer: the pointer leaves through the top of the window (towards tabs / close).
    const onMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 0) show();
    };

    // Phone: a quick flick back up after scrolling deep into the page.
    let anchor = { y: window.scrollY, t: Date.now() };
    let deepest = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const now = Date.now();
      deepest = Math.max(deepest, y);
      if (now - anchor.t < 120) return;
      if (isFastScrollUp(anchor.y, y, now - anchor.t, deepest)) show();
      anchor = { y, t: now };
    };

    // Either device: she switched to another tab or app and came back.
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.hidden) hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt >= EXIT_MIN_AWAY_MS) show();
    };

    document.documentElement.addEventListener("mouseleave", onMouseLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.documentElement.removeEventListener("mouseleave", onMouseLeave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active, pathname]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        dir="rtl"
        className="max-w-sm border border-gold/50 bg-linear-to-b from-black to-navy-deep text-warm-white"
      >
        <div className="space-y-4 py-2 text-center">
          <DialogTitle className="font-shop text-2xl text-gold text-center">
            רגע לפני שאת הולכת 💛
          </DialogTitle>
          <DialogDescription className="font-shop-body text-base leading-relaxed text-warm-white/85 text-center">
            לא מצאת את המטפחת שחיפשת? כתבי לנו בוואטסאפ ונעזור לך למצוא בדיוק את מה שאת רוצה.
          </DialogDescription>
          <a
            href={EXIT_WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-4 font-shop text-base font-bold text-whatsapp-foreground"
          >
            <MessageCircle className="h-5 w-5 shrink-0" aria-hidden />
            שלחי לנו וואטסאפ
          </a>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="min-h-11 px-4 font-shop-body text-sm text-warm-white/60 hover:text-warm-white"
          >
            ממשיכה לגלוש
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ExitIntentPopup;

import { useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useLocation } from "@/lib/router-compat";
import { useCartStore } from "@/stores/cartStore";
import { canTrack } from "@/lib/consent";
import {
  HELP_NUDGE_ACTIVE_MS,
  HELP_NUDGE_EVENT,
  HELP_NUDGE_MOBILE_IDLE_MS,
  HELP_WHATSAPP_URL,
  countsAsActive,
  isHelpNudgePath,
} from "@/lib/helpNudge";

const SESSION_KEY = "whatsapp_help_nudge_shown_v1";
const TICK_MS = 1000;
const ACTIVITY_EVENTS = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart"] as const;

/** One help bubble per visit: active browsing, plus visible phone inactivity. */
const WhatsAppHelpNudge = () => {
  const { pathname } = useLocation();
  const active = isHelpNudgePath(pathname);
  const cartEmpty = useCartStore((s) => s.items.length === 0);
  const [open, setOpen] = useState(false);
  const activeMs = useRef(0);

  useEffect(() => {
    if (!active || !cartEmpty) return;
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      return;
    }
    const mobile = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    let lastActivity = Date.now();
    const onActivity = () => {
      lastActivity = Date.now();
    };
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (countsAsActive(document.hidden, Date.now() - lastActivity)) activeMs.current += TICK_MS;
      const browsedLongEnough = activeMs.current >= HELP_NUDGE_ACTIVE_MS;
      const phoneIdle = mobile && Date.now() - lastActivity >= HELP_NUDGE_MOBILE_IDLE_MS;
      if (!browsedLongEnough && !phoneIdle) return;
      // Wait while the cart, a color chooser or another dialog is open.
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      try {
        if (sessionStorage.getItem(SESSION_KEY)) return window.clearInterval(timer);
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {}
      window.clearInterval(timer);
      setOpen(true);
    }, TICK_MS);
    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, onActivity, { passive: true });
    // Returning from another app restarts the visible inactivity wait.
    document.addEventListener("visibilitychange", onActivity);
    return () => {
      window.clearInterval(timer);
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", onActivity);
    };
  }, [active, cartEmpty]);

  if (!open || !active || !cartEmpty) return null;

  const onHelpClick = () => {
    const page = pathname;
    void canTrack("analytics").then((ok) => {
      if (ok) window.gtag?.("event", HELP_NUDGE_EVENT, { event_category: "engagement", page_path: page });
    });
    setOpen(false);
  };

  return (
    <aside
      dir="rtl"
      aria-label="עזרה בבחירת מטפחת"
      className={`fixed ${/^\/(product|giveaway)/.test(pathname) ? "bottom-48 md:bottom-24" : "bottom-24"} right-4 sm:right-6 z-40 w-[min(18rem,calc(100vw-6rem))] rounded-2xl rounded-br-sm border border-gold/60 bg-black p-3 text-warm-white shadow-2xl animate-fade-in-up`}
    >
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="סגירת חלונית העזרה"
        className="absolute left-1 top-1 inline-flex h-9 w-9 items-center justify-center rounded-full text-warm-white/70 hover:text-gold"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <p className="pl-7 font-shop-body text-[13px] leading-snug">
        צריכה עזרה בבחירה? 💛
      </p>
      <a
        href={HELP_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onHelpClick}
        className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-whatsapp px-3 font-shop text-sm font-bold text-whatsapp-foreground"
      >
        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden />
        לעזרה בוואטסאפ
      </a>
    </aside>
  );
};

export default WhatsAppHelpNudge;

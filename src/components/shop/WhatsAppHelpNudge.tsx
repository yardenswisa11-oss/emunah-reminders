import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle, X } from "lucide-react";
import { useLocation } from "@/lib/router-compat";
import { useCartStore } from "@/stores/cartStore";
import { canTrack } from "@/lib/consent";
import {
  HELP_NUDGE_ACTIVE_MS,
  HELP_NUDGE_EVENT,
  HELP_NUDGE_MOBILE_DELAY_MS,
  HELP_NUDGE_MOBILE_DURATION_MS,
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
  const [mobile, setMobile] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [obstructed, setObstructed] = useState(false);
  const bubbleRef = useRef<HTMLElement>(null);
  const activeMs = useRef(0);

  useEffect(() => {
    if (!active || !cartEmpty) return;
    try {
      if (sessionStorage.getItem(SESSION_KEY)) return;
    } catch {
      return;
    }
    const mobile = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
    setMobile(mobile);
    let visibleMs = 0;
    let lastActivity = Date.now();
    const onActivity = () => {
      lastActivity = Date.now();
    };
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      visibleMs += TICK_MS;
      if (countsAsActive(document.hidden, Date.now() - lastActivity)) activeMs.current += TICK_MS;
      const browsedLongEnough = activeMs.current >= HELP_NUDGE_ACTIVE_MS;
      if (mobile ? visibleMs < HELP_NUDGE_MOBILE_DELAY_MS : !browsedLongEnough) return;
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

  useEffect(() => {
    if (!open || !mobile) return;
    const timer = window.setTimeout(() => setOpen(false), HELP_NUDGE_MOBILE_DURATION_MS);
    // A cart or purchase dialog opened after the bubble appeared must hide it too.
    const observer = new MutationObserver(() => {
      if (document.querySelector('[role="dialog"][data-state="open"]')) setOpen(false);
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-state"] });
    return () => { window.clearTimeout(timer); observer.disconnect(); };
  }, [open, mobile]);

  useEffect(() => {
    if (!open || !mobile) return;
    setAnchor(document.querySelector<HTMLElement>("[data-whatsapp-anchor]"));
  }, [open, mobile, pathname]);

  useEffect(() => {
    if (!open || !mobile || !anchor) return;
    // Both elements share one fixed parent; never move the bubble away from its button.
    // Hide it instead when scrolling brings a purchase control underneath it.
    const checkObstruction = () => {
      const bubble = bubbleRef.current;
      if (!bubble) return;
      const rect = bubble.getBoundingClientRect();
      const buttonRect = anchor.getBoundingClientRect();
      const overlaps = Array.from(document.querySelectorAll<HTMLElement>("button, a, input, select, textarea")).some((control) => {
        if (anchor.contains(control)) return false;
        // Product-card links wrap their purchase buttons: test the controls themselves,
        // not the entire tall card, so the help can still appear beside a photo.
        if (control.tagName === "A" && control.querySelector("button")) return false;
        const other = control.getBoundingClientRect();
        return other.width > 0 && other.height > 0 && rect.left - 10 < other.right && rect.right + 6 > other.left && rect.top - 10 < other.bottom && rect.bottom > other.top;
      });
      setObstructed(buttonRect.width === 0 || buttonRect.height === 0 || overlaps);
    };
    checkObstruction();
    window.addEventListener("scroll", checkObstruction, { passive: true, capture: true });
    window.addEventListener("resize", checkObstruction);
    window.visualViewport?.addEventListener("resize", checkObstruction);
    window.visualViewport?.addEventListener("scroll", checkObstruction);
    const timer = window.setInterval(checkObstruction, 100);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", checkObstruction, true);
      window.removeEventListener("resize", checkObstruction);
      window.visualViewport?.removeEventListener("resize", checkObstruction);
      window.visualViewport?.removeEventListener("scroll", checkObstruction);
    };
  }, [open, mobile, anchor]);

  if (!open || !active || !cartEmpty) return null;

  const onHelpClick = () => {
    const page = pathname;
    void canTrack("analytics").then((ok) => {
      if (ok) window.gtag?.("event", HELP_NUDGE_EVENT, { event_category: "engagement", page_path: page });
    });
    setOpen(false);
  };

  if (mobile) {
    if (!anchor) return null;
    return createPortal(
    <aside
      ref={bubbleRef}
      dir="rtl"
      aria-label="עזרה בבחירת מטפחת"
      style={{ visibility: obstructed ? "hidden" : "visible" }}
      className="pointer-events-none absolute right-[calc(100%+6px)] top-1/2 -translate-y-1/2 z-50 w-[min(14rem,calc(100vw-7rem))] rounded-2xl border border-whatsapp-foreground/25 bg-whatsapp text-whatsapp-foreground shadow-lg shadow-whatsapp/30"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-[5px] top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 border-r border-t border-whatsapp-foreground/25 bg-whatsapp"
      />
      <button
        type="button"
        onClick={() => setOpen(false)}
        aria-label="סגירת חלונית העזרה"
        className="pointer-events-auto absolute -left-2 -top-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full border border-whatsapp-foreground/40 bg-whatsapp text-whatsapp-foreground shadow-sm"
      ><X className="h-3.5 w-3.5" aria-hidden /></button>
      <a
        href={HELP_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onHelpClick}
        className="pointer-events-auto block rounded-2xl px-3 py-2 font-shop-body text-xs font-medium leading-snug focus-visible:outline focus-visible:outline-whatsapp-foreground"
      >היי אהובה ❤️ צריכה עזרה בבחירת המטפחת שלך?</a>
    </aside>, anchor
    );
  }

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

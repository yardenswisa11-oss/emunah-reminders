import { useState, useEffect } from "react";
import { Download, X, Smartphone } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface InstallAppBannerProps {
  className?: string;
}

const InstallAppBanner = ({ className }: InstallAppBannerProps = {}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if already installed as PWA
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as any).standalone === true;
    setIsStandalone(standalone);

    // Check iOS
    const ua = navigator.userAgent;
    setIsIOS(/iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream);

    // Check if previously dismissed
    const wasDismissed = localStorage.getItem("emuna_install_dismissed");
    if (wasDismissed) {
      const dismissedAt = parseInt(wasDismissed, 10);
      // Show again after 7 days
      if (Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) {
        setDismissed(true);
      }
    }

    // Listen for Android/Chrome install prompt
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setIsStandalone(true);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("emuna_install_dismissed", Date.now().toString());
  };

  // Hide only if already installed or recently dismissed
  if (isStandalone || dismissed) return null;

  return (
    <div className={className || "md:hidden sticky top-[88px] sm:top-[104px] z-40 px-3 pt-3"} dir="rtl">
      <div className="container max-w-4xl mx-auto">
        <div className="relative overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-br from-navy-deep via-navy to-navy-deep shadow-2xl">
          {/* subtle gold shimmer */}
          <div className="pointer-events-none absolute inset-0 opacity-[0.07] bg-[radial-gradient(circle_at_top_left,hsl(var(--gold))_0%,transparent_60%)]" />
          <div className="pointer-events-none absolute -top-px inset-x-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent" />
          <div className="pointer-events-none absolute -bottom-px inset-x-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />

          <button
            onClick={handleDismiss}
            className="absolute top-2 left-2 z-10 p-1.5 rounded-full text-gold/70 hover:text-gold hover:bg-gold/10 transition"
            aria-label="סגור"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative flex items-center gap-3 p-3.5 pl-10">
            <div className="flex-shrink-0 w-11 h-11 rounded-xl bg-gradient-to-br from-gold/25 to-gold/5 border border-gold/40 flex items-center justify-center shadow-inner">
              <Smartphone className="w-5 h-5 text-gold" strokeWidth={2.25} />
            </div>

            <div className="flex-1 min-w-0 text-right">
              <h3 className="font-heading font-bold text-cream text-[15px] leading-tight">
                לחצו כאן להתקנת האפליקציה למסך הבית
              </h3>
              <p className="text-[12px] text-cream/70 mt-0.5 leading-snug">
                {isIOS
                  ? 'שיתוף ⬆️ ← "הוסף למסך הבית"'
                  : deferredPrompt
                  ? "לחיצה אחת — והאפליקציה במסך הבית"
                  : "הוסיפו למסך הבית לגישה מהירה"}
              </p>
            </div>

            {deferredPrompt && !isIOS && (
              <button
                onClick={handleInstall}
                className="flex-shrink-0 inline-flex items-center gap-1.5 bg-gradient-to-b from-gold to-gold-deep text-navy-deep font-bold text-[13px] px-3.5 py-2 rounded-lg shadow-gold hover:shadow-lg hover:brightness-110 active:scale-[0.98] transition"
              >
                <Download className="w-4 h-4" strokeWidth={2.5} />
                התקנה
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstallAppBanner;

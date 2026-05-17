import { useState, useEffect } from "react";
import { Download, X, Smartphone } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const InstallAppBanner = () => {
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
    <div className="md:hidden sticky top-[88px] sm:top-[104px] z-40 px-3 pt-3">
      <div className="container max-w-4xl mx-auto">
        <div
          className="relative rounded-2xl p-4 shadow-2xl ring-2 ring-white/20"
          style={{
            background:
              "linear-gradient(135deg, hsl(160 84% 39%) 0%, hsl(180 84% 35%) 50%, hsl(200 90% 45%) 100%)",
          }}
        >
          <button
            onClick={handleDismiss}
            className="absolute top-2 left-2 p-1.5 rounded-full bg-black/20 text-white/90 hover:bg-black/40 hover:text-white transition"
            aria-label="סגור"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex-shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/25 backdrop-blur flex items-center justify-center shadow-inner">
              <Smartphone className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
            </div>

            <div className="flex-1 min-w-0 text-right">
              <h3 className="font-heading font-extrabold text-white text-base sm:text-lg leading-tight drop-shadow">
                התקינו את האפליקציה למסך הבית
              </h3>
              {isIOS ? (
                <p className="text-xs sm:text-sm text-white/95 mt-1 leading-snug">
                  כפתור שיתוף ⬆️ ← "הוסף למסך הבית" ← "הוסף"
                </p>
              ) : !deferredPrompt ? (
                <p className="text-xs sm:text-sm text-white/95 mt-1 leading-snug">
                  תפריט הדפדפן (⋮) ← <span className="font-bold">"הוסף למסך הבית"</span>
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-white/95 mt-1 leading-snug">
                  לחיצה אחת — והאפליקציה אצלכם בנייד
                </p>
              )}
            </div>

            {deferredPrompt && !isIOS && (
              <button
                onClick={handleInstall}
                className="flex-shrink-0 inline-flex items-center gap-2 bg-white text-emerald-700 font-extrabold text-sm sm:text-base px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl shadow-xl hover:scale-105 hover:shadow-2xl transition ring-2 ring-white/60"
              >
                <Download className="w-5 h-5" />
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

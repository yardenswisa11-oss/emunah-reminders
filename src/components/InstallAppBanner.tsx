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
    <div className="px-4 pt-4 pb-1">
      <div className="container max-w-4xl mx-auto">
        <div className="relative rounded-xl border border-primary/30 bg-gradient-to-r from-primary/10 via-card to-primary/5 p-4">
          <button
            onClick={handleDismiss}
            className="absolute top-2 left-2 p-1 text-muted-foreground hover:text-foreground transition"
            aria-label="סגור"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
              <Smartphone className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0 text-right">
              <h3 className="font-heading font-bold text-foreground text-sm mb-1">
                הורידי את האפליקציה למסך הבית 📱
              </h3>
              {isIOS ? (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  לחצי על כפתור השיתוף{" "}
                  <span className="inline-block align-middle text-base leading-none">⬆️</span>{" "}
                  למטה ← "הוסף למסך הבית" ← "הוסף".
                </p>
              ) : deferredPrompt ? (
                <div className="flex items-center gap-3">
                  <p className="text-xs text-muted-foreground flex-1">
                    התקיני כאייקון בנייד וקבלי התראות כמו אפליקציה רגילה
                  </p>
                  <button
                    onClick={handleInstall}
                    className="flex-shrink-0 inline-flex items-center gap-1.5 bg-gradient-gold text-foreground font-bold text-xs px-4 py-2 rounded-lg shadow-gold hover:shadow-gold-lg transition hover:scale-105"
                  >
                    <Download className="w-4 h-4" />
                    התקנה
                  </button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  פתחי את תפריט הדפדפן (⋮) ← <span className="text-primary font-medium">"הוסף למסך הבית"</span> כדי להתקין כאייקון בנייד.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstallAppBanner;

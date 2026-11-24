import { toast } from "sonner";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
let deferred: BIPEvent | null = null;

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BIPEvent;
  });
}

// Installs the reminders app (manifest start_url "/") without leaving the current page.
export async function installRemindersApp() {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
  if (standalone) {
    toast.success("האפליקציה כבר מותקנת אצלך 🤍");
    return;
  }
  if (deferred) {
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    deferred = null;
    if (outcome === "accepted") toast.success("האפליקציה הותקנה! תמצאי אותה במסך הבית 🤍");
    return;
  }
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  toast.info(
    isIOS
      ? "להתקנה: לחצי על כפתור השיתוף ⬆️ בתחתית Safari ואז על \"הוסף למסך הבית\""
      : "להתקנה: פתחי את תפריט הדפדפן (⋮) ובחרי \"התקן אפליקציה\" או \"הוסף למסך הבית\"",
    { duration: 9000 },
  );
}

import { toast } from "sonner";

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type W = Window & { __bipEvent?: BIPEvent | null };

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    (window as W).__bipEvent = e as BIPEvent;
  });
}

export const isIOSDevice = () => typeof navigator !== "undefined" && /iPad|iPhone|iPod/.test(navigator.userAgent);
export const canInstallDirectly = () => typeof window !== "undefined" && !!(window as W).__bipEvent;

/** Opens the real install dialog. Returns "manual" when the browser needs the short guide instead. */
export async function installRemindersApp(): Promise<"installed" | "dismissed" | "already" | "manual"> {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
  if (standalone) {
    toast.success("האפליקציה כבר מותקנת אצלך 🤍");
    return "already";
  }
  const w = window as W;
  const ev = w.__bipEvent;
  if (ev) {
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    w.__bipEvent = null;
    if (outcome === "accepted") {
      toast.success("האפליקציה הותקנה! תמצאי אותה במסך הבית 🤍");
      return "installed";
    }
    return "dismissed";
  }
  return "manual";
}

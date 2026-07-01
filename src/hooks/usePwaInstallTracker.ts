import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "pwa_install_recorded_v1";
const INSTALL_ID_KEY = "pwa_install_id_v1";

function getPlatform(): string {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac/i.test(ua)) return "macOS";
  return "Other";
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const mql = window.matchMedia?.("(display-mode: standalone)");
  // @ts-ignore iOS Safari
  const iosStandalone = (window.navigator as any).standalone === true;
  return !!(mql?.matches || iosStandalone);
}

async function recordInstall() {
  try {
    if (localStorage.getItem(STORAGE_KEY)) return;
    let installId = localStorage.getItem(INSTALL_ID_KEY);
    if (!installId) {
      installId = crypto.randomUUID();
      localStorage.setItem(INSTALL_ID_KEY, installId);
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id ?? null;
    const { error } = await supabase.from("pwa_installations").insert({
      install_id: installId,
      platform: getPlatform(),
      user_agent: navigator.userAgent.slice(0, 500),
      user_id: userId,
    });
    if (!error || error.code === "23505") {
      // 23505 = unique violation → already recorded on server
      localStorage.setItem(STORAGE_KEY, "1");
    }
  } catch {
    // silent
  }
}

/**
 * Tracks PWA installations:
 *  - Fires when the browser dispatches `appinstalled`
 *  - Also fires on first launch when the app is already running in standalone mode
 *    (covers iOS "Add to Home Screen" which never emits appinstalled)
 */
export function usePwaInstallTracker() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    // Case 1: browser event (Android/desktop Chrome)
    const onInstalled = () => recordInstall();
    window.addEventListener("appinstalled", onInstalled);

    // Case 2: launched in standalone mode → treat as installed
    if (isRunningStandalone()) {
      recordInstall();
    }

    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);
}

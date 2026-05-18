import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { maybeRedirectSamsungToChrome } from "./lib/samsungRedirect";

maybeRedirectSamsungToChrome();

// Register Service Worker for notifications (required on mobile Chrome/Android).
// Skip inside Lovable preview iframes — SW interferes with preview reloads.
if ("serviceWorker" in navigator) {
  const isInIframe = (() => {
    try {
      return window.self !== window.top;
    } catch {
      return true;
    }
  })();
  const isPreviewHost =
    window.location.hostname.includes("id-preview--") ||
    window.location.hostname.includes("lovableproject.com") ||
    window.location.hostname.includes("lovable.app");

  if (isInIframe || isPreviewHost) {
    // Clean any previously registered SW in preview contexts
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    });
  } else {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("SW registration failed:", err);
      });
    });
  }
}

createRoot(document.getElementById("root")!).render(<App />);

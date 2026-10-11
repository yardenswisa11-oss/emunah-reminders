import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { maybeRedirectSamsungToChrome } from "./lib/samsungRedirect";
import { captureTrafficSource } from "./lib/trafficSource";

captureTrafficSource();
maybeRedirectSamsungToChrome();

// Register Service Worker for notifications (required on mobile Chrome/Android
// and for Web Push). Safe in preview because the SW has no fetch handler.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("SW registration failed:", err);
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);

import { SAMSUNG_INTERNET_DETECT_SCRIPT } from "@/hooks/useSamsungInternet";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useLayoutEffect, type ReactNode } from "react";

import AccessibilityButton from "@/components/AccessibilityButton";
import GenderSelectDialog from "@/components/GenderSelectDialog";
import GoogleTagManagerRoutes from "@/components/GoogleTagManagerRoutes";
import ExitIntentPopup from "@/components/shop/ExitIntentPopup";
import SamsungNightNotice from "@/components/SamsungNightNotice";
import MetaPixelRoutes from "@/components/MetaPixelRoutes";
import AffiliateRoutes from "@/components/AffiliateRoutes";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import ShopInsightsRoutes from "@/components/ShopInsightsRoutes";
import { SHOP_INSIGHTS_SCRIPT_URL } from "@/lib/shopInsights";
import FloatingCartButton from "@/components/shop/FloatingCartButton";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { useCartSync } from "@/hooks/useCartSync";
import { usePwaInstallTracker } from "@/hooks/usePwaInstallTracker";
import { useLocation } from "@/lib/router-compat";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { captureTrafficSource } from "@/lib/trafficSource";
import NotFound from "@/pages/NotFound";
import appCss from "../styles.css?url";

// Consent defaults: must run before any tag (GTM, Meta Pixel)
const CONSENT_DEFAULTS = "window.dataLayer = window.dataLayer || [];\n      function gtag() {\n        dataLayer.push(arguments);\n      }\n      gtag(\"consent\", \"default\", {\n        analytics_storage: \"granted\",\n        ad_storage: \"granted\",\n        ad_user_data: \"granted\",\n        ad_personalization: \"granted\",\n      });\n      gtag(\"consent\", \"default\", {\n        analytics_storage: \"denied\",\n        ad_storage: \"denied\",\n        ad_user_data: \"denied\",\n        ad_personalization: \"denied\",\n        wait_for_update: 500,\n        region:\n          \"AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE,IS,LI,NO,GB,CH,RE,GP,MQ,GF,YT,MF,AX,CA-QC\".split(\n            \",\",\n          ),\n      });\n      (function () {\n        var signals = {\n          analytics: [\"analytics_storage\"],\n          advertising: [\"ad_storage\", \"ad_user_data\", \"ad_personalization\"],\n        };\n        for (var purpose in signals) {\n          var choice = null;\n          try {\n            var saved = JSON.parse(localStorage.getItem(\"cookie_consent_\" + purpose) || \"null\");\n            if (\n              saved &&\n              (saved.choice === \"denied\" || (saved.choice === \"granted\" && Date.now() - saved.at < 365 * 86400000))\n            ) {\n              choice = saved.choice;\n            }\n          } catch (e) {}\n          if (navigator.globalPrivacyControl === true) choice = \"denied\";\n          if (!choice) continue;\n          var update = {};\n          signals[purpose].forEach(function (signal) {\n            update[signal] = choice;\n          });\n          gtag(\"consent\", \"update\", update);\n        }\n      })();";

const GTM_SNIPPET = "window.dataLayer = window.dataLayer || [];\n      function gtag(){dataLayer.push(arguments);}\n      gtag('js', new Date());\n      (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':\n      new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],\n      j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=\n      'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);\n      })(window,document,'script','dataLayer','GTM-WDCRBWX3');";

const ORGANIZATION_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "באמונה שלמה",
  url: "https://bemunashlema.co.il",
  logo: "https://bemunashlema.co.il/favicon.png",
  sameAs: ["https://www.instagram.com/b.emuna.shlema.store", "https://www.tiktok.com/@bemunashlema.store"],
});

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1.0" },
      { title: "באמונה שלמה" },
      { name: "author", content: "באמונה שלמה" },
      { name: "google-site-verification", content: "KnFN_T-QEA0ndcwclJ8c1Ec0-Og57Ook8WnfrR00jQY" },
      { name: "theme-color", content: "#0a0a0a" },
      { name: "color-scheme", content: "only dark" },
      { name: "supported-color-schemes", content: "dark" },
      // Legacy browser hints supplement the standard color-scheme declaration.
      { name: "night-mode", content: "disable" },
      { name: "samsung-night-mode", content: "disable" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "באמונה שלמה" },
      { name: "mobile-web-app-capable", content: "yes" },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "he_IL" },
      { property: "og:site_name", content: "באמונה שלמה" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800;900&family=Frank+Ruhl+Libre:wght@400;500;700;900&family=Cormorant+Garamond:wght@300;400;500;600;700&family=Outfit:wght@300;400;500;600;700;800;900&family=Figtree:wght@300;400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
    ],
    scripts: [
      // Capture the install prompt before the app loads so the download button can open it directly
      { children: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bipEvent=e;window.dispatchEvent(new Event('bip-ready'));});" },
      { children: CONSENT_DEFAULTS },
      { children: GTM_SNIPPET },
      // Inert marker so NXTPRO's installation check finds its code in every page's <head>. A
      // text/plain script is never fetched or run; the real load stays in ShopInsightsRoutes.
      { type: "text/plain", src: SHOP_INSIGHTS_SCRIPT_URL, "data-nxtpro-src": SHOP_INSIGHTS_SCRIPT_URL },
      { type: "application/ld+json", children: ORGANIZATION_JSON_LD },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SAMSUNG_INTERNET_DETECT_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-WDCRBWX3"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        <div id="root">{children}</div>
        <Scripts />
      </body>
    </html>
  );
}

const ScrollToTopOnRouteChange = () => {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    if (hash) return;
    // Temporarily disable smooth scroll so route change jumps instantly to top
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    html.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      html.style.scrollBehavior = prev;
    });
  }, [pathname, hash]);
  return null;
};

const AppInner = () => {
  useCartSync();
  usePwaInstallTracker();

  // ported from main.tsx
  useEffect(() => {
    captureTrafficSource();
    // Service worker for notifications / Web Push (no fetch handler, so nothing is cached)
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch((err) => {
        console.warn("SW registration failed:", err);
      });
    }
  }, []);

  return (
    <>
      <ScrollToTopOnRouteChange />
      <GoogleTagManagerRoutes />
      <MetaPixelRoutes />
      <ShopInsightsRoutes />
      <AffiliateRoutes />
      <Outlet />
      <ScrollToTopButton />
      <AccessibilityButton />
      <GenderSelectDialog />
      <FloatingCartButton />
      <ExitIntentPopup />
      <SamsungNightNotice />
    </>
  );
};

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AuthProvider>
          <AppInner />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div dir="rtl" className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-foreground p-6 text-center">
      <h1 className="text-2xl font-bold">This page didn't load</h1>
      <p className="text-muted-foreground">הדף לא נטען. נסי שוב בעוד רגע.</p>
      <div className="flex gap-3">
        <button
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
          onClick={() => {
            router.invalidate();
            reset();
          }}
        >
          Try again
        </button>
        <Link to="/" className="rounded-md border border-border px-4 py-2">
          Go home
        </Link>
      </div>
    </div>
  );
}

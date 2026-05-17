// Detect Samsung Internet browser and redirect to Chrome via Android intent.
// If Chrome isn't installed, the intent fallback will open Play Store.

const STORAGE_KEY = "samsung-redirect-dismissed";

export function maybeRedirectSamsungToChrome() {
  if (typeof window === "undefined") return;

  const ua = navigator.userAgent || "";
  const isSamsungInternet = /SamsungBrowser/i.test(ua);
  if (!isSamsungInternet) return;

  // Don't loop forever if user explicitly chose to stay
  if (sessionStorage.getItem(STORAGE_KEY) === "1") {
    showStayBanner();
    return;
  }

  const url = window.location.href.replace(/^https?:\/\//, "");
  // Android intent — opens Chrome if installed, otherwise goes to Play Store
  const intentUrl =
    `intent://${url}#Intent;scheme=https;package=com.android.chrome;` +
    `S.browser_fallback_url=${encodeURIComponent(
      "https://play.google.com/store/apps/details?id=com.android.chrome"
    )};end`;

  // Try to auto-redirect once
  try {
    window.location.href = intentUrl;
  } catch (_) {
    // ignore
  }

  // Show a manual fallback after a short delay in case the intent was blocked
  setTimeout(() => showRedirectOverlay(intentUrl), 1200);
}

function showRedirectOverlay(intentUrl: string) {
  if (document.getElementById("samsung-redirect-overlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "samsung-redirect-overlay";
  overlay.setAttribute(
    "style",
    "position:fixed;inset:0;z-index:2147483647;background:#0a0a0a;color:#fff;" +
      "display:flex;align-items:center;justify-content:center;padding:24px;" +
      "font-family:'Heebo',system-ui,sans-serif;direction:rtl;text-align:center;"
  );

  overlay.innerHTML = `
    <div style="max-width:420px;display:flex;flex-direction:column;gap:18px;align-items:center;">
      <div style="font-size:42px;">👑</div>
      <h1 style="font-size:22px;margin:0;color:#ffd966;font-weight:800;">
        לחוויה המלאה — פתחו בכרום
      </h1>
      <p style="font-size:16px;line-height:1.5;margin:0;color:#eaeaea;">
        דפדפן סמסונג משנה את הצבעים של האתר.<br/>
        לחצו על הכפתור כדי לפתוח בכרום ולראות את העיצוב המקורי.
      </p>
      <a id="samsung-open-chrome"
         href="${intentUrl}"
         style="display:inline-block;padding:14px 28px;border-radius:999px;
                background:linear-gradient(135deg,#ffe27a,#d4a017);
                color:#0a0a0a;font-weight:800;font-size:17px;text-decoration:none;
                box-shadow:0 8px 24px rgba(212,160,23,0.45);">
        פתחו בכרום
      </a>
      <button id="samsung-stay"
        style="background:transparent;border:1px solid #555;color:#bbb;
               padding:10px 18px;border-radius:999px;font-size:14px;cursor:pointer;">
        המשך בכל זאת בסמסונג
      </button>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById("samsung-stay")?.addEventListener("click", () => {
    sessionStorage.setItem(STORAGE_KEY, "1");
    overlay.remove();
  });
}

function showStayBanner() {
  // User chose to stay — do nothing further this session.
}

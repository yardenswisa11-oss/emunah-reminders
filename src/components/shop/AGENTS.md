# Shop components

- Shop home-page banners live as self-contained components in `src/components/shop/` and are mounted from `src/pages/Shop.tsx` — keeps the large Shop page readable and each banner editable in isolation.
- In-page jumps on the shop home (`products`, `categories`) are `<button>`s (never `href="#..."` links) that scroll without writing a `#hash` to the address, and the phone-only `StickyCategoryBar` is passed to `ShopHeader` through its `below` slot (absolutely positioned under the sticky header) — the shop keeps one clean URL and the bar never shifts page layout.
- Shop and category pages share `ShopFilters` and pure `shopFilters` helpers; color choices come only from available variants, sampled hex colors are grouped into named families, and budgets/sorting use `getDisplayPrice` — lightweight filtering stays aligned with visible prices without changing checkout or category URLs.
- The shop leaving popup (`ExitIntentPopup`, rules in `src/lib/exitIntent.ts`) is mounted once in `__root.tsx`, shows once per visit on browsing pages only and never on checkout/order pages — one mount avoids duplicate popups and payment is never interrupted.

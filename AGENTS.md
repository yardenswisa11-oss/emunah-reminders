# Project rules

- Shop home-page banners live as self-contained components in `src/components/shop/` and are mounted from `src/pages/Shop.tsx` — keeps the large Shop page readable and each banner editable in isolation.
- Brand-specific colors (e.g. WhatsApp green) are added as HSL tokens in `src/index.css` + `tailwind.config.ts`, never hardcoded hex in components — keeps theming consistent.
- Shop orders are created only by the `place-order` edge function, which recomputes prices from the DB via `supabase/functions/_shared/pricing.ts` (unit-tested in `src/lib/orderPricing.test.ts`); keep it in sync with `src/lib/promo.ts` — the browser total is display-only and clients cannot insert orders.
- Gift cards start `pending` and become usable/emailed only via the admin-verified `activate-gift-card` function; transactional emails are sent only from server functions that read the order/card from the DB, never from client-supplied content.

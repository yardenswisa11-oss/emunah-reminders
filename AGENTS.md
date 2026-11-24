# Project rules

- Shop club signup and sign-in use the shared email-only Cloud Auth flow and return to the public `/club` page; complete membership only after verified identity, never reuse the reminders signup form — keeps shop registration separate without exposing private data.

- Shop home-page banners live as self-contained components in `src/components/shop/` and are mounted from `src/pages/Shop.tsx` — keeps the large Shop page readable and each banner editable in isolation.
- Brand-specific colors (e.g. WhatsApp green) are added as HSL tokens in `src/index.css` + `tailwind.config.ts`, never hardcoded hex in components — keeps theming consistent.
- Shop orders are created only by the `place-order` edge function, which recomputes prices from the DB via `supabase/functions/_shared/pricing.ts` (unit-tested in `src/lib/orderPricing.test.ts`); `src/lib/promo.ts` imports its promo constants/helpers from that module so display and charge can't drift — the browser total is display-only and clients cannot insert orders.
- Gift cards start `pending` and become usable/emailed only via the admin-verified `activate-gift-card` function; transactional emails are sent only from server functions that read the order/card from the DB, never from client-supplied content.
- Admin edge functions must verify the caller with `auth.getUser(token)` and `has_role(..., 'admin')`, never by decoding JWT claims or matching an email — unsigned claims are forgeable.
- Club membership benefits (10% discount, saved checkout details, joining) apply only to the signed-in user's confirmed email (`current_verified_email()` / `am_i_club_member()`), enforced again in `place-order` — an email typed into a form proves nothing.
- Admin screens decide access with `useIsAdmin` (user_roles), never by comparing the email.
- The card decryption password lives only in the `CARD_DECRYPT_PASSWORD` secret; never hardcode it.
- Stock is taken only inside `place-order` via the `reserve_order_stock` DB function (atomic, service-role only), and given back by the `orders_sync_stock` trigger on cancel/fail/refund/delete — the browser never changes stock, so two shoppers can't oversell.
- The app runs on TanStack Start: one file per page in `src/routes/` (shared frame, tracking scripts and site-wide head in `src/routes/__root.tsx`); each public page sets its title/description/OG via `head()` + `seoHead()` from `src/lib/seo.ts` — server-rendered head is what link previews and crawlers read, so never set page meta client-side. Routes are code-split automatically.
- Admin product-photo uploads are shrunk in the browser (`shrinkPhoto` in `AdminProducts.tsx`) before storage — shoppers download product photos directly, so originals must stay small.
- Site support/feedback inquiries go through the `submit-inquiry` function, which saves the row and emails the owner (`OWNER_EMAIL` in `_shared/order-emails.ts`); customer-facing contact email lives in `src/lib/contact.ts`.
- Meta Pixel lives only in `src/lib/metaPixel.ts` (events via `metaTrack`/`metaPurchase`, PageView from `MetaPixelRoutes`), gated by `canTrack("advertising")` from `src/lib/consent.ts` and limited to shop paths — one place decides consent, pages and dedupe, so events are never double-sent or leak to app/admin pages.
- Giving-project totals are computed live in the DB by the admin-only `giving_stats()` (paid, non-cancelled orders only); the public sees only `giving_brides_total()`; the per-item amount also lives in `src/lib/giving.ts` (tested in `giving.test.ts`) — live counting handles cancellations/refunds automatically and keeps brides' details private.
- The reminders app routes (`/`, `/app`) use `ssr: false` because their components read localStorage while rendering; shop routes are fully server-rendered.

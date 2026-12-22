# Project rules

- Virtual fitting rechecks club eligibility server-side per generation; the session-storage email grants no session or private data. Daily quota keys hash the normalized email, not IP. Validate catalog IDs.
- A fitting row is `started` until the browser confirms the picture arrived; unconfirmed rows allow one retry (`reserveFitting`) so a dropped connection never burns the day. Admin reset deletes today's row by member email after a DB `has_role` check.
- Fitting uses Lite image + text calls; failed advice keeps the image. Advice is cached per scarf + tying style in service-role-only `fitting_advice_cache`; try-on images are never cached.
- Frozen reminders functions have no pg_cron job; if the Torah-lesson check returns, run it twice daily — owner minimises server time.

- Product cards and details share `ProductPurchaseDialog` for explicit available-variant selection; quick checkout uses a session-only `quickPurchaseStore` selected by `?quick=1`, never clearing or adding to the normal cart — direct purchases must preserve existing shopping items.

- Club signup shares an inline hosted OTP form flow; `joinClubByEmail` requires a verified session matching the submitted email before calling service-role-only `join_club_by_email` — blocks signup bypass. Welcome consumes no coupon data; legacy coupon redemption stays email-owner-bound.
- Club signup additionally requires an `otp` authentication method in server-verified claims; saved checkout details require the same proof in their database function — historical auto-confirmed password accounts must not establish mailbox ownership.
- The legacy join RPC delegates to verified registration rather than inserting members directly — all entry paths share the same consent validation.
- Public club signup verifies the returned subscriber is active before sending a welcome or returning success — the registration RPC deliberately leaves opted-out records unchanged.
- Auth emails use the scaffolded signed TanStack webhook under `/lovable/email/auth/`; the retired anonymous newsletter endpoint never registers members — verification and membership must use the same identity flow.
- Auth signup emails default to hosted codes even with missing/fallback redirects; only explicit `/auth` signup keeps a link. Magic-link requests always render the hosted code so club visitors stay in their form.

- Brand-specific colors (e.g. WhatsApp green) are added as HSL tokens in `src/index.css` + `tailwind.config.ts`, never hardcoded hex in components — keeps theming consistent.
- Shop orders are created only by the `place-order` edge function, which recomputes prices from the DB via `supabase/functions/_shared/pricing.ts` (unit-tested in `src/lib/orderPricing.test.ts`); `src/lib/promo.ts` imports its promo constants/helpers from that module so display and charge can't drift — the browser total is display-only and clients cannot insert orders.
- Gift cards start `pending` and become usable/emailed only via the admin-verified `activate-gift-card` function; transactional emails are sent only from server functions that read the order/card from the DB, never from client-supplied content.
- Admin edge functions must verify the caller with `auth.getUser(token)` and `has_role(..., 'admin')`, never by decoding JWT claims or matching an email — unsigned claims are forgeable.
- Admin screens decide access with `useIsAdmin` (user_roles), never by comparing the email.
- The card decryption password lives only in the `CARD_DECRYPT_PASSWORD` secret; never hardcode it.
- Stock is taken only inside `place-order` via the `reserve_order_stock` DB function (atomic, service-role only), and given back by the `orders_sync_stock` trigger on cancel/fail/refund/delete — the browser never changes stock, so two shoppers can't oversell.
- The app runs on TanStack Start: one file per page in `src/routes/` (shared frame, tracking scripts and site-wide head in `src/routes/__root.tsx`); each public page sets its title/description/OG via `head()` + `seoHead()` from `src/lib/seo.ts` — server-rendered head is what link previews and crawlers read, so never set page meta client-side. Routes are code-split automatically.
- Admin product-photo uploads are shrunk in the browser (`shrinkPhoto` in `AdminProducts.tsx`) before storage — shoppers download product photos directly, so originals must stay small.
- Site support/feedback inquiries go through the `submit-inquiry` function, which saves the row and emails the owner (`OWNER_EMAIL` in `_shared/order-emails.ts`); customer-facing contact email lives in `src/lib/contact.ts`.
- Inquiry phone validation uses a shared browser-safe predicate in both form and submission endpoint — invalid contact numbers cannot bypass the form.
- Meta Pixel lives only in `src/lib/metaPixel.ts` (events via `metaTrack`/`metaPurchase`, PageView from `MetaPixelRoutes`), gated by `canTrack("advertising")` from `src/lib/consent.ts` and limited to shop paths — one place decides consent, pages and dedupe, so events are never double-sent or leak to app/admin pages.
- Shop GTM-KVRXJDD5 loads through `googleTagManager.ts` / `GoogleTagManagerRoutes`, once on public shop pages only; leave the existing container unchanged.
- Giving-project totals are computed live in the DB by the admin-only `giving_stats()` (paid, non-cancelled orders only); the public sees only `giving_brides_total()`; the per-order amount (one sum per paid order, not per item) also lives in `src/lib/giving.ts` (tested in `giving.test.ts`) — live counting handles cancellations/refunds automatically and keeps brides' details private.
- The reminders app routes (`/`, `/app`) use `ssr: false` because their components read localStorage while rendering; shop routes are fully server-rendered.
- Affiliate/paid-ad attribution: `src/lib/affiliate.ts` captures `?ref=` (or gclid/fbclid) and stores it 30 days only with analytics consent; every link landing and successful add-to-cart counts via anon `track_affiliate_event`, `place-order` stamps `orders.affiliate_id`, and admin-only `affiliate_stats()` counts only paid, non-cancelled orders.
- Shared shop campaign targets and grouped product matching live in `src/lib/shopCampaignLinks.ts`; admin links and shop filters use this module so campaign destinations and displayed products stay aligned without changing attribution.
- Shop benefits stay in a standalone shop component; purchase emails use the pure shared reminders-app gift builder so the app destination can be tested without sending an email or processing a payment.
- Checkout club benefits require code-verified mailbox ownership via shared `clubMailboxProof` in eligibility and order/coupon handlers. Orders without a club claim stay anonymous; first-purchase locking and no-stacking remain unchanged.
- Shop and gift-card checkout mount `HostedPaymentContactFields` without credit-card entry; `canSubmitCheckout(kind)` opens shop orders and keeps gift cards closed. `place-order` saves the order unpaid and emails the owner a WhatsApp link to the customer; WhatsApp links are built only in `supabase/functions/_shared/whatsappLinks.ts` (tested in `src/lib/whatsappLinks.test.ts`) — the owner sends the payment link manually, so the site never invents a payment link or marks an order paid.
- Returning-shopper autofill at checkout reads `src/lib/savedCheckoutDetails.ts` (this device's own storage, matched to the entered email) or the verified session; never add a server lookup of name/phone/address by email alone — an email must not reveal someone's home address.
- Shop categories are defined once in `src/lib/shopCategories.ts` and each has a server-rendered page at `/shop/$category` (`src/routes/shop_.$category.tsx`, products fetched in the loader); menus and category cards link there, while `/shop?cat=` stays only for campaign links and search — hash/query filters are invisible to crawlers. Add new categories to the sitemap list in `scripts/generate-sitemap.mjs` too.
- Club DB functions check `has_mailbox_code_proof()`; gratitude trigger sets the day — direct DB calls obey too.

- Coupon beats link: one owner, no duplicate counts.

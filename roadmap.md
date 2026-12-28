## Cart and WhatsApp checkout conversion updates
- [x] Set the live free-shipping threshold to ₪270 and add a dynamic cart progress bar.
- [x] Clarify manual payment and add the saved-order WhatsApp handoff on checkout and the receipt page.
- [x] Send the deduplicated Google Ads WhatsApp checkout event with the saved order total; 360 active tests pass and phone/desktop browser checks passed with simulated orders, without real orders or messages.

# Roadmap

## Mobile WhatsApp attachment
- [x] Keep the phone bubble and WhatsApp button in one positioned container, above the home-page fitting strip; hide the bubble rather than moving it when a purchase control would be covered.
- [x] 22 focused tests and phone browser checks cover category/home/product pages, scrolling collisions, reappearance in clear space, viewport-height changes and the unchanged 18-second duration.

## Mobile conversation bubble
- [x] Replace mobile help with a compact WhatsApp conversation bubble; show after 30 visible seconds once per session and dismiss after 8 seconds. Preserve desktop and cart/checkout restrictions.
- [x] Tests and phone/desktop browser checks verify 30-second appearance, 8-second disappearance, once per session, WhatsApp link, scrolling and unchanged desktop. Bubble avoids product cards and purchase controls.

## All-device direct card addition
- [x] Use the cart-plus and small label on every device; all cards identify the pictured color and add it directly without a chooser.
- [x] 44 targeted tests pass; phone (393px), tablet (820px) and desktop (1280px) checks confirm cart-plus, label and the pictured color added without a dialog or navigation.

## Product-page direct addition
- [x] Add the currently selected color and quantity directly from both product-page cart buttons without a second color dialog; preserve inline selection and quick purchase.
- [x] 43 targeted tests pass; mobile and desktop browser checks confirm selected color/quantity, changed color, both product-page cart buttons and unchanged quick purchase.

## Mobile direct card addition
- [x] Mobile cart-plus adds the pictured variant directly; product-page color choice and desktop remain unchanged.
- [x] 42 targeted tests pass for matching colors, availability and existing cart tracking; browser checks pass for scarf cards, related products, volumizers, product-page selection and unchanged desktop dialogs.
- [x] Every mobile card has a specific color, including generic cards; no mobile color-choice popup. Owner confirmed this requirement.

## Requested Google Ads saved-order conversion
- [x] Reuse the existing tag and advertising consent; send fixed 1.0 ILS with the server's unique order number only from successful checkout responses, including unpaid orders. Keep checkout, payment, analytics and cart tracking unchanged.
- [x] Targeted tests and browser checks cover unpaid success, pending response, failure, receipt refresh and advertising refusal with simulated order responses. No real orders or test conversions sent to Google; Google Ads receipt remains unverified. Retry acknowledgements are not treated as newly completed saves.

## Requested Google Ads cart conversion
- [x] Reuse existing AW tag; report only successful cart additions with advertising permission, fixed 1.0 ILS.
- [x] 22 targeted tests pass for success, failure, repeat additions, direct purchase, page load and consent blocking. Phone browser verifies one conversion command and Google requests sharing the same outcome ID (intercepted, not delivered), no conversion on page load or advertising refusal, unchanged existing containers. Google Ads receipt remains unverified; no account connection available.

## Shop help and exit popups
- [x] Mobile help also appears after 40 seconds of active browsing, sharing the same once-per-visit bubble with the 30-second inactivity trigger. 31 targeted tests pass; browser checks cover active phone browsing (hidden at 39s, visible at 40s), idle phone help, dismissal and unchanged desktop timing.
- [x] Phone help shortened to 30 seconds of visible inactivity; 30 targeted tests and phone/desktop browser checks pass for the threshold, activity reset, dismissal and existing restrictions. Desktop timing unchanged.
- [x] Restrict exit popup to desktop top-edge exit intent; remove scroll/tab-return triggers and shorten both messages.
- [x] 19 targeted tests pass; desktop/phone browser checks confirm no popup on ordinary scroll/tab-return, desktop exit once per visit, no automatic touch exit, and the shorter help bubble with its WhatsApp link and close button.

## Everyday and square scarves
- [x] Accept everyday and square scarves as main categories in product creation and quick edits; expose their catalog pages and retain existing WhatsApp content.
- [x] Automatic combined everyday/square 2+1: cheapest free per three, no double discounts on the qualifying group, recalculated on quantity changes; shared server/browser pricing, mobile/desktop cart and checkout checks passed with simulated cart items. 287 tests passed, 2 existing integration tests skipped; order handler deployed. No real order or email sent.

## Shop scarf color cards
- [x] Extend the same display-only color cards to scarf category pages; all three scarf categories open matching selected colors/photos on phone and desktop, while volumizers stay unchanged. Eight targeted tests passed.
- [x] Split scarf cards on `/shop` only; original products, stock, prices and Merchant feed are untouched; each color links to the existing selected variant.
- [x] Matching loaded photos, variant selection/reload and purchase dialog checked on desktop/mobile; home cards and unchanged standalone category checked in browser. 271 tests passed, 2 existing integration tests skipped. Unlinked colors show a missing-photo note rather than another color's photo.

## Shop home and internal reminders app
- [x] Main-domain `/` moves visitors to `/shop` while reminders stay at `/app`; legacy app sections and parasha links plus campaign parameters keep their destinations.
- [x] App menus, sign-in return, sharing, installation, purchase emails and notifications target `/app`; four related server functions deployed. Desktop/phone routing checks and the full test suite pass; shop design and content are unchanged.

## Affiliate period filters
- [x] Add today, 7-day, 30-day, 90-day and all-time reporting to affiliate and Tohar campaign statistics, using the Israel calendar and preserving manual reset cutoffs.
- [x] Persist the selected period in the admin URL; 12 targeted tests and desktop/phone browser checks passed with simulated admin reports, without changing real shop activity.

## Tohar category links
- [x] Add dedicated scarf and volumizer links beside Tohar's admin totals, with separate visits, carts, paid purchases and commission.
- [x] Preserve the category through checkout and TOHAR coupon attribution without double-counting; 244 tests pass. Preview links render 14 scarves and 5 volumizers; admin reporting is covered with simulated admin data and starts with new activity.

## Browser compatibility
- [x] Night mode: the fixed virtual-fitting bar has a solid black base so page content no longer shows through; small dismissible night-mode notice recommends day mode (owner's request).
- [x] Owner: Samsung by day must look like Chrome. The Samsung palette now applies only while forced night mode is detected (white-pixel canvas check); day mode gets the normal gold/cream fills and white scrolled header. Detection itself can only be confirmed on a real Samsung phone.
- [x] Solid gold text replaces transparent gradients throughout shared headings and inline shop/gift/about labels; gold buttons have brighter stops, fallback backgrounds and dark ink instead of white. Browser checks cover reminders, shop, gift-card and about with Samsung user-agent; actual forced night mode is not emulated.
- [x] Owner confirmed night mode is on and gold fills still turn dark red, logo vanishes on the scrolled white header. Samsung Internet now gets black + gold-outline controls and a header that stays black (detected in <head>); other browsers unchanged. Checked with Samsung user-agent only.
- [x] Samsung-only palette cleanup: transparent gold-outlined controls avoid grey button paint; cream sections become neutral black with gold/warm-white content instead of olive. Other browsers unchanged.
- [ ] Owner to confirm on her Samsung phone in night mode after publishing; the browser's forced color transformation cannot be disabled by site code, and the sandbox cannot emulate it.
- [x] Remove Samsung-to-Chrome redirects and blocking notice; declare the authored dark palette with standard color-scheme.
- [x] Samsung user-agent in light/dark preferences and desktop shop open product selection without notice/redirect; authored colors match. Actual Samsung forced night mode and other browser engines were not exercised.

## Affiliate statistics reset
- [x] Add per-link reset confirmation and admin-only cutoff; preserve orders, attribution and other links.
- [x] Database rollback check covers reset, new activity, other links, preserved history and nonadmin denial; 12 tests pass. Desktop/mobile controls checked with simulated admin data (owner session lacks admin role); no real link reset.

## Club email code return (15 December)
- [x] New and returning club emails render hosted codes, including missing/fallback redirects and email preview; explicit reminders-account signup retains its confirmation link.
- [x] 29 targeted tests passed; desktop/mobile club code-entry and invalid-code handling stay on /club (auth responses simulated).
- [ ] Verify a fresh code arrives in the real inbox after publishing; no real email was sent in this check.

## Selected security findings (15 December)
- [x] Protect club signup against historical automatically confirmed password accounts; actual server rejection verified in browser, email-code proof unit tests pass.
- [x] Protect saved checkout details with database-side email-code proof; real confirmed session without proof receives no details, 23 targeted tests pass. Real inbox code delivery not exercised.
- [x] Bind first-purchase club discount and personal coupons to code-verified email ownership; eligibility and deployed order handlers use the same proof. 38 tests pass. Browser checks cover phone/desktop invalid code and full-price guest submission (simulated order), a real non-OTP session denied eligibility, simulated code success and email-change removal. Live handler refuses an unverified claim (403) and lets guests reach product validation (409); no real order/email created.
- [ ] Real inbox-code completion at checkout awaits publishing the updated page and a fresh code request.

## Launch banner polish
- [x] Removed sideways collection scrolling; refined black-and-gold offer with gold discount, crown and metallic CTA. Verified 320/384/1280px layouts without overflowing elements or runtime errors; product button scrolls without changing URL.

## Club signup code verification
- [x] Hosted code required in page/footer/popup before server-verified matching email may join; mandatory consent, fitting email entry and checkout eligibility preserved
- [x] 20 tests passed; all three forms checked phone/desktop, invalid code rejected; real hosted code request accepted and send event recorded. Both email templates render code without verification link. Completion and fitting return verified with a real test session and simulated OTP response; membership and consent read back. Real inbox code entry and resend delivery remain unverified.

## Virtual try-on entry
- [x] Switched fitting to supported Flash Lite Image plus streamed Lite styling advice; two paired classic/tails comparisons produced inspectable single-person results, measured about 0.14 credits total versus 0.275. Real test-member UI generation/advice and second-attempt quota block passed on mobile; desktop entry checked, 12 tests passed, no runtime/build errors. Production billing savings not yet measured.
- [x] Daily quota now hashes normalized club email instead of IP; 10 tests passed including independent emails, case/space normalization and next-day reset. Real member generation succeeded despite prior connection usage; second attempt blocked, reload retained entry, no runtime errors.
- [x] Replace open entry with server-checked email-only club eligibility, entry/registration and return to fitting; real member generated on mobile, nonmember refused, desktop entry and registration return/reload verified; 17 tests passed, no account session created
- [x] Reproduce missing signed-out actions and link the try-on dialog to the existing shop club registration
- [x] Open fitting to every visitor without login or membership; real signed-out catalog-photo generation succeeded, second request was blocked by the daily limit; phone/desktop dialog checked without overflow or runtime errors, 15 tests passed

## Simple shop filters
- [x] Add lightweight name, category, available-color and displayed-price filters to the shop and category pages
- [x] Verified combined filters, empty results, reset and category selection with real products on phone/desktop; 13 tests passed, no overflow or runtime errors

## Color selection and quick purchase
- [x] Product cards and product pages show available colors after add-to-cart and quick-purchase clicks; explicit selection required, promotional popups do not interrupt selection
- [x] Direct checkout uses a separate session draft and preserves the cart; 17 tests passed and real product/color flows verified on desktop/mobile, including refresh and return to normal checkout; no order submitted

## Hosted payment link checkout
- [x] Owner-requested no-card checkout now visible for shop and gift cards; required name/email/phone fields mounted, submission disabled pending provider. 35 tests passed; desktop/mobile verified with real scarf cart and gift draft, no overflow/page errors and no order/gift creation requests even after forced form submission
- [x] Prepare reusable name/email/required-phone fields, validated no-card contact and payment-email contracts, and an unsent registered customer email template; leave live checkout and order functions unchanged
- [x] 36 preparation/pricing/club/app-gift tests passed; real scarf added to cart and existing checkout confirmed on desktop/mobile without overflow or page errors; unsent email rendered without a fabricated payment link; no order/payment/email submitted
- [x] Replace in-shop card entry with customer name, email and required phone; retain shipping details needed for physical orders
- [x] Superseded by owner's choice: shop orders open, saved unpaid; owner gets an email with a WhatsApp button to the customer, and the order-received screen offers the customer a ready WhatsApp message to the owner (0539419361); owner sends the payment link manually
- [ ] Gift-card purchases stay closed until the owner asks to open them with the same flow

## Inquiry contact fields
- [x] Add an editable name and shared phone validation to support/error inquiry forms
- [x] Verified invalid phones blocked in form and server (400); entered name and phone saved, owner email sent, success notice shown; mobile checked

## Club registration consistency and personal coupons
- [x] Diagnosed reported address: old verified auth account, no recent sign-in or club membership, OTP requests accepted but no email send events
- [x] Unified signup surfaces: verification first, personal coupon only after confirmed membership; current verified users can join without another link
- [x] Unique member-bound code enforced in live promo validation, order creation and order INSERT guard; shared WELCOME10 refused, anonymous legacy signup retired
- [x] Verified member UI, same code across club/footer/popup, two distinct codes, forwarded code rejected (403), anonymous redemption refused; member row reads back in DB
- [ ] Verify auth-link and confirmation email delivery for reported address after publishing signed auth email routes; current managed send has no delivery event
- [ ] Verify admin UI readback with an authorized admin session; available owner's session has no admin role (permissions unchanged)

## Club confirmation and mailing consent
- [x] Mandatory unchecked mailing consent in every signup form; verified false/null/legacy signup blocked and explicit approval succeeds, with existing-member access preserved
- [x] Existing-member detection verified inside shop popup and footer with owner's verified account; no repeat OTP requests, unknown addresses remain behind email verification
- [x] Explicit mailing consent in all club registration forms, stored only for verified email
- [x] Already-member notice and popup after verified identity (no anonymous email lookup); verified with owner's signed-in account
- [x] Membership confirmation with deduplication verified: owner's send event and welcome_sent_at match 2026-11-24 18:03:55 UTC; repeat club access does not send again

## Email-only shop club registration
- [x] Replace reminders signup with shop email-only registration in the club, popup, footer and checkout links
- [x] Verify real email request is accepted and verified account completes membership; inbox link delivery itself was not inspected

## Security fixes (chosen by owner)
- [x] Gift cards: created unpaid, emailed only after admin confirms payment; balance drops on use
- [x] Emails: order/gift card emails only for real orders/cards in the database; email sending line locked to the server
- [x] Order total: computed on the server from store prices, not from the browser
- [x] Turn off old Tranzila and Grow payment services

## Security fixes — round 2 (all remaining findings)
- [x] Admin tools verify the real session + admin role
- [x] No automatic admin by signup email
- [x] Club discount / join / saved details only for signed-in confirmed email (owner chose this)
- [x] Newsletter: no direct inserts, no "already subscribed" leak; no emails in auth logs
- [x] Card decrypt password moved to a project secret
- [x] Feedback / install forms bounded; giveaway direct inserts closed; leaked-password check on

## Shop functional test (22.11.2026)
- [x] Full shop test: products, cart, checkout, launch promo, club, gift cards, security probes
- [x] Gender prompt no longer blocks shoppers
- [x] Automatic stock on orders (owner chose yes)
- [x] WELCOME10 only on items outside the launch promo (owner chose)

## Meta Pixel (23.11.2026)
- [x] Pixel 693522684966854 on shop pages: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase (on order sent, real total, ILS — owner chose)
- [x] Consent (owner chose): no banner; pixel off in EU/UK/CH/Canada/unknown and with GPC

## Giving project "הכתר שלך – השמחה שלה" (23.11.2026)
- [x] Cream & gold banner on shop home + button to /giving
- [x] Line on product pages (5 ₪ per item)
- [x] /giving page with the story, how it works, privacy
- [x] Admin tracking: items sold (paid only), raised, spent, scarves/brides granted
- [x] Volumizers count too (owner chose)
- [x] Public brides counter on /giving, number only (owner chose)

## Per-page link previews (24.11.2026)
- [x] Upgrade site so /shop and the reminders app each show their own title/description when shared

## Giving project update (24.11.2026)
- [x] Mobile: giving banner moved above the scarves categories
- [x] 10 ₪ per item (site text, admin totals)

## Paid-ad links: everyday scarves (26.11.2026)
- [x] "מטפחות יום" campaign link added next to "כל המטפחות" and "נפחים" — opens /daily, keeps the affiliate id
- [x] Verified visit is recorded on /daily through the link; consent still decides whether the visitor is remembered

## Daily scarves banner
- [x] Enlarged the model photo in the /daily hero and the shop home card so it reads as the star of the banner
- [x] Replaced the "3 ב־120 ₪" claim with "2+1 מתנה" (buy 2, get one everyday scarf free) in banner, shop card, and /daily page title and description

## Shop benefits and post-purchase app gift
- [x] Remove shop app installation buttons and replace app banner with six icon-led reasons to buy
- [x] Include free reminders app link in customer order confirmation and activated gift-card emails
- [x] Verified shop on mobile/desktop, menu without installation CTA, app destination, and three intercepted email payloads; no real emails/payments sent, five tests passed (existing desktop hero hydration warning remains outside this change)

## Club welcome without coupon
- [x] Remove coupon from welcome template and public signup email data; leave checkout discounts unchanged
- [x] Render registered template with legacy coupon input to confirm it is ignored; 17 membership and pricing tests passed, no real email sent

## Removed club membership signup feedback
- [x] Check active subscriber state before welcome sending or signup success; preserve the anonymous resubscription block
- [x] Verified real removed address submission displays an error and keeps the form open; membership stays removed, no welcome resent; 12 tests passed

## Checkout club wording and existing-member access
- [x] Replace club coupon promise with first-purchase discount wording in checkout and its signup destination
- [x] Verified existing-member email entry with a real product in the cart on desktop/mobile, invalid-email feedback, shared customer email, and 18 registration/coupon/pricing tests; email-link delivery and inbox return were not exercised

## Inline club verification code
- [x] Replace checkout access link with hosted email code request and inline code verification; show codes in both existing-account and first-verification emails
- [x] Verified code request, invalid-code rejection, resend clearing, same-screen checkout and mobile/desktop layout with intercepted auth responses; 23 tests passed and both email templates render codes
- [x] Inbox-code flow superseded by the owner's email-only discount request; no checkout code or login link remains

## Email-only first-purchase club discount
- [x] Replace inline OTP with rate-limited email-only promotion eligibility, without exposing saved customer details or granting a session
- [x] Enforce 10% on first purchase only in place-order and an email-locked order trigger; pending orders reserve eligibility, cancelled/failed/refunded orders release it, no-stacking unchanged
- [x] Verified real cart on desktop/mobile: eligible existing email receives 10%, member with an existing order and unknown email receive none, private fields stay empty, no code or login; live order server rejects stale discount (409) before creating an order or sending emails
- [x] 21 tests passed; rollback order-insertion integration test retained but skipped because sandbox lacks required order access; concurrent submissions and a real payment were not exercised

## Influencer coupons
- [x] Add coupon ownership and admin creation/copy beside influencer links.
- [x] Verify coupon priority and one order owner in the real handler with isolated mocks; launch-only cart retains attribution without stacking. Admin creation/copy checked desktop/mobile with simulated admin data; paid-only statistics SQL unchanged.
- [x] Enabled TOHAR: extra 5% on launch-discounted evening scarves only. Live coupon validation and checkout checked without submitting an order; actual order handler tested with mocks. 229 tests pass (2 existing database tests skipped).

## TOHAR volumizers
- [x] TOHAR gives 5% off volumizers and retains evening-scarf discount. Real coupon validation and checkout show ₪5 off a ₪100 volumizer; 231 tests pass, including authoritative order handler, with no real order submitted.

## TOHAR automatic commission
- [x] Existing order payment status already feeds live commissions; add an explicit received-payment button with confirmation and a link to affiliate totals. Verify with isolated tests; never mark a real order paid during checks.
- [x] Owner clarified: only existing shop orders paid via WhatsApp links need manual payment confirmation; no new manual-order entry requested.
- [x] Enabled TOHAR at 5% in live data. Verified paid-only SQL calculation without shipping with three isolated fixture tests; 234 tests pass. Current eligible paid orders: zero.
- [x] Owner confirmed: 5% after discounts, excluding shipping.

## Order security with guest purchase kept (22 December)
- [x] Owner: guest purchase must stay. Email-code step removed from checkout; repeated sends of one checkout return the same order (request key, unique in the DB). 248 tests pass; live checks: direct order insert and stock change refused for guests, tampered quantity and unverified club claim refused, guest order reaches product validation. Browser guest checkout sends one order (order call simulated).
- [x] Owner decided: unpaid orders are never cancelled automatically; she cancels by hand and stock returns.
- [x] Owner decided: no order rate limit, so a real shopper is never blocked.
- [ ] Not possible now: verifying payment with a payment processor — none is connected; the owner marks orders paid by hand.

## Shop home and product-page clarity (23 December)
- [x] Replace the large launch banner and small header announcement with one prominent 20% evening-scarf message directly above the video.
- [x] Remove the home-page virtual-fitting and giving banners so categories follow the video directly; keep both features available elsewhere.
- [x] Highlight the giving project beside product-page purchase buttons; phone/desktop browser checks passed without overflow or clipped text.

## Category promotion labels
- [x] Show 20% on evening/special/premium and 2+1 on daily/long/square cards; verified at 360, 393 and 1280px.
- [x] Add saved admin editing for category offer text, including empty-text removal and photo-upload preservation. Twelve targeted tests pass; saving tested with simulated admin data, no real category content changed.
- [x] Owner confirmed category promotion editing is display-only; checkout rules stay unchanged.

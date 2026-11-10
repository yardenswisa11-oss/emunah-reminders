# Project rules

- Shop home-page banners live as self-contained components in `src/components/shop/` and are mounted from `src/pages/Shop.tsx` — keeps the large Shop page readable and each banner editable in isolation.
- Brand-specific colors (e.g. WhatsApp green) are added as HSL tokens in `src/index.css` + `tailwind.config.ts`, never hardcoded hex in components — keeps theming consistent.

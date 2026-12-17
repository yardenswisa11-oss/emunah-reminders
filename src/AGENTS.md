# src rules
- Samsung Internet gets `samsung-internet` on `<html>` from a head script (`useSamsungInternet.ts`); its overrides in `src/styles.css` keep neutral black + gold surfaces and transparent outlined controls — its night mode ignores `color-scheme` and repaints CSS colors, so fix it there, never with a redirect or notice.

# src rules
- Samsung Internet gets `samsung-internet` on `<html>` from a head script (`useSamsungInternet.ts`); its overrides in `src/styles.css` replace light fills with dark ones — its night mode ignores `color-scheme` and repaints light fills, so fix it there, never with a redirect or notice.

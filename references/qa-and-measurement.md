# Pre-launch QA and measurement

## Contents
1. The pass, in order
2. Accessibility traps that came up
3. SEO and sharing
4. Scripts

## 1. The pass, in order

1. `npx tsc --noEmit`, `npx eslint`, `npx next build` clean.
2. Run the production build locally (`next start -p 3100`), not dev.
3. Accessibility audit (axe) on every page at desktop, tablet and phone,
   with and without reduced motion: `scripts/audit.mjs`.
4. Hydration: load each page with reduced motion on and check the console
   for React #418/#425 (markup branching on a client-only value).
5. Keyboard: skip link, focus visible on every control, menu traps focus,
   modals close on Escape, film modal returns focus.
6. Seams: screenshots at 25/50/75% of every chapter hand-off, desktop and
   phone.
7. Performance: desktop throttled scroll, `phone-scroll.mjs`,
   `gpu-layers.mjs`, `first-load.mjs` (see `performance.md` §7 targets).
8. 404 page, `robots.txt`, `sitemap.xml`, OG/Twitter images, JSON-LD
   validated, favicon/apple icon, canonical URLs pointing at the real domain
   (`SITE_URL` env in production or the sitemap shows localhost).
9. Forms: validation messages, honeypot, "not configured" state when the
   email service keys are missing (answer 503 and say sending isn't set up,
   never pretend it sent).
10. Content: no placeholder leaks (`[LIKE THIS]` never visible in
    production), no invented facts, real social links only.

## 2. Accessibility traps that came up

- `label-content-name-mismatch`: a decorative "Play" tag inside a button
  whose accessible name differed; `aria-hidden` on the tag wasn't enough.
  Move the decorative element outside the button (absolutely positioned,
  `pointer-events-none`).
- Contrast: muted numbers at `silver/70` minimum on black; steel only for
  large text.
- Every looping film needs a pause control or must stop under reduced
  motion (WCAG 2.2.2); decorative video is `aria-hidden`.
- Split-word headlines: keep the full sentence for screen readers
  (`sr-only` heading text, split visuals `aria-hidden`).

## 3. SEO and sharing

- Metadata: title template `%s | Brand`, description, OG image 1200×630,
  `metadataBase` from `SITE_URL`.
- JSON-LD `Organization` (+ founder, `sameAs` from real socials) and
  `WebSite`.
- Sitemap from the content file (home, contact, each case with its poster).

## 4. Scripts

All in `scripts/`, Node 22+ and Chrome (set `CHROME=` if not in
/Applications). They drive headless Chrome over the DevTools protocol.

| Script | Run | Tells you |
|---|---|---|
| `audit.mjs` | `node audit.mjs out/ "/,/contact" "" http://localhost:3100` (from the project root, `npm i -D axe-core`) | axe violations, console errors, failed requests, LCP/CLS per page × size |
| `first-load.mjs` | `node first-load.mjs http://localhost:3100/ after [iphone\|desk] [w] [h]` | FCP, LCP, intro open, load, bytes by type, biggest downloads with timing (4G + 4× CPU, cache off) |
| `phone-scroll.mjs` | `node phone-scroll.mjs out/ http://localhost:3100` | swipe-through frame times, errors, screenshots (Instagram UA, touch, 4× CPU) |
| `gpu-layers.mjs` | `node gpu-layers.mjs http://localhost:3100` | composited layers and estimated memory at points down the page, biggest layers with compositing reasons |

Compare before/after on the same machine and conditions, and compare the
live site against the local build to separate code from hosting effects.
Report numbers in plain words ("the intro now opens at 3.7 s instead of
5.2 s on a 4G phone").

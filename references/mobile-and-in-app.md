# Phones and in-app browsers

Most visitors arrive from a link inside Instagram, LinkedIn or TikTok, which
open it in their own small browser (a WebView): less memory, toolbars that
slide constantly, often mobile data. Three bugs showed up only there.

## Contents
1. Chapters jumping as toolbars slide
2. The page reloading near the end (graphics memory)
3. Slow first load on mobile data
4. Phone layout details
5. Testing

## 1. Chapters jumping as toolbars slide

Symptom: sections jump or re-stick while scrolling, worst in in-app browsers.
Cause: the toolbars change `window.innerHeight` on almost every change of
scroll direction; anything positioned from `innerHeight` (sticky tops,
scroll-progress maths) re-computes and jumps.

Fix (`assets/components/viewport.ts`): measure a hidden fixed probe with
`height: 100svh` (the small viewport: toolbars shown), and only re-measure
when the **width** changes (rotation) on coarse pointers. Use
`stableViewportHeight()` and `onStableViewportChange()` for layout: chapter
sticky tops, the hero's scroll progress, anything sized to "one screen".
In CSS, size held screens and spacers with `svh`; use `lvh` only for overlays
that must cover the largest viewport.

## 2. The page reloading near the end

Symptom: on phones, as the visitor nears the last slides, the page glitches
and reloads itself. Cause: the browser ran out of graphics memory and killed
the page; in-app WebViews have the smallest budget. At 3× pixel density every
composited layer costs width × height × 9 × 4 bytes.

What OUTLINE had, and the fix:
- ~250 permanent `will-change: transform` layers on revealed headline words
  → removed (layers only during motion).
- Chapter-sized GPU layers at every seam → desktop only (`(pointer: fine)`).
- A dim overlay as tall as each chapter → one screen tall.
- Faded window frames still present → `autoAlpha` so they leave the layer
  tree.

Result: 210–309 layers → 63–89 on a phone scroll. Measure with
`scripts/gpu-layers.mjs` (biggest layers, their reasons, will-change count).
Budget rule of thumb: keep the total of drawn layers well under ~1 GB at 3×
DPR in that script's estimate, and no single layer taller than a few
screens except the document itself.

## 3. Slow first load on mobile data

- Portrait phones get a 900×1080 centre-crop H.264 film (1.6 MB vs 10.4 MB).
- Defer everything that isn't the first screen (see `performance.md` §6).
- Intro deadline counted from navigation start, brisk finish after the
  deadline, open onto the poster if the film is late (`motion-system.md` §5).
  4G phone: intro open 5.2 s → 3.7 s.

## 4. Phone layout details

- A sticky bottom CTA bar (liquid glass) with the primary action; content
  gets bottom padding so it isn't hidden.
- Touch: hover effects have in-view equivalents (clips play in view).
- `100svh` for full-screen sections; safe-area insets on fixed bars.
- The chapter window is narrower on phones (side 6% instead of 14%), and the
  content's depth offset smaller.
- Quality tier "low" on phones: static or lighter versions of shaders.
- Fonts large enough (body ≥ 16 px), tap targets ≥ 44 px.

## 5. Testing

- `scripts/phone-scroll.mjs out-dir http://localhost:3100` — Instagram Android
  UA, 390×844 @3×, touch, 4× CPU: frame times over a full swipe-through,
  JS errors, screenshots per swipe (tile them into a sheet and look).
- `scripts/gpu-layers.mjs http://localhost:3100` — layer memory at points
  down the page.
- `scripts/first-load.mjs <url> label` — cold load on throttled 4G + 4× CPU
  with an iPhone Instagram UA: FCP, LCP, intro open time, bytes by type,
  biggest downloads with start/end times.
- Real devices beat emulation: Safari on iPhone needs Xcode's Simulator
  (`xcode-select` pointing at Xcode.app) or a physical phone. Say clearly
  what was emulated and what wasn't.

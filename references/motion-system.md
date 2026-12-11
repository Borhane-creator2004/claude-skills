# Motion system

## Contents
1. One tempo
2. Chapter seams (the hand-off)
3. Pinned hero and the first chapter
4. Text reveals
5. Preloader
6. Route curtain (page to page)
7. Scroll inertia and ambient loops
8. Reduced motion

## 1. One tempo

Every scrubbed timeline uses `SCRUB = 1`; every entrance staggers on
`BEAT = 0.08`; the same three easings everywhere (see `architecture.md`).
Lenis smooths the scroll, so GSAP's scrub only needs a small cushion. Lenis
is stepped from Motion's `frame.update` and feeds `ScrollTrigger.update`, so
the scroll position and every scroll-linked transform land in the same frame
(two rAF loops = half-frame judder). Re-run `ScrollTrigger.refresh()`
(debounced) whenever the document height changes (fonts, images, sections
switching layout); stale triggers leave chapters stuck half open.

## 2. Chapter seams

Copy `assets/components/chapter.tsx` (needs `lib/viewport.ts`, `lib/motion.ts`).
Each chapter:

- **In (`reveal`)**: rises over the previous one inside a window that widens
  from ~72% (desktop) / ~88% (phone) to full bleed as it reaches the top. The
  window is the sticky pin scaled on the GPU (`scaleX`), never a clip-path
  (clip-path repaints the whole section every frame). Its contents are
  counter-scaled in Y to match `scaleX` exactly (`[data-unscale]`, synced on
  every update and refresh) so the whole slide scales evenly and the window's
  edges never slice through a headline. The content trails slightly (y
  offset easing out) for depth. Hairline window edges ride in and fade with
  `autoAlpha` (hidden outright at the end, not just transparent).
- **Hold (`hold`)**: at its end, the chapter sticks for one screen while the
  next rises over it; it settles back (`scale 0.94`) and dims (a one-screen
  black overlay to 0.72), so nothing scrolls away into a gap. The held screen
  is a real spacer element (`h-[100svh]`), because a sticky box only travels
  within its parent's content box.
- `overlap` pulls each chapter up by one screen so layout length is
  unchanged.
- Sticky top = `min(0, stableViewportHeight − height)` (stick when the
  chapter's bottom meets the screen's bottom), recomputed on resize of the
  element and on stable-viewport changes only (see `mobile-and-in-app.md`).
- Off screen (IntersectionObserver, 25% margin) the pin gets `data-idle`,
  and CSS pauses every animation inside it:
  ```css
  [data-idle] *, [data-idle] *::before, [data-idle] *::after { animation-play-state: paused !important; }
  ```
- GPU layers (`will-change`) are added only while a chapter moves, removed
  `SCRUB + 0.25 s` after it stops, and only on fine-pointer devices.

Rules learned at the seams:
- Animate transforms and opacity only. Never clip-path or filter on a
  full-screen element in a scrubbed scene.
- No opacity crossfade between scenes; hand-offs are spatial.
- Don't `backdrop-filter` anything inside a moving chapter (it flickered at
  a seam in Chromium); use pre-tinted "still glass" (solid rgba + rim) there.
- Check every seam at 25/50/75% with screenshots before saying it's done.

## 3. Pinned hero and the first chapter

The hero sits in a tall wrapper (`h-[500svh]`) with a sticky child, so it
stays on screen while the first chapter (`bare`, `overlapBy="-500svh"`,
`reveal={false}`) paints its own layers over it: OUTLINE's reeded glass pane
rises in front of the hero film, turns its flutes to 45° at the cut, clears
for the team line, then slides off left. The hero dims and darkens under it
(a scroll-linked opacity overlay plus a shade element the chapter drives).
Read the hero's scroll progress with the stable viewport height, not
`innerHeight`.

## 4. Text reveals

- Split headlines into words, measure which visual line each word sits on
  after layout, and reveal a line at a time through an overflow mask (rise
  ~100% with expo-out), not a long word-by-word ripple.
- OUTLINE signature: headlines land as a hollow outline (text stroke) and
  fill along 45° with a texture pinned to the viewport. Don't leave any word
  permanently hollow.
- Body copy lands one tone darker (Steel) and develops to Silver; one key
  phrase in Frame White. Numbers roll like a counter. Labels slide out of
  their hairline.
- `viewport: { once: true, margin: "0px 0px -6% 0px" }`; never re-hide text
  when scrolling back up.

## 5. Preloader

Copy `assets/components/preloader.tsx` + `intro.ts` + `intro-boot.ts` (adapt
the logo import and content). Behaviour:

- The logo draws as an outline in step with **real** progress (fonts, hero
  poster, hero film `canplay`, window load), counted 000→100 with a REC
  timecode opposite; then fills, slides together along the cut, locks, a
  band of light crosses, and the screen splits along the cut, each half
  carrying its piece away to reveal the hero.
- Repeat visit in the session: the symbol is already whole and opens in
  ~0.4 s. Reduced motion: no intro.
- Timing: earliest open 1.05 s; deadline 2.3 s **counted from navigation
  start** (`Math.max(0, ms - performance.now())`), not from when the script
  woke up (on a slow phone that alone was 2 s). Past the deadline the lock
  and light pass are shortened (600 ms) and the hero opens on its poster.
- The hero and everything heavy (3D chunks) wait for `data-intro="done"` /
  the `outline:intro` event.
- All per-frame updates write the DOM directly (no React renders while
  loading); the split moves on transforms only.

## 6. Route curtain

Between pages, a 45° sweep covers the screen (polygon clip on a fixed
overlay, the only clip-path animation, on a small fixed layer), shows the
destination's index and name, and lifts on the new page. A case card opens
from its own picture's rectangle. Expose a `data-curtain` attribute so
entrance animations wait until the curtain clears.

## 7. Scroll inertia and ambient loops

- `useScrollInertia()`: scroll velocity through a critically damped spring
  (stiffness 90, damping 30, mass 0.9); content trails up to ~26 px on fast
  scrolls. Gate every per-frame effect with `useNearScreen()` (ref-based,
  no re-renders) so off-screen elements write nothing (see
  `assets/components/inertia.tsx`).
- Ambient loops (rings, orbits, marquees) keep a slow drift of their own and
  only run when near the screen.

## 8. Reduced motion

- Use GSAP `matchMedia` with `(prefers-reduced-motion: no-preference)` around
  every scrubbed timeline.
- Markup that differs by reduced motion must use `useReduceSafe()` (false on
  the server and first client render), or React throws a hydration error
  (#418) and discards the server HTML.
- Reduced motion: no intro, no smoothing (Lenis kept but not smoothing so
  scroll-locking still works), films paused on their posters, static glass.

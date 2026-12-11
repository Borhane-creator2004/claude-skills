# Performance

The site "lagged" and "glitched in some slides" until these rules were
applied. Each came from a trace, not a guess. Measure first
(`qa-and-measurement.md`), fix the biggest cost, measure again, report
numbers.

## Contents
1. Never force layout in a frame loop
2. Only animate what can be seen
3. GPU layers: only while moving
4. Canvases and shaders
5. Paint traps
6. Loading order
7. Results to aim for

## 1. Never force layout in a frame loop

Reading `scrollY`, `innerHeight`, `scrollHeight`, `offsetHeight` or
`getBoundingClientRect()` inside rAF, a scroll handler or a Motion/GSAP
`onUpdate` forces the browser to recalculate layout right after an
animation changed styles. Use the cached values in
`assets/components/viewport.ts` (`scrollTop()`, `viewportHeight()`,
`pageHeight()`, `stableViewportHeight()`), updated by scroll/resize events
and a ResizeObserver. The same goes for shaders that map a video element:
measure its rect on resize, not every frame.

## 2. Only animate what can be seen

- `useNearScreen()` (ref, no re-renders) gates every scroll-velocity or
  per-frame effect; off screen they rest and write nothing (an unchanged
  Motion value writes nothing).
- Marquees, rings, orbits and glints only run when near the screen.
- `[data-idle]` on off-screen chapters pauses all CSS animations inside them
  (each running one repainted its whole chapter every frame).
- Writes that would be the same value are skipped (the chapter's scale sync
  ran for every chapter every frame until it compared with the last value).

Result on OUTLINE: off-screen style recalcs dropped from >5,000 to ~400 per
scroll segment; JS during the Problem/Work scroll fell ~60%.

## 3. GPU layers: only while moving

- `will-change: transform` permanently on many elements (every revealed
  headline word had it, ~250 layers) wastes graphics memory and, on phones,
  crashes the page (see `mobile-and-in-app.md`). Remove it once an entrance
  is done; GSAP/Motion promote during the tween anyway.
- Big moving surfaces (a chapter scaling at a seam) get `will-change` only
  for the duration of the move and lose it shortly after, so text is drawn
  sharp at rest. Desktop only.
- Elements faded to 0 should be `visibility: hidden` (GSAP `autoAlpha`) so the
  browser drops their layer; faded-but-present layers get merged into huge
  tall layers.
- Overlays sized to the whole chapter (thousands of px tall) become giant
  layers: size them to one screen.

## 4. Canvases and shaders

- DPR 1 (or ≤1.5) for full-screen effects; cap secondary effects at ~30
  draws/s; stop drawing and hide the canvas when off screen or idle.
- Bake masks/opacity/fades into the pixels (a weight table in the draw loop)
  instead of CSS `mask-image` or opacity over a canvas, which re-composites
  every frame.
- Clear a silent canvas once, not every frame.
- One WebGL context per effect at most; lazy-load three.js chunks and mount
  after the intro.

## 5. Paint traps

- `backdrop-filter` on elements inside moving or rotating layers: expensive
  and flickered at seams. Use pre-tinted still glass there.
- clip-path animation on large elements: repaints every frame; use scale
  transforms (the chapter window is a `scaleX`).
- Animated `filter: blur()` on text: rejected visually and expensive.
- Large `box-shadow` on moving cards: put the shadow on a static sibling.

## 6. Loading order

- Hero poster first (`preload`, `fetchPriority: "high"`), then the hero film,
  fonts; everything else waits:
  - three.js chunks (glass, 3D logo) after `data-intro="done"`;
  - below-the-fold posters and clips when ~1.5 screens away;
  - images from the 404 page must be `loading="lazy"` (they were preloaded on
    every page: 1.1 MB).
- Fonts: one variable family (`display: swap`), secondary families with
  `preload: false`.

## 7. Results to aim for

- Desktop, 4× CPU throttle: scroll frames median ≈16.7 ms, few >50 ms.
- Phone emulation (390×844, 4× CPU, touch): median 16.7–33 ms, no long
  stalls, no JS errors.
- First load on 4G phone emulation: first paint < 1.3 s, intro open ≈ 3.5–4 s
  worst case, images on first screen < 0.3 MB.

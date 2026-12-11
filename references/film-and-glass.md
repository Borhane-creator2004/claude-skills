# Film and glass

## Contents
1. Hero film ladder
2. Background loops and work clips
3. Reeded glass over live video
4. CSS glass recipes
5. Live 3D glass logo
6. Quality tiers and WebGL lifecycle

## 1. Hero film ladder

Render or grade one master (4K, 24 fps, 8–12 s seamless loop; OUTLINE's is a
Blender render of the glass symbol — see the `blender-skills` and
`blender-automotive-skill` methods). Then run:

```bash
scripts/make-hero-ladder.sh master.mp4 public/media/hero hero-v1
```

Sources in order (the browser takes the first that matches media + type):

```ts
const BIG = "(min-width: 1800px), (min-width: 1200px) and (min-resolution: 1.5dppx)";
const MID = "(min-width: 900px)";
[
  { src: "hero-v1-2160.av1.mp4", type: 'video/mp4; codecs="av01.0.13M.10"', media: BIG },
  { src: "hero-v1-1440.av1.mp4", type: 'video/mp4; codecs="av01.0.12M.10"', media: MID },
  { src: "hero-v1-1440.mp4",     type: 'video/mp4; codecs="avc1.640032"',   media: MID },
  { src: "hero-v1-1080.av1.mp4", type: 'video/mp4; codecs="av01.0.08M.10"' },
  { src: "hero-v1-phone.mp4",    type: 'video/mp4; codecs="avc1.640028"', media: "(max-width: 767px) and (orientation: portrait)" },
  { src: "hero-v1-1080.mp4",     type: 'video/mp4; codecs="avc1.640029"' },
]
```

Lessons:
- AV1 files were 1–3 MB; uncapped H.264 fallbacks were 10–19 MB and held the
  first load on Safari (most Macs, iPads, older iPhones lack AV1). Cap H.264
  (crf 21 + maxrate 3M/4.5M); SSIM vs. the old files was 0.98, invisible.
  No 4K H.264 at all.
- Portrait phones only see the centre strip: a 900×1080 centre crop is 1.6 MB.
- `+faststart` (moov first) on every file.
- Preload the poster with `fetchPriority: "high"` (React `preload()` in the
  page); the film element uses `preload="auto"` only for the hero.
- Media URLs are cached for a year by the CDN: **change the file name** when
  a file changes (`hero-v6-...`).
- Use `assets/components/ambient-video.tsx`: plays only while visible,
  below-the-fold films download nothing until a screen away.

## 2. Background loops and work clips

- WebM + MP4, `preload="none"`, poster attribute set only when the clip is
  ~1.5 screens away (browsers fetch posters eagerly and they competed with the
  hero film), play only in view; hover-to-play on desktop, in-view on touch.
- Real footage at native resolution; never frame-interpolated loops.
- A "development" look for media (monochrome draft developing to colour) is
  a CSS filter transition on enter, run once.

## 3. Reeded glass over live video

`assets/components/reeded-glass.tsx`: one full-screen fragment shader
(raw three.js, orthographic quad) that samples the hero `<video>` as a
texture, mapped exactly to where the element sits (its object-fit: cover crop
and transforms), so clear glass matches the page pixel for pixel. Each flute
is a cylindrical lens (compresses the strip behind it, darkens to its sides)
and a prism (7-wavelength spectral split toward its edges). A soft diagonal
light rakes across (cursor-steered, drifting on its own) with spectral
sparkles on flute edges; flutes are individually irregular; a thick
prismatic bevel on the rising edge; one light sweep at the key beat.
State (`rise`, `count`, `angle`, `amt`, `prism`, `exit`, `sweep`) lives in a
ref driven by the chapter's scrubbed GSAP timeline and is read every frame.

Rules: render on the same clock as the scroll (the shader reads state in its
own rAF that Lenis also drives; a separate clock flickered); cache `scrollY`
from the scroll event; hide the canvas (`visibility`) when idle; mount it
(and fetch its three.js chunk) only after the intro has opened.

## 4. CSS glass recipes

Small glass over moving pictures (play tags, chips, mobile dock):
```css
@utility liquid {
  background-color: rgb(26 26 30 / 0.3);
  background-image: radial-gradient(130% 85% at 50% -25%, rgb(255 255 255 / 0.2), transparent 58%),
    linear-gradient(180deg, rgb(255 255 255 / 0.05) 0%, rgb(255 255 255 / 0) 45%, rgb(255 255 255 / 0.08) 100%);
  backdrop-filter: blur(16px) saturate(1.8) brightness(1.06);
  box-shadow: inset 0 1px 0.5px rgb(255 255 255 / 0.5), inset 0 -12px 20px -16px rgb(255 255 255 / 0.35),
    0 0 0 1px rgb(0 0 0 / 0.22), 0 14px 32px -16px rgb(0 0 0 / 0.65);
}
```
Opaque panels and stacked cards (nothing bleeds through while moving):
```css
@utility glass-flat {
  background-color: #141417;
  background-image: radial-gradient(120% 60% at 50% 120%, rgb(255 255 255 / 0.06), transparent 60%),
    linear-gradient(180deg, rgb(255 255 255 / 0.05), rgb(255 255 255 / 0) 40%);
  box-shadow: inset 0 1px 0.5px rgb(255 255 255 / 0.18), inset 0 -1px 0 rgb(255 255 255 / 0.05),
    0 0 0 1px rgb(0 0 0 / 0.5), 0 30px 70px -30px rgb(0 0 0 / 0.85);
}
```
Light button: `pearl` (white → #f1f0ec → #d9d8d3 gradient, inner top light,
inner bottom shade, outer hairline). Nav once scrolled: `nav-glass`
(blur 18px, saturate 1.7, bottom hairline).

Keep backdrop-filter panes few and small: each re-blurs what moves under it.
Inside moving chapters use still glass (no backdrop-filter).

## 5. Live 3D glass logo

React Three Fiber + drei `MeshTransmissionMaterial`: the logo's master SVG
paths extruded with a soft bevel; graphite attenuation tint (smoked glass);
a studio of `Lightformer` strips (no HDRI download) plus one faint accent
card; a point light following the cursor; AgX tone mapping like the Blender
films; camera FOV 15° at a distance where 160 units fill the canvas so 100
units = the logo box and the live glass lines up with its image fallback.
Pieces fly in from depth along the cut, untwist as they lock.

- Lazy-load the chunk with `next/dynamic` (`ssr: false`); prefetch it on idle
  **after the intro**, mount it when within ~2 screens.
- Adaptive frame rate (PerformanceMonitor → 60/30 fps), DPR capped, render
  nothing when off screen; image pieces are the fallback on the low tier,
  without WebGL, and under reduced motion.
- Handle `webglcontextlost/restored`; never call `loseContext()` in cleanup
  (React StrictMode remounts and the context stays lost).
- The client rejected a page-wide persistent live logo and the logo as a
  spectacle in several chapters: keep it to the hero film and one closing
  moment.

## 6. Quality tiers and WebGL lifecycle

`assets/components/quality.ts`: tier "high" | "low". Low immediately for
phones/small tablets (coarse pointer and short screen side < 820), ≤2 GB
memory, ≤2 cores, or Data Saver; otherwise a 90-frame fps probe after load
drops to low under 40 fps (only ever drops, never measured while hidden).
Heavy decorative effects read the tier and step aside for static or
pre-rendered versions. Every canvas: DPR ≤ 1–1.5, ≤30 draws/s for secondary
effects, hidden and not drawn when off screen, opacity and masks baked into
pixels instead of CSS masks over a canvas.

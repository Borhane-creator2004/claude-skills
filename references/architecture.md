# Architecture

## Contents
1. Stack
2. Folder layout
3. Content file and placeholders
4. Page composition
5. Global frame (layout)
6. Tokens and CSS utilities
7. Next.js 16 specifics

## 1. Stack

- **Next.js 16 App Router** (Turbopack, `cacheComponents: true`,
  `output: "standalone"`), React 19, TypeScript.
- **Tailwind CSS v4** with `@theme` tokens and `@utility` classes in
  `globals.css`.
- **Lenis** smooth scroll, stepped from Motion's frame loop (one clock for
  scroll and every scroll-linked transform).
- **GSAP + ScrollTrigger** (scrubbed timelines) for chapter seams and pinned
  scenes; **Motion** (`motion/react`) for component entrances, springs and
  scroll-velocity effects.
- **three.js** (raw for full-screen shaders; React Three Fiber + drei for the
  3D logo), loaded lazily.
- Media: ffmpeg-encoded films (AV1 + H.264), WebP/JPEG stills, posters.

Before writing Next.js code, read the relevant guide in
`node_modules/next/dist/docs/`: this version differs from older training
data (e.g. reading `cookies()` must sit inside `<Suspense>` with Cache
Components; `PageProps<"/route">` / `LayoutProps<"/">` global types).

## 2. Folder layout

```
src/
  app/            layout.tsx, page.tsx, contact/, work/[slug]/, not-found.tsx,
                  robots.ts, sitemap.ts, opengraph-image.jpg, api/ (forms)
  components/
    brand/        logo (master paths), preloader, cursor
    motion/       chapter, reveal, inertia, route-curtain, page-transition
    glass/        reeded-glass, lens-surface, glass-logo-3d
    film/         ambient-video, loop-video, film-player (modal)
    sections/     hero, manifesto, problem, work, process, services, ...
    layout/       nav, footer, mobile-cta, smooth-scroll, site-frame
    ui/           button, section-header
  content/site.ts every word, link, media path and number on the site
  lib/            viewport, quality, motion tokens, intro, curtain, utils
public/media/     hero/, posters/, glass/, studio/ (versioned file names)
```

## 3. Content file and placeholders

All copy, links and media paths live in `src/content/site.ts`, typed. Values
not known yet are written `"[LIKE THIS]"` and checked with:

```ts
export const isPlaceholder = (v: string) => v.trim().startsWith("[");
```

Components hide or neutralise placeholder values (no `mailto:[EMAIL]`, no
social icon for `[X URL]`, no JSON-LD field). This keeps the site shippable
before every fact is in, without inventing anything.

## 4. Page composition

```tsx
<PageTransition>
  {/* Hero pinned for the whole studio chapter: the glass rises over its film */}
  <div className="relative h-[500svh]"><div className="sticky top-0"><Hero /></div></div>
  <Chapter reveal={false} overlapBy="-500svh" bare><Manifesto /></Chapter>
  <Chapter><Problem /></Chapter>
  <Chapter><Work /></Chapter>
  ...
  <Chapter hold={false}><Cta /></Chapter>
</PageTransition>
```

`Chapter` (copy `assets/components/chapter.tsx`) gives every seam the same
hand-off; see `motion-system.md`. Several small sections can share one
chapter.

## 5. Global frame (layout)

The root layout holds the frame: skip link, Lenis, film modal provider, nav,
`<main>`, footer, mobile CTA bar, chapter nav, and overlays (preloader, route
curtain, cursor, grain). If a route must render without that frame (an
internal tool page, say), wrap the frame in a small client component that
checks `usePathname()` and renders just `<main>{children}</main>` for that
route, rather than restructuring into multiple root layouts (which forces a
`global-not-found` and loses the styled 404).

Head: an inline boot script that runs before paint (reduced motion → skip the
intro; repeat visit in the session → short intro), and JSON-LD for
`Organization` + `WebSite`, built from the content file, skipping
placeholders.

## 6. Tokens and CSS utilities

- `@theme`: reset colours (`--color-*: initial`) and define only the brand's
  (black, graphite, surface, steel, silver, white, crimson, crimson-light,
  glitch). Fonts: Inter with the `opsz` axis as the display face; a mono
  font loaded with `preload: false` if only one widget uses it.
- `@utility` classes: `shell` (page width), `grid-12`, type scale
  (`text-h1`…`text-meta`), glass family (`glass`, `glass-blur`,
  `glass-flat`, `liquid`, `nav-glass`, `pearl`), `cut-corners`,
  `link-draw`. Full recipes in `film-and-glass.md`.
- **Gotcha:** in Tailwind 4, a plain CSS rule whose class starts with `text-`
  in globals.css is silently dropped. Define type styles with `@utility`, and
  add each new `text-*` utility to tailwind-merge's `font-size` group in
  `cn()` or `cn()` will drop it next to a colour class.
- Motion tokens in `lib/motion.ts`: `SCRUB = 1` (every scrubbed timeline's
  catch-up, the same page weight everywhere) and `BEAT = 0.08` (the stagger
  tempo). Easing family: expo-out `[0.16,1,0.3,1]` for arrivals, glide
  `[0.65,0,0.35,1]` between states, critically damped spring for physical
  things.

## 7. Next.js 16 specifics that bit

- `next dev` sometimes stops picking up globals.css edits: restart it (and
  check the `text-*` gotcha first).
- With Cache Components, per-request reads (`cookies()`, `searchParams`) go
  inside `<Suspense>`; a page can opt out with `export const instant = false`.
- Images in `app/not-found.tsx` get React preload hints on **every** page
  (the not-found boundary rides with each payload). Give them
  `loading="lazy"` or they cost every first load.
- React 19 preloads `<img>` without `loading="lazy"`; keep below-the-fold
  images lazy.
- Route types (`PageProps<"/x">`) exist only after a build or `next typegen`.
- `allowedDevOrigins` lets a phone on the LAN load the dev server's scripts.

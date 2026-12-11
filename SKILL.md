---
name: cinematic-studio-website
description: The proven method for building a premium, cinematic studio or agency website like OUTLINE (outlineagency.site) — a dark, film-led, scroll-told one-pager with a Blender/film hero, a logo preloader, chapters that open into each other, live WebGL glass (reeded/liquid), crisp masked type, then hardening for phones and in-app browsers (Instagram), first-load speed, a pre-launch QA pass, and a standalone Next.js deploy to shared hosting such as Hostinger. Use this whenever the user wants to build, rebuild, extend or polish a high-end website for a studio, agency, production company, creative brand or personal brand — "premium", "luxury", "cinematic", "Awwwards-level", "like our OUTLINE site", "film hero", "glass effect", "scroll chapters" — and also when such a site stutters, glitches between sections, crashes or reloads on phones, loads slowly, or needs deploying to Hostinger, even if they don't name this skill.
---

# Cinematic studio website

How the OUTLINE site was built, and everything learned the hard way along the
way: the design process with the client, the architecture, the motion system,
the film and glass, and the fixes that made it smooth on phones and fast to
load. Use it as a playbook: follow the phases, open the reference file for the
phase you're in, copy the components in `assets/components/` instead of
reinventing them, and run the scripts in `scripts/` to measure instead of
guessing.

## What this kind of site is

One long dark page told in chapters, built around real footage:

- **Hero**: a full-bleed film (a Blender render of the brand's symbol, or real
  footage) behind a short headline, two buttons and one small human touch
  (the founder's card). The film is the brand's first impression, so it gets
  the most care (encoding ladder, poster, preload).
- **Preloader**: the logo builds itself in step with real loading progress,
  then splits open onto the hero along the logo's own geometry.
- **Chapters**: each section rises over the previous one inside an opening
  window while the old one settles back and dims, so the page never just
  scrolls away. Every seam moves the same way.
- **One signature glass moment** (OUTLINE: a live reeded/fluted glass shader
  over the hero film for the studio chapter), plus liquid-glass UI (pill
  buttons, chips) and a live glass logo near the end.
- **Restraint everywhere else**: crisp masked text reveals, one light source
  per surface, plain labels, real work, honest copy.

## Phases

Work through these in order. Each phase lists the reference file to open.

1. **Brief, references, brand** → `references/process-and-taste.md`
   Collect the brand system (or the brand's DNA skill, e.g. `outline-dna`), one
   or two reference sites the client loves, and real content. Study the
   reference section by section before building anything. Never invent
   clients, numbers, testimonials or prices: use marked placeholders.
2. **Skeleton with real visuals** → `references/architecture.md`
   Stack, folder layout, content file, motion tokens, the chapter system. Show
   reference-level visuals in the very first build (hero with real film,
   real layouts); a bare scaffold reads as "wrong" to a visual client.
3. **Motion: seams, reveals, intro** → `references/motion-system.md`
   The chapter hand-off, the pinned hero, masked type, the preloader, the
   route curtain, scroll inertia. One tempo for the whole page.
4. **Film and glass** → `references/film-and-glass.md`
   Hero film ladder (AV1 + capped H.264 + phone crop), background loops,
   the reeded-glass shader over live video, liquid-glass CSS, the live 3D
   logo, quality tiers and WebGL lifecycles.
5. **Performance** → `references/performance.md`
   The rules that removed the stutter: no layout reads in frame loops,
   off-screen work paused, GPU layers only while moving, baked canvases.
6. **Phones and in-app browsers** → `references/mobile-and-in-app.md`
   Stable viewport height, graphics-memory budget (the "page reloads near the
   end" crash), phone film, first-load order, intro deadlines.
7. **Pre-launch QA** → `references/qa-and-measurement.md`
   Accessibility audit, hydration, reduced motion, metadata, 404, and the
   measuring scripts (first load, phone scroll, GPU layers).
8. **Launch** → `references/launch-hostinger.md`
   Standalone bundle, upload, env vars, SSL, redirects, security headers,
   CDN purge, verifying the new build is the one served.

## Principles that held up

These come from what the client approved and rejected; the reference files
explain each in context.

- **Match the reference's fidelity early.** Visual clients judge by looking.
  Show real 3D, real film and real layouts from the first review.
- **When an idea is "good but needs work", iterate on that idea.** Swapping a
  half-liked concept for a new one upset the client every time. After two
  rejections of new concepts for the same slot, stop proposing blind and ask
  for a reference.
- **Brand-led motion beats generic motion.** OUTLINE's every move comes from
  its symbol: a square frame split by one 45° cut. The preloader splits on
  the cut, headlines fill along 45°, the glass flutes turn to 45° at "the cut".
  Find the equivalent geometry in any brand and reuse it, once per moment.
- **No flicker, ever.** Stepped opacity, overlays popping on/off, canvases
  redrawn on a separate clock, bright flashes in scrubbed transitions and
  opacity crossfades between scenes all read as glitches. Things fade or move
  continuously; scene changes are spatial (a frame opening, a pane sliding).
- **Restraint reads as premium.** Mono "terminal" micro-labels, decoding text,
  HUD timecodes, repeated focus squares, glows behind every section, sheens
  on every card and "100%"-style stats all read as AI-made. One signature
  effect per screen.
- **Dark throughout.** A bright chapter between dark ones strains the eye.
- **Sound off unless the client supplies real audio.** Synthesised music and
  UI blips were rejected every time.
- **Measure, don't guess.** Every performance claim in this skill came from a
  trace or a script in `scripts/`. Run them before and after a change and
  report the numbers.

## Working with the client

- Explain choices in plain words, show screenshots, and keep the client's
  decisions (what's approved, what's rejected) in memory so they never have
  to repeat themselves.
- Ask only for real decisions (domain, password, which of two concepts),
  give a recommendation, and do everything else.
- Never enter passwords, one-time codes or payment details for the client,
  never accept terms on their behalf, and only propose free options when
  they've said "no cost".

## Related skills

Load these for depth on a single topic: `outline-dna` (OUTLINE brand rules),
`premium-3d-glass` and `refract-liquid-glass` (glass), `gsap-scrolltrigger`,
`gsap-performance`, `cinematic-gsap-lenis-motion-system`, `threejs-*`,
`no-ai-design-slop` (restraint pass), `web-design-guidelines` (UI audit),
`blender-skills:*` (rendering the hero film).

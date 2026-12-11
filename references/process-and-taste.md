# Process and taste

How the work ran with the client, and what they approved or rejected. Read
this first: most lost time on OUTLINE came from taste misses, not code.

## Contents
1. Kickoff
2. Reviews and iteration
3. Approved look
4. Rejected (don't bring back)
5. Copy and content honesty
6. Decisions only the client makes

## 1. Kickoff

- Get the **brand system** first: logo master paths (SVG), palette with
  proportions, type, and any identity posts. If a DNA skill exists for the
  brand (e.g. `outline-dna`), load it and run its self-check on every frame.
- Get **one or two reference sites** the client loves. Screenshot them section
  by section at 1280×800 and 390×844 and note structure, density, motion and
  interactions. Match the reference's *fidelity*; keep the brand's identity.
- Get **real content**: work (films, posters), founder name and role,
  services, process steps, contact. Anything missing becomes a visible
  placeholder `[LIKE THIS]` that the UI hides or marks (see
  `architecture.md`), never an invented fact.
- Agree **sound**: default off.

## 2. Reviews and iteration

- The first review must already look like the reference: real hero film,
  real layouts, real motion. "Phase 1: tokens and scaffold" was judged as
  "doesn't match the reference".
- Show screenshots of every changed state, including **mid-scroll at every
  seam** (25/50/75% through a transition). Most complaints were about what
  happens *between* sections.
- When the client says an idea is good but needs work, **deepen that idea**.
  Replacing it with a new concept was the single most frustrating move for
  them.
- When the client rejects a slot's concept, offer 2–3 short options with a
  recommendation. After two rejections for the same slot, **ask for a
  reference** instead of proposing again, and offer to restore the last
  accepted version (keep backups of each version in the scratchpad).
- Record every approval and rejection in memory with the reason, so later
  sessions don't re-propose rejected ideas.
- Don't run heavy background jobs (Blender renders, encodes) while the
  client is testing the site; it made their machine stutter and they blamed
  the site.

## 3. Approved look (OUTLINE)

- Dark page throughout; palette 60% near-black, graphite cards, silver muted
  text, Frame White (#f4f3ef) for emphasis, crimson only as a sparse glow or
  fill (never small text on black).
- **Apple-style liquid glass**: thick pane, bright bevelled rim, light pooling
  at the bottom, pearl light buttons. A subtle moving glint on buttons (white
  on dark, brand red on white), slow and even.
- **Reeded/fluted glass** with real prism dispersion (the studio chapter).
- Crisp **masked text reveals** by line; headlines land as a hollow outline
  and fill along the brand's 45° angle.
- **Seamless colour changes** between chapters (while a section is pinned),
  never a hard edge crossing the screen.
- A **dot cursor**; a red "glitch" sweep across nav/footer/hero words on hover
  (brand red, a keeper).
- Real footage at native resolution; a Blender-rendered glass logo film.
- A rotating live glass logo in the footer/closing slide.
- Ambient loops keep a slow drift of their own (they must not freeze when
  scrolling stops).

## 4. Rejected (don't bring back)

Motion and transitions
- Hazy, blurred or RGB-split text reveals; ghost-faded words while scrolling
  ("creepy").
- Opacity crossfades between scenes; stepped opacity strobes (CRT flicker);
  overlays popping on/off; bright flashes during scrubbed transitions.
- Background loops made with frame interpolation or crossfaded seams.
- Canvases redrawn on a separate clock from the element that frames them.

Decoration that reads as AI-made
- Mono/terminal micro-labels, decoding text, side tickers, HUD timecode chips,
  pulsing REC dots, blob-tracking boxes over video.
- Viewfinder "focus squares" repeated on many elements or as the cursor;
  chapter corner brackets.
- Glows behind every section, scroll sheens, cursor sheens and tilt on cards,
  decorative glowing lines not in the logo.
- Templated copy and stats ("100%", "everything under one roof").
- Pebbled textures on UI glass; flat "frosted" glass.

Concepts
- A light/white chapter between dark ones.
- A founder portrait as a section centrepiece.
- A page-wide real-time 3D logo replacing the hero film; the logo repeated
  as a spectacle in several chapters (one signature use only).
- Several new slide-2 concepts in a row (type-as-window, outline-to-final
  edge film, aspect-ratio mattes): the lesson was to iterate on the accepted
  reeded glass rather than replace it.
- Synthesised music or UI sounds of any kind.

## 5. Copy and content honesty

- Short, concrete, editorial lines. No filler, no invented social proof.
- Placeholders are visible in development and hidden or neutral in
  production (e.g. a contact email `[EMAIL]` hides the mail link; an unknown
  social account is left out).
- Only real social accounts of the business, never personal ones.

## 6. Decisions only the client makes

Domain and hosting plan, any payment, passwords, creating accounts that need
their identity (they complete sign-ups, codes and attestations themselves),
which concept to pursue, publishing. Ask once, clearly, with a recommendation.
If something "free" turns out to need payment, say so immediately and stop.

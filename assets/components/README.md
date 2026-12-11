# Components from the OUTLINE build

Working code, copied from the live site. Copy what you need into the new
project and adapt it; the comments in each file explain the why.

| File | Put it at | Needs |
|---|---|---|
| `viewport.ts` | `src/lib/viewport.ts` | nothing |
| `motion.ts` | `src/lib/motion.ts` | nothing (SCRUB, BEAT tokens) |
| `quality.ts` | `src/lib/quality.ts` | nothing |
| `use-reduce.ts` | `src/lib/use-reduce.ts` | `motion` |
| `intro.ts`, `intro-boot.ts` | `src/lib/` | nothing; inline `introBootScript` in the root layout's `<head>` |
| `chapter.tsx` | `src/components/motion/` | `gsap`, `@gsap/react`, `viewport.ts`, `motion.ts`, the `[data-idle]` CSS rule |
| `inertia.tsx` | `src/components/motion/` | `motion`, a `cn()` helper (clsx + tailwind-merge) |
| `ambient-video.tsx` | `src/components/film/` | `cn()` |
| `reeded-glass.tsx` | `src/components/glass/` | `three`, `quality.ts`; load with `next/dynamic` (`ssr: false`) after the intro |
| `preloader.tsx` | `src/components/brand/` | the brand's logo paths (`SYMBOL_LEFT/RIGHT` = the two pieces of the symbol), `intro.ts`, a `hero` content entry (disciplines list), preloader CSS (`.preloader`, `.pl-piece`, `.pl-path`, `.pl-sweep`, `data-filled`) |

The preloader is the most brand-specific: its split follows OUTLINE's 45°
cut. For another brand, keep the mechanics (real progress, deadline from
navigation start, rushed finish, transforms only, `markIntroDone`) and
redesign the drawing and the split around that brand's own geometry.

The preloader CSS from OUTLINE's `globals.css`, for reference:
- `.pl-piece` slides each piece apart along the cut, `transition: transform 0.6s`;
  `.preloader[data-filled] .pl-piece { transform: none }` brings them together.
- `.preloader[data-filled] .pl-path { animation: pl-fill 1.15s ease-out forwards }` fills the outline.
- `.preloader[data-filled] .pl-sweep` moves a band of light across, `0.9s` starting at `0.42s`.
- `html[data-intro-skip] .preloader { display: none }`; `html[data-intro-short]` hides the corners and shows the symbol whole.

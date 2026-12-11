"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { SYMBOL_LEFT, SYMBOL_RIGHT } from "@/components/brand/logo";
import { markIntroDone } from "@/lib/intro";
import { hero } from "@/content/site";

const OPEN = [0.76, 0, 0.24, 1] as const;
const OPEN_AT = 1050; // ms: the earliest the full intro may open
const OPEN_LATEST = 2300; // never hold a first-time visitor longer than this (the hero opens on its poster if the film is still on its way)
const SHORT_AT = 320; // repeat visits: the symbol is already whole
const SHORT_LATEST = 1400;
const LOCK_AND_PASS = 1150; // ms from "filled" to the split: lock, then the light pass
const LOCK_RUSHED = 600; // the same after the deadline: the lock, the pass's first half
const OPEN_FOR = 1150; // the shutter's own run before the layer is removed

/**
 * The logo opens the site.
 *
 * First visit in a session (~2 s):
 *  1. each L piece draws itself as an outline in step with the real
 *     loading progress (counted 000 → 100 in the corner, a REC timecode
 *     running opposite);
 *  2. when everything the first screen needs is in, the pieces fill and
 *     slide together along the 45° cut and lock; a band of light crosses
 *     the glass along the same diagonal;
 *  3. the screen parts along that cut, its seam lit for an instant, and
 *     each half carries its own piece away, so the logo literally opens
 *     onto the hero (whose film and type start as it parts).
 * Repeat visits: the symbol is already whole and simply opens as soon as
 * the page is ready (~0.4 s). Reduced motion: no intro (see intro-boot).
 *
 * Progress, counter, timecode and strokes are written straight to the DOM
 * from one animation frame loop (no React renders while the page loads),
 * and the split moves on transforms only, so it stays smooth on phones
 * while the hero starts underneath.
 */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"draw" | "open" | "gone">("draw");
  const [away, setAway] = useState(0);

  useEffect(() => {
    const html = document.documentElement;
    const el = root.current;
    if (!el || html.dataset.introSkip) return;
    const short = html.dataset.introShort === "1";
    const counts = el.querySelectorAll<HTMLElement>("[data-count]");
    const bars = el.querySelectorAll<HTMLElement>("[data-bar]");
    const recs = el.querySelectorAll<HTMLElement>("[data-rec]");
    const strokes = el.querySelectorAll<SVGPathElement>("[data-stroke]");

    // Real progress: each thing the first screen needs adds its share when
    // it is in. The counter eases toward it, never faster than it can read.
    let target = short ? 1 : 0.04;
    let value = short ? 1 : 0;
    let filledAt = short ? performance.now() : 0;
    let rush = false; // the deadline passed: finish the intro briskly
    let lastPct = "";
    let lastCode = "";
    let raf = 0;
    const t0 = performance.now();
    const pad = (n: number) => String(n).padStart(2, "0");
    const loop = (t: number) => {
      value += (target - value) * (rush ? 0.3 : 0.12);
      if (target - value < 0.003) value = target;
      const pct = String(Math.round(value * 100)).padStart(3, "0");
      if (pct !== lastPct) {
        lastPct = pct;
        counts.forEach((c) => (c.textContent = pct));
        bars.forEach((b) => (b.style.transform = `scaleX(${value})`));
        const off = String(1 - Math.min(1, value / 0.9));
        strokes.forEach((s) => (s.style.strokeDashoffset = off));
      }
      const f = Math.floor(((t - t0) / 1000) * 24);
      const code = `REC 00:00:${pad(Math.floor(f / 24))}:${pad(f % 24)}`;
      if (code !== lastCode) {
        lastCode = code;
        recs.forEach((r) => (r.textContent = code));
      }
      if (!filledAt && value >= 0.98) {
        filledAt = t;
        el.dataset.filled = ""; // CSS: fill, slide together, lock, light pass
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const timers: ReturnType<typeof setTimeout>[] = [];
    let opened = false;
    const split = () => {
      cancelAnimationFrame(raf);
      setAway((window.innerWidth + window.innerHeight) / 4 + 80);
      setPhase("open");
      // The hero starts a beat after the halves begin to move, so the
      // first frames of the split never compete with it.
      timers.push(setTimeout(() => markIntroDone(), 140));
      timers.push(setTimeout(() => setPhase("gone"), OPEN_FOR + 60));
    };
    const open = (late = false) => {
      if (opened) return;
      opened = true;
      rush = late;
      target = 1;
      if (short) {
        split();
        return;
      }
      // Wait for the pieces to fill, lock and catch the light.
      const wait = () => {
        if (!filledAt) return void timers.push(setTimeout(wait, 40));
        // On a slow connection the lock and light pass are cut short: the
        // visitor has waited long enough already.
        const left = (rush ? LOCK_RUSHED : LOCK_AND_PASS) - (performance.now() - filledAt);
        timers.push(setTimeout(split, Math.max(0, left)));
      };
      wait();
    };

    // Ready = the film can play through its first frames and the fonts are in.
    const film = new Promise<void>((resolve) => {
      const v = document.getElementById("hero-film") as HTMLVideoElement | null;
      if (!v || v.readyState >= 3) return resolve();
      const ok = () => resolve();
      v.addEventListener("canplay", ok, { once: true });
      v.addEventListener("error", ok, { once: true });
    });
    const fonts = document.fonts?.ready.then(() => undefined) ?? Promise.resolve();
    const poster = new Promise<void>((resolve) => {
      if (!document.getElementById("hero-film")) return resolve();
      const img = new Image();
      img.onload = img.onerror = () => resolve();
      img.src = "/media/hero/hero-v5-poster.jpg";
    });
    const page = new Promise<void>((resolve) => {
      if (document.readyState === "complete") return resolve();
      window.addEventListener("load", () => resolve(), { once: true });
    });
    const add = (w: number) => (target = Math.min(1, target + w));
    void fonts.then(() => add(0.2));
    void poster.then(() => add(0.22));
    void film.then(() => add(0.38));
    void page.then(() => add(0.16));
    // Both counted from the start of the page load (performance.now() is 0
    // at navigation), not from when this script woke up: on a slow phone
    // that alone is a second or two.
    const since = (ms: number) => Math.max(0, ms - performance.now());
    const earliest = new Promise<void>((r) => timers.push(setTimeout(r, since(short ? SHORT_AT : OPEN_AT))));
    void Promise.all([film, fonts, earliest]).then(() => open());
    timers.push(setTimeout(() => open(true), since(short ? SHORT_LATEST : OPEN_LATEST)));

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, []);

  if (phase === "gone") return null;
  const opening = phase === "open";

  return (
    <div ref={root} className="preloader pointer-events-none fixed inset-0 z-[96]" aria-hidden="true">
      {/* Corner furniture, as on the identity posts: name top-left and the
          loading count bottom-left ride the left half; the disciplines
          top-right and the REC timecode bottom-right ride the right half. */}
      <Half side="left" opening={opening} away={away}>
        <p data-corner className="text-meta absolute left-[var(--margin)] top-7 text-white/70 md:left-10">
          Outline
        </p>
        {/* Which half covers a corner depends on the screen's shape: on a
            tall screen the 45° cut gives the top-right corner to the left
            half and the bottom-left corner to the right half. */}
        <Count className="portrait:hidden" />
        <Disciplines className="landscape:hidden" />
      </Half>
      <Half side="right" opening={opening} away={away}>
        <Disciplines className="portrait:hidden" />
        <Count className="landscape:hidden" />
        <p data-corner className="text-meta absolute bottom-7 right-[var(--margin)] flex items-center gap-2 tabular-nums text-white/70 md:right-10">
          <span className="size-1.5 animate-pulse rounded-full bg-crimson-light" />
          <span data-rec>REC 00:00:00:00</span>
        </p>
      </Half>
    </div>
  );
}

/** Loading count, bottom-left: 000 → 100 with a hairline drawing to it. */
function Count({ className }: { className?: string }) {
  return (
    <p
      data-corner
      className={`text-label absolute bottom-7 left-[var(--margin)] flex items-center gap-3 tabular-nums text-white/75 md:left-10 ${className ?? ""}`}
    >
      <span data-count>000</span>
      <span className="relative block h-px w-24 bg-white/15 md:w-40">
        <span data-bar className="absolute inset-0 origin-left bg-[#f4f3ef]/80" style={{ transform: "scaleX(0)" }} />
      </span>
    </p>
  );
}

/** The disciplines, stacked top-right like the posts' labels. */
function Disciplines({ className }: { className?: string }) {
  return (
    <p
      data-corner
      className={`text-label absolute right-[var(--margin)] top-7 text-right leading-[1.45] text-white/70 md:right-10 ${className ?? ""}`}
    >
      {hero.disciplines.map((d) => (
        <span key={d} className="block">
          {d}
        </span>
      ))}
    </p>
  );
}

/**
 * One shutter half, cut on the 45° line through the screen's centre (the
 * logo's own cut, scaled up), carrying its piece of the symbol, drawn at
 * the centre of the screen so the two halves line up into the whole logo.
 */
function Half({
  side,
  opening,
  away,
  children,
}: {
  side: "left" | "right";
  opening: boolean;
  away: number;
  children?: React.ReactNode;
}) {
  const left = side === "left";
  const to = left ? -away : away;
  const d = left ? SYMBOL_LEFT : SYMBOL_RIGHT;
  const clip = `pl-clip-${side}`;
  const band = `pl-band-${side}`;
  return (
    <motion.div
      className="absolute inset-0 bg-[#0b0b0c]"
      // A true 45° line through the centre of any screen: x + y = (W + H) / 2.
      // The halves overlap by a pixel so the seam never shows before it opens.
      style={{
        clipPath: left
          ? "polygon(0 0, calc(50vw + 50vh + 1px) 0, 0 calc(50vw + 50vh + 1px))"
          : "polygon(calc(50vw + 50vh - 1px) 0, 100% 0, 100% 100%, 0 100%, 0 calc(50vw + 50vh - 1px))",
      }}
      initial={{ transform: "translate(0px, 0px)" }}
      animate={opening ? { transform: `translate(${to}px, ${to}px)` } : undefined}
      transition={{ duration: 1.1, ease: OPEN }}
    >
      {children}
      {/* The seam, lit for an instant as the halves part */}
      <motion.span
        className="absolute left-1/2 top-1/2 h-px w-[300vmax] -translate-x-1/2 bg-[#f4f3ef]"
        style={{ rotate: -45 }}
        initial={{ opacity: 0 }}
        animate={opening ? { opacity: [0, 0.6, 0] } : undefined}
        transition={{ duration: 1.1, times: [0, 0.16, 1], ease: "easeOut" }}
      />
      <svg
        viewBox="-12 -12 124 124"
        className="absolute left-1/2 top-1/2 size-[clamp(96px,16vmin,168px)] -translate-x-1/2 -translate-y-1/2 overflow-visible"
      >
        <defs>
          <clipPath id={clip}>
            <path d={d} />
          </clipPath>
          {/* A narrow band of light, lying along the cut (/) and travelling across it (\) */}
          <linearGradient id={band} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.4" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* The outline draws as the page loads; the pieces fill and slide
            together along the cut only when everything is in */}
        <g className={`pl-piece pl-piece-${side}`}>
          <path
            data-stroke
            className="pl-path"
            d={d}
            fill="#f4f3ef"
            fillOpacity={0}
            stroke="#f4f3ef"
            strokeWidth={1.1}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1}
          />
          <g clipPath={`url(#${clip})`}>
            <rect className="pl-sweep" x="-60" y="-60" width="220" height="220" fill={`url(#${band})`} />
          </g>
        </g>
      </svg>
    </motion.div>
  );
}

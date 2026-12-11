"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { SCRUB } from "@/lib/motion";
import { onStableViewportChange, stableViewportHeight } from "@/lib/viewport";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/* Chapters resize together (fonts, images); refresh the triggers once. */
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
const refreshSoon = () => {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
};

/**
 * One chapter of the home page. Chapters hand over like the studio's logo
 * opening, so every seam on the page reads the same way:
 *
 * - In (`reveal`): the chapter rises over the previous one inside a frame
 *   that opens: a centred window with the identity's viewfinder corners on
 *   its edges widens to full bleed as it reaches the top.
 * - Hold (`hold`): when its own end arrives, the chapter stays put for one
 *   screen while the next one rises over it; it settles back (scale 0.94)
 *   and dims underneath, so nothing ever scrolls away into a gap.
 *
 * Layout stays the same length: the next chapter overlaps this one's held
 * screen (`overlap` pulls it up by one viewport). Sticky chapters use
 * overflow: clip, so sticky elements inside them keep working. Everything
 * here animates transforms and opacity only (no clip-path), so a chapter
 * opening costs the compositor, not a repaint of the whole section.
 */
export function Chapter({
  children,
  overlap = true,
  overlapBy,
  reveal = true,
  hold = true,
  bare = false,
}: {
  children: React.ReactNode;
  overlap?: boolean;
  /** Custom pull-up (e.g. "-200svh" to sit on top of a pinned hero from the start). */
  overlapBy?: string;
  reveal?: boolean;
  hold?: boolean;
  /** No backdrop and no pointer capture: the chapter paints its own layers
      over what is beneath it (the studio over the hero). */
  bare?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);

  // Stick when the chapter's bottom meets the viewport's bottom.
  useEffect(() => {
    const el = pin.current;
    if (!el || !hold) return;
    // The stable screen height (100svh): on phones the toolbars sliding in
    // and out change window.innerHeight on every change of direction, and
    // re-sticking on each of those made the chapters jump (worst in in-app
    // browsers like Instagram's).
    const set = () => {
      el.style.top = `${Math.min(0, stableViewportHeight() - el.offsetHeight)}px`;
    };
    set();
    const ro = new ResizeObserver(() => {
      set();
      refreshSoon();
    });
    ro.observe(el);
    const off = onStableViewportChange(() => {
      set();
      refreshSoon();
    });
    return () => {
      ro.disconnect();
      off();
    };
  }, [hold]);

  // Off screen, a chapter's CSS animations (button glints, grain, marquees,
  // the CRT bar) pause: each running one repainted its whole chapter every
  // frame while another chapter was being scrolled.
  useEffect(() => {
    const el = wrap.current;
    const p = pin.current;
    if (!el || !p) return;
    const io = new IntersectionObserver(([e]) => p.toggleAttribute("data-idle", !e.isIntersecting), { rootMargin: "25% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(wrap);
      const mm = gsap.matchMedia();
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          small: "(max-width: 767px)",
        },
        (ctx) => {
          const { motion, small } = ctx.conditions as { motion: boolean; small: boolean };
          if (!motion) return;
          const side = small ? 6 : 14;

          // While a chapter moves (rising in its window, or settling back
          // under the next one), it sits on its own GPU layer, so the scale
          // changes stretch an existing picture instead of repainting the
          // whole chapter every frame (the stutter at every seam on slower
          // machines). It leaves the layer once the move and the scrub's
          // easing have finished, so its text is drawn sharp again at rest.
          // Desktop only: on phones and tablets a chapter-sized GPU layer
          // costs tens of megabytes at their pixel density, and with every
          // headline word also layered, in-app browsers (Instagram's) ran
          // out of graphics memory near the end of the page and reloaded it.
          const roomy = window.matchMedia("(pointer: fine)").matches;
          const layer = (els: Element[], props = "transform") => {
            if (!roomy) return () => {};
            let leave: gsap.core.Tween | undefined;
            const set = (v: string) => els.forEach((el) => ((el as HTMLElement).style.willChange = v));
            return (on: boolean) => {
              leave?.kill();
              if (on) set(props);
              else leave = gsap.delayedCall(SCRUB + 0.25, () => set(""));
            };
          };

          if (reveal) {
            // The window: the chapter is scaled narrow on the GPU (no
            // repainting clip). Its contents scale with it evenly, the whole
            // slide in the window, so the window's edges never slice through
            // a headline as it rises in (holding the contents at full size
            // cropped every heading 40px from the edge).
            const narrow = 1 - (2 * side) / 100;
            const shift = () => (window.innerWidth * side) / 100;
            // The content's height is matched to the pin's real scaleX on
            // every render and every refresh, so the two can never drift
            // apart (a proxy value went stale after a ScrollTrigger refresh
            // and left finished chapters stuck narrow).
            let lastSx = NaN;
            const sync = () => {
              const sx = Number(gsap.getProperty(pin.current, "scaleX")) || 1;
              // Unchanged: write nothing (this ran for every chapter on
              // every frame, restyling chapters far off screen).
              if (sx === lastSx) return;
              lastSx = sx;
              gsap.set(q("[data-unscale]"), { scaleY: sx, transformOrigin: "50% 0%" });
            };
            // The window's edges join the layer only while the window opens.
            const rising = layer([pin.current!, ...q("[data-unscale]"), ...q("[data-open-l]"), ...q("[data-open-r]")]);
            gsap
              .timeline({
                defaults: { ease: "none" },
                onUpdate: sync,
                scrollTrigger: {
                  trigger: wrap.current,
                  start: "top bottom",
                  end: "top top",
                  scrub: SCRUB,
                  invalidateOnRefresh: true,
                  onRefresh: () => {
                    lastSx = NaN;
                    sync();
                  },
                  onToggle: (self) => rising(self.isActive),
                },
              })
              .fromTo(pin.current, { scaleX: narrow }, { scaleX: 1, duration: 0.92, ease: "power2.out" }, 0)
              // Depth: the content trails the rising sheet and catches up as
              // it lands, like a layer further from the lens.
              .fromTo(q("[data-unscale]"), { y: () => window.innerHeight * (small ? 0.06 : 0.12) }, { y: 0, duration: 1, ease: "sine.out" }, 0)
              .fromTo(q("[data-open-l]"), { x: shift }, { x: 0, duration: 0.92, ease: "power2.out" }, 0)
              .fromTo(q("[data-open-r]"), { x: () => -shift() }, { x: 0, duration: 0.92, ease: "power2.out" }, 0)
              // autoAlpha: once faded it is hidden outright, so the browser drops
              // its layer (faded but present, the frames of every chapter were
              // merged into one tall layer held in a phone's graphics memory).
              .fromTo(q("[data-open]"), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.3, ease: "sine.inOut" }, 0.7);
          }

          if (hold) {
            const settling = layer(q("[data-settle]"));
            const dimming = layer(q("[data-dim]"), "opacity");
            gsap
              .timeline({
                defaults: { ease: "none" },
                scrollTrigger: {
                  trigger: wrap.current,
                  start: "bottom 200%",
                  end: "bottom bottom",
                  scrub: SCRUB,
                  onToggle: (self) => {
                    settling(self.isActive);
                    dimming(self.isActive);
                  },
                },
              })
              .fromTo(q("[data-settle]"), { scale: 1 }, { scale: 0.94, ease: "sine.inOut" }, 0)
              .fromTo(q("[data-dim]"), { opacity: 0 }, { opacity: 0.72, ease: "sine.in" }, 0);
          }
        },
      );
    },
    { scope: wrap },
  );

  return (
    <div
      ref={wrap}
      className={bare ? "pointer-events-none relative" : "relative"}
      style={{ marginTop: overlapBy ?? (overlap ? "-100svh" : undefined) }}
    >
      <div ref={pin} className={`${hold ? "sticky" : "relative"} overflow-clip ${bare ? "" : "bg-[#0b0b0c]"}`}>
        <div data-unscale>
          <div data-settle className="origin-[50%_35%]">
            {children}
          </div>
        </div>
        {/* Only the held screen is ever dimmed (the chapter sticks with its
            bottom at the screen's bottom): one screen tall, not the whole
            chapter, which on phones made a multi-thousand-pixel layer. */}
        {hold && <div data-dim aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[100lvh] bg-black opacity-0" />}
      </div>
      {/* The held screen. A real element, not padding: a sticky box can only
          travel inside its parent's content box, so padding-bottom gave the
          pin no room and every chapter scrolled away instead of holding. */}
      {hold && <div aria-hidden="true" className="h-[100svh]" />}
      {reveal && (
        <div data-open aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[100svh]">
          {/* The window's edges: Frame White hairlines riding in with the
              opening (transforms only) */}
          <div data-open-l className="absolute inset-y-0 left-0 w-1/2">
            <span className="absolute left-0 top-0 h-[45%] w-px bg-gradient-to-b from-[#f4f3ef]/30 to-transparent" />
            <span className="absolute left-0 top-0 h-px w-[60%] bg-gradient-to-r from-[#f4f3ef]/40 to-transparent" />
          </div>
          <div data-open-r className="absolute inset-y-0 right-0 w-1/2">
            <span className="absolute right-0 top-0 h-[45%] w-px bg-gradient-to-b from-[#f4f3ef]/30 to-transparent" />
            <span className="absolute right-0 top-0 h-px w-[60%] bg-gradient-to-l from-[#f4f3ef]/40 to-transparent" />
          </div>
        </div>
      )}
    </div>
  );
}

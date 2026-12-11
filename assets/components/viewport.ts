/**
 * Viewport and page sizes, kept current by resize events, for code that
 * runs on every scroll or animation frame. Reading window.innerHeight or
 * document.scrollHeight there forces the browser to recalculate layout on
 * the spot whenever an animation has just changed styles, which made long
 * scroll scenes stutter on slower machines. Read these instead.
 *
 * On phones the browser's toolbars slide in and out as the reader scrolls
 * (Safari, Chrome, and especially in-app browsers like Instagram's), which
 * changes window.innerHeight on almost every change of direction. Layout
 * that depends on the screen height (where chapters stick) reads
 * `stableViewportHeight()` instead: the small viewport height (CSS `svh`),
 * which those toolbars don't change. It only moves when the width changes
 * (rotation, a resized desktop window).
 */
let viewH = typeof window === "undefined" ? 0 : window.innerHeight;
let pageH = typeof document === "undefined" ? 0 : document.documentElement.scrollHeight;
let scroll = typeof window === "undefined" ? 0 : window.scrollY;
let stableH = viewH;
let lastW = typeof window === "undefined" ? 0 : window.innerWidth;
const stableSubs = new Set<() => void>();

if (typeof window !== "undefined") {
  // A hidden 100svh box: its height is the small viewport, toolbars shown.
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none;";
  const measureStable = () => {
    if (!probe.isConnected) document.body?.appendChild(probe);
    const h = probe.offsetHeight || window.innerHeight; // no svh support: fall back
    if (h && Math.abs(h - stableH) > 1) {
      stableH = h;
      stableSubs.forEach((f) => f());
    }
  };
  const measure = () => {
    viewH = window.innerHeight;
    pageH = document.documentElement.scrollHeight;
    // Only a width change (rotation, desktop resize) is a real new screen;
    // a height-only change on a phone is a toolbar sliding.
    const w = window.innerWidth;
    if (w !== lastW || !window.matchMedia("(pointer: coarse)").matches) {
      lastW = w;
      measureStable();
    }
  };
  if (document.body) measureStable();
  else document.addEventListener("DOMContentLoaded", measureStable, { once: true });
  window.addEventListener("resize", measure, { passive: true });
  window.addEventListener("load", measure);
  // The page grows as sections, fonts and media settle.
  new ResizeObserver(() => (pageH = document.documentElement.scrollHeight)).observe(document.documentElement);
  window.addEventListener("scroll", () => (scroll = window.scrollY), { passive: true });
}

/** window.innerHeight, without forcing layout. */
export const viewportHeight = () => viewH;
/** The screen height that toolbars don't change (100svh), for layout. */
export const stableViewportHeight = () => stableH;
/** Calls `fn` when the stable height changes (rotation, desktop resize). */
export function onStableViewportChange(fn: () => void) {
  stableSubs.add(fn);
  return () => void stableSubs.delete(fn);
}
/** document.documentElement.scrollHeight, without forcing layout. */
export const pageHeight = () => pageH;
/** window.scrollY as of the last scroll event, without forcing layout. */
export const scrollTop = () => scroll;

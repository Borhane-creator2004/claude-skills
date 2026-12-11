"use client";

import { useSyncExternalStore } from "react";

/**
 * Device quality tier ("high" | "low"), the way award sites keep 60 fps on
 * weak hardware (Bruno Simon's folio ships quality tiers; Lusion and
 * Immersive Garden fall back to pre-rendered media).
 *
 * 1. Hints, read once: little memory, few cores or Data Saver mean "low".
 * 2. A short frame-rate probe while the page is visible: if the first
 *    ~1.5 s of frames average under 40 fps, the tier drops to "low".
 *    It only ever drops (no flip-flopping), and a hidden tab is never
 *    measured, since browsers throttle frames there.
 *
 * Heavy, purely decorative effects (WebGL lens, blob tracking, the live
 * glass, ASCII lens, the noise field) read this and step aside for their
 * static or pre-rendered versions on "low".
 */
export type Tier = "high" | "low";

let tier: Tier = "high";
let started = false;
const subs = new Set<() => void>();

function drop() {
  if (tier === "low") return;
  tier = "low";
  subs.forEach((f) => f());
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;

  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  // Phones and small tablets (touch, small screen) always take the light tier:
  // their GPUs and batteries pay for full-screen shaders and filters.
  const handheld = window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820;
  if (handheld || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) || (nav.hardwareConcurrency || 8) <= 2 || nav.connection?.saveData) {
    drop();
    return;
  }

  // Frame-rate probe: 90 frames, measured only while visible, after load.
  let frames = 0;
  let t0 = 0;
  let raf = 0;
  const step = (now: number) => {
    if (document.hidden) {
      frames = 0;
      t0 = 0;
      raf = requestAnimationFrame(step);
      return;
    }
    if (!t0) t0 = now;
    frames++;
    if (frames < 90) {
      raf = requestAnimationFrame(step);
      return;
    }
    const fps = (frames - 1) / ((now - t0) / 1000);
    if (fps < 40) drop();
    cancelAnimationFrame(raf);
  };
  const begin = () => window.setTimeout(() => (raf = requestAnimationFrame(step)), 1200);
  if (document.readyState === "complete") begin();
  else window.addEventListener("load", begin, { once: true });
}

export function getTier(): Tier {
  start();
  return tier;
}

export function useTier(): Tier {
  return useSyncExternalStore(
    (cb) => {
      start();
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => tier,
    () => "high",
  );
}

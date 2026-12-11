"use client";

import { useSyncExternalStore } from "react";

/**
 * Whether the preloader has finished (or was skipped on a repeat visit).
 * The inline script in the root layout marks repeat visits before paint.
 */
const EVENT = "outline:intro";

export function markIntroDone() {
  document.documentElement.dataset.intro = "done";
  try {
    sessionStorage.setItem("outline-intro", "1");
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("outline:curtain", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("outline:curtain", cb);
  };
}

export function useIntroDone() {
  return useSyncExternalStore(
    subscribe,
    // Also held while the route curtain covers the page (lib/curtain.ts).
    () => document.documentElement.dataset.intro === "done" && document.documentElement.dataset.curtain !== "on",
    () => false,
  );
}

"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

/**
 * prefers-reduced-motion, safe for markup that differs by it. The server
 * can't know the setting, so the first browser render matches the server
 * (false) and the real value applies right after hydration. Without this,
 * a visitor with reduced motion got a hydration mismatch and React threw
 * the server HTML away. Use it wherever the answer changes which elements
 * render; Motion's own `initial` props can keep useReducedMotion.
 */
export function useReduceSafe() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- mount flag, set once
  useEffect(() => setMounted(true), []);
  return mounted && !!reduce;
}

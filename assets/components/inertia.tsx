"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Scroll velocity, smoothed by a heavy, critically damped spring: it builds
 * as the page gathers speed and eases out after the wheel stops, so whatever
 * reads it moves like something with mass rather than a value glued to the
 * scrollbar. Units: px/s.
 */
export function useScrollInertia(): MotionValue<number> {
  const { scrollY } = useScroll();
  const v = useVelocity(scrollY);
  return useSpring(v, { stiffness: 90, damping: 30, mass: 0.9 });
}

/**
 * Whether an element is on or near the screen, as a ref (no re-renders).
 * Scroll-driven effects check it so they only move elements a visitor can
 * see: dozens of off-screen ones moving on every frame repainted whole
 * chapters and made long scrolls stutter.
 */
export function useNearScreen<T extends Element>(margin = "25% 0px") {
  const ref = useRef<T>(null);
  const near = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (near.current = e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return { ref, near };
}

/**
 * Wraps content that trails the scroll a little: on a fast scroll it lags
 * behind in the scroll direction (up to `max` px) and drifts back to rest
 * as the page settles. Transform only; off under reduced motion.
 */
export function Inertia({ children, max = 26, className }: { children: React.ReactNode; max?: number; className?: string }) {
  const reduce = useReducedMotion();
  const vel = useScrollInertia();
  const { ref, near } = useNearScreen<HTMLDivElement>();
  // Off screen it rests at 0 (an unchanged value writes nothing).
  const y = useTransform(vel, (v) => (near.current ? (Math.max(-1, Math.min(1, v / 3200)) * -max) : 0));
  return (
    <motion.div ref={ref} className={cn(className)} style={reduce ? undefined : { y }}>
      {children}
    </motion.div>
  );
}

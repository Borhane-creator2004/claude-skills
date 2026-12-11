"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Background film (hero, footer): muted loop that only decodes while on
 * screen, so it never steals frames from scrolling elsewhere on the page.
 */
export function AmbientVideo({
  src,
  poster,
  className,
  eager = false,
  id,
  sources,
}: {
  id?: string;
  /** Path without extension; .webm and .mp4 are both served. */
  src?: string;
  /**
   * Explicit source ladder (overrides src): the browser takes the first entry
   * whose media query matches and whose type it can decode.
   */
  sources?: { src: string; type: string; media?: string }[];
  poster: string;
  className?: string;
  /** Hero: start loading immediately. */
  eager?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !reduce && v.dataset.userPaused !== "1") v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.01 },
    );
    io.observe(v);
    // Below-the-fold films download nothing until they are a screen away.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        v.preload = "auto";
        near.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    if (!eager) near.observe(v);
    return () => {
      io.disconnect();
      near.disconnect();
    };
  }, [eager]);

  return (
    <video
      ref={ref}
      id={id}
      className={cn("size-full object-cover", className)}
      muted
      loop
      playsInline
      preload={eager ? "auto" : "none"}
      poster={poster}
      aria-hidden="true"
    >
      {sources
        ? sources.map((s) => <source key={s.src} src={s.src} type={s.type} media={s.media} />)
        : src && (
            <>
              <source src={`${src}.webm`} type="video/webm" />
              <source src={`${src}.mp4`} type="video/mp4" />
            </>
          )}
    </video>
  );
}

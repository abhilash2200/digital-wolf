"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/**
 * Animated ember light field behind the closing CTA: soft red/orange light
 * bands with dark streaks sweeping diagonally, over a film grain. CSS only
 * (globals.css, `.ember-field`): the bands are oversized gradient layers
 * moved with transform. The sweep pauses while the field is off screen and
 * never runs under reduced motion. Decorative.
 */
export function EmberField({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      el.toggleAttribute("data-playing", Boolean(entry?.isIntersecting));
    });
    io.observe(el);
    return () => {
      io.disconnect();
      el.removeAttribute("data-playing");
    };
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className={cn("ember-field", className)}>
      <span className="ember-glow" />
      <span className="ember-sweep" />
      <span className="ember-sweep ember-sweep-b" />
      <span className="ember-veil" />
      <span className="ember-grain" />
    </div>
  );
}

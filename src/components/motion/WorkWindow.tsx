"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { WORK_WINDOW } from "@/constants/content";

/**
 * The inside of the opened work window (desktop, motion allowed): the
 * sections after Selected work sit on the window's tone, continuous with the
 * full-screen window the end screen opens (WorkRibbon) and the project list.
 * As the footer comes up the window closes: its sides and foot pull in with
 * rounded corners (clip-path, scrubbed), revealing the page around it.
 * Below desktop and under reduced motion it is a plain wrapper.
 */
export function WorkWindow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        el,
        { clipPath: "inset(0px 0px 0px 0px round 0px)" },
        {
          clipPath: "inset(0px 40px 32px 40px round 28px)",
          ease: "power2.inOut",
          scrollTrigger: {
            trigger: el,
            start: "bottom 150%",
            end: "bottom 80%",
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        },
      );
    });
    ScrollTrigger.sort();
    return () => mm.revert();
  }, []);

  return (
    <div
      ref={ref}
      className="lg:motion-safe:bg-(--window-tone)"
      style={{ ["--window-tone" as string]: WORK_WINDOW.tone }}
    >
      {children}
    </div>
  );
}

import type Lenis from "lenis";

/**
 * One scroll feel for the whole site (Dec 2026 pass). Keep every scroll-driven
 * animation on these values instead of per-section numbers.
 *
 * Desktop: Lenis is the single smoothing layer, so scrubbed animations lock
 * straight to it (scrub: true). A numeric scrub on top would add a second
 * catch-up lag: the motion trails the page and keeps drifting after the wheel
 * stops. Touch has no Lenis (native momentum), so a short scrub smooths it.
 */
export const SCRUB = true;
export const SCRUB_TOUCH = 0.5;

/** Where one-shot reveals and scroll sequences start: the element's top at 85% of the screen. */
export const REVEAL_START = "top 85%";

/** Lenis: the same easing for wheel scrolling and for in-page link jumps. */
export const LENIS_LERP = 0.1;

let lenis: Lenis | null = null;

/** Set by SmoothScroll while Lenis runs (desktop, fine pointer, motion allowed). */
export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

/**
 * Scroll to an in-page target with the same feel as the wheel when Lenis is
 * running. Returns false when it isn't (touch, reduced motion), so the caller
 * lets the browser handle the jump natively.
 */
export function lenisScrollTo(target: HTMLElement) {
  if (!lenis) return false;
  // Lenis already honours the page's scroll-padding-top (the header height).
  lenis.scrollTo(target);
  return true;
}

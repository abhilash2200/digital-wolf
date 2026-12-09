"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { lenisScrollTo } from "@/lib/scroll";

const LIQUID_TRANSITION = ["liquid"];

/**
 * next/link with three site-wide behaviours:
 *  - Homepage section links ("/#id") stay same-page hash jumps when already on
 *    "/". Otherwise "/?utm_source=…" → "/#id" becomes a route change (the query
 *    is dropped) and the page doesn't scroll.
 *  - Same-page section links scroll through Lenis when it runs (desktop), so
 *    a nav jump glides with the same easing as the wheel.
 *  - Links to a different route carry the "liquid" view-transition type, which
 *    pages turn into the liquid wipe (see PageTransition and globals.css).
 */
export function SmartLink({ href, onClick, ...props }: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  const resolved =
    typeof href === "string" && href.startsWith("/#") && pathname === "/"
      ? href.slice(1)
      : href;
  const target = typeof resolved === "string" ? resolved.split(/[?#]/)[0] : resolved.pathname;
  const changesRoute = Boolean(target) && target !== pathname;
  const hash = typeof resolved === "string" && resolved.startsWith("#") ? resolved.slice(1) : "";
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (!hash || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(hash);
    if (!target || !lenisScrollTo(target)) return; // native jump otherwise
    event.preventDefault();
    if (window.location.hash !== `#${hash}`) window.history.pushState(null, "", `#${hash}`);
  };
  return (
    <Link
      href={resolved}
      transitionTypes={changesRoute ? LIQUID_TRANSITION : undefined}
      onClick={handleClick}
      {...props}
    />
  );
}

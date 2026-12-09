"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ArrowUpRight } from "lucide-react";
import { EnquiryButton } from "@/components/forms/EnquiryButton";
import { cn } from "@/lib/cn";

export type WorkListRow = {
  id: string;
  title: string;
  meta: string;
  summary: string;
  image: string;
  /** Card colour behind the (transparent) art. */
  bg: string;
  /** Enquiry service the row opens. */
  service?: string;
};

/** Pointer-following preview only where there is a precise hovering pointer. */
const PREVIEW_QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/**
 * The list after Selected work's animation, on the dark tail: big editorial
 * rows. On desktop, hovering a row dims the others, slides its title and
 * shows a preview card that follows the cursor (eased, tilting with the
 * pointer's speed); moving to another row wipes the next image in. Keyboard
 * focus shows the same preview beside the row. Below desktop (and under
 * reduced motion) each row carries a small inline thumbnail instead, so
 * nothing depends on hover. The preview is decorative (aria-hidden).
 */
export function WorkList({ rows }: { rows: WorkListRow[] }) {
  const listRef = useRef<HTMLOListElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(PREVIEW_QUERY);
    const sync = () => setEnabled(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const list = listRef.current;
    const preview = previewRef.current;
    if (!enabled || !list || !preview) return;
    gsap.set(preview, { xPercent: -50, yPercent: -50, scale: 0.6, opacity: 0 });
    const toX = gsap.quickTo(preview, "x", { duration: 0.55, ease: "power3" });
    const toY = gsap.quickTo(preview, "y", { duration: 0.55, ease: "power3" });
    const toR = gsap.quickTo(preview, "rotation", { duration: 0.8, ease: "power3" });
    // Beside the cursor, on the side with more room, so it never covers the title.
    const toSide = gsap.quickTo(preview, "xPercent", { duration: 0.7, ease: "power3" });
    const side = (x: number) => (x < window.innerWidth * 0.5 ? 12 : -112);
    let lastX = 0;
    let shown = false;
    let first = true;

    const show = (x: number, y: number) => {
      if (first) {
        gsap.set(preview, { x, y, xPercent: side(x) }); // appear at the pointer, not flying in from 0,0
        first = false;
      }
      if (!shown) gsap.to(preview, { scale: 1, opacity: 1, duration: 0.45, ease: "power3.out", overwrite: "auto" });
      shown = true;
    };
    const hide = () => {
      shown = false;
      first = true;
      gsap.to(preview, { scale: 0.6, opacity: 0, rotation: 0, duration: 0.35, ease: "power3.out", overwrite: "auto" });
      setActive(-1);
    };

    const onMove = (e: PointerEvent) => {
      show(e.clientX, e.clientY);
      toSide(side(e.clientX));
      toX(e.clientX);
      toY(e.clientY);
      toR(gsap.utils.clamp(-9, 9, (e.clientX - lastX) * 0.35));
      lastX = e.clientX;
    };
    const onLeave = () => hide();
    // Keyboard: park the preview beside the focused row.
    const onFocus = (e: FocusEvent) => {
      const li = (e.target as HTMLElement).closest<HTMLElement>("[data-row]");
      if (!li) return;
      const r = li.getBoundingClientRect();
      const x = r.left + r.width * 0.42; // between the title and the details
      const y = r.top + r.height / 2;
      show(x, y);
      toSide(12);
      toX(x);
      toY(y);
    };
    const onBlur = (e: FocusEvent) => {
      if (!list.contains(e.relatedTarget as Node | null)) hide();
    };
    // Scrolling moves the rows under a still pointer: hide rather than show a stale row.
    const onScroll = () => {
      if (shown && !list.matches(":hover")) hide();
    };

    list.addEventListener("pointermove", onMove);
    list.addEventListener("pointerleave", onLeave);
    list.addEventListener("focusin", onFocus);
    list.addEventListener("focusout", onBlur);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", onLeave);
      list.removeEventListener("focusin", onFocus);
      list.removeEventListener("focusout", onBlur);
      window.removeEventListener("scroll", onScroll);
      gsap.killTweensOf(preview);
    };
  }, [enabled]);

  return (
    <>
      <ol
        ref={listRef}
        data-reveal-group
        className={cn(
          "border-b border-line",
          // The rows you're not on step back.
          // (On the link: GSAP's reveal owns the row's own opacity.)
          enabled && "has-[[data-row]:hover]:[&>[data-row]:not(:hover)>a]:opacity-35",
        )}
      >
        {rows.map((row, i) => (
          <li
            key={row.id}
            data-row
            data-reveal-item
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            className="group/row border-t border-line"
          >
            <EnquiryButton
              service={row.service}
              variant="ghost"
              className="grid h-auto w-full grid-cols-[2.5rem_1fr_auto] transition-opacity duration-500 ease-editorial items-center justify-normal gap-x-4 gap-y-2 rounded-none px-0 py-7 text-left whitespace-normal text-ink hover:text-ink md:grid-cols-[3.5rem_1fr_auto] md:py-9 lg:grid-cols-12 lg:gap-x-6 lg:py-11"
            >
              <span className="self-start pt-2 text-[0.9375rem] font-normal text-ink-muted tabular-nums lg:col-span-1">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="lg:col-span-6">
                <span className="block text-[clamp(1.625rem,1rem+2.4vw,3.5rem)] leading-[1.02] font-medium tracking-[-0.035em] transition-transform duration-500 ease-editorial lg:group-hover/row:translate-x-5">
                  {row.title}
                </span>
                <span className="mt-2 block text-[0.9375rem] font-normal text-ink-muted lg:hidden">{row.meta}</span>
              </span>
              <span className="hidden text-[0.9375rem] leading-relaxed font-normal text-ink-muted lg:col-span-4 lg:block">
                <span className="block text-ink">{row.meta}</span>
                <span className="mt-1 block max-w-[38ch]">{row.summary}</span>
              </span>
              {/* Touch / reduced motion: an inline thumbnail instead of the hover preview. */}
              <span
                aria-hidden="true"
                className={cn(
                  "relative block aspect-[4/3] w-20 overflow-hidden rounded-[6px] md:w-28",
                  enabled ? "lg:hidden" : "lg:col-span-1 lg:w-full",
                )}
                style={{ backgroundColor: row.bg }}
              >
                <Image src={row.image} alt="" fill sizes="112px" className="object-cover" />
              </span>
              {enabled && (
                <span
                  aria-hidden="true"
                  className="hidden size-12 items-center justify-center justify-self-end rounded-full border border-line transition-colors duration-500 group-hover/row:border-ember group-hover/row:bg-ember group-hover/row:text-[#111111] lg:col-span-1 lg:flex"
                >
                  <ArrowUpRight className="size-5" strokeWidth={1.75} />
                </span>
              )}
            </EnquiryButton>
          </li>
        ))}
      </ol>

      {/* The floating preview (desktop): one card, its images stacked; the
          active one is wiped in from the bottom. */}
      {enabled && (
        <div
          ref={previewRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-30 aspect-[4/3] w-[min(30vw,440px)] overflow-hidden rounded-[10px] opacity-0 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/12"
        >
          {rows.map((row, i) => (
            <div
              key={row.id}
              className="absolute inset-0 transition-[clip-path] duration-700 ease-editorial"
              style={{
                backgroundColor: row.bg,
                clipPath: i === active ? "inset(0% 0% 0% 0%)" : "inset(100% 0% 0% 0%)",
                zIndex: i === active ? 2 : 1,
              }}
            >
              <Image
                src={row.image}
                alt=""
                fill
                sizes="440px"
                className={cn(
                  "object-cover transition-transform duration-1000 ease-editorial",
                  i === active ? "scale-100" : "scale-110",
                )}
              />
              <span className="absolute bottom-4 left-4 rounded-full bg-[#111111]/70 px-3 py-1 text-[0.75rem] text-[#f2f2ee] backdrop-blur-sm">
                {String(i + 1).padStart(2, "0")} · {row.title}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

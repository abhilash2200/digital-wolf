import { Fragment } from "react";
import { ArrowUpRight } from "lucide-react";
import { EnquiryButton } from "@/components/forms/EnquiryButton";
import { EmberField } from "@/components/motion/EmberField";
import { FrameLines } from "@/components/ui/FrameLines";
import { ANCHORS, CTA } from "@/constants/site";
import { CONTACT, PHILOSOPHY } from "@/constants/content";

/**
 * "Let's Make Your Next Move Matter." The closing CTA band (Dec 2026
 * redesign, layout after a user-supplied footer reference): a full-bleed
 * animated ember light field, the centred headline, one ember action (arrow
 * disc + pill) and the four disciplines along the bottom edge. The footer
 * follows directly, framed by the same hairlines.
 */
export function ContactSection() {
  const disciplines = PHILOSOPHY.capabilities.map((c) => c.title);
  return (
    <section
      id={ANCHORS.contact}
      aria-labelledby="contact-heading"
      className="relative isolate overflow-clip border-b border-white/[0.08] bg-[#111111] text-[#f2f2ee]"
    >
      <EmberField className="-z-10" />
      <FrameLines />

      <div className="container-dw relative z-[2] flex flex-col items-center pt-[clamp(96px,11vw,170px)] text-center">
        <h2
          id="contact-heading"
          data-reveal
          className="max-w-[15ch] text-[clamp(2.5rem,1.6rem+3.6vw,4.75rem)] leading-[1.02] font-medium tracking-[-0.045em] text-balance"
        >
          {CONTACT.heading}
        </h2>
        <p data-reveal className="mt-6 max-w-[46ch] text-[0.9375rem] leading-relaxed text-white/72 md:text-base">
          {CONTACT.body}
        </p>
        <div data-reveal className="mt-10 md:mt-12">
          <EnquiryButton
            variant="ghost"
            className="group/cta h-auto gap-1 p-0 text-[#111111] hover:text-[#111111]"
          >
            <span
              aria-hidden="true"
              className="relative inline-flex size-13 items-center justify-center overflow-hidden rounded-full bg-ember transition-colors duration-300 group-hover/cta:bg-[#ff7a45] md:size-14"
            >
              <ArrowUpRight
                className="size-5 transition-transform duration-500 ease-editorial group-hover/cta:translate-x-6 group-hover/cta:-translate-y-6 motion-reduce:transition-none"
                strokeWidth={1.75}
              />
              <ArrowUpRight
                className="absolute size-5 -translate-x-6 translate-y-6 transition-transform duration-500 ease-editorial group-hover/cta:translate-x-0 group-hover/cta:translate-y-0 motion-reduce:transition-none"
                strokeWidth={1.75}
              />
            </span>
            <span className="inline-flex h-13 min-w-[min(64vw,400px)] items-center justify-center rounded-full bg-ember px-8 text-base font-medium transition-colors duration-300 group-hover/cta:bg-[#ff7a45] md:h-14 md:text-[1.0625rem]">
              {CTA.contact}
            </span>
          </EnquiryButton>
        </div>
      </div>

      {/* The four disciplines, spread along the bottom edge. */}
      <ul
        aria-label="What we bring together"
        className="container-dw relative z-[2] mt-[clamp(80px,9vw,140px)] flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pb-7 text-[0.8125rem] uppercase tracking-[0.04em] text-white/85 md:justify-between md:text-[0.875rem]"
      >
        {disciplines.map((label, i) => (
          <Fragment key={label}>
            {i > 0 && <li aria-hidden="true" className="size-1 rounded-full bg-white/80" />}
            <li>{label}</li>
          </Fragment>
        ))}
      </ul>
    </section>
  );
}

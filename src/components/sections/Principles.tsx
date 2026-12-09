import { EnquiryButton } from "@/components/forms/EnquiryButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CTA } from "@/constants/site";
import { PRINCIPLES } from "@/constants/content";

/**
 * "How We Work With You." Holds the testimonials' place on the homepage
 * until genuine, approved quotes exist: four working commitments, each a
 * restatement of an approved FAQ answer (no praise or results). Same frame
 * as Testimonials: heading and CTA left, numbered rows right.
 */
export function Principles() {
  return (
    <section aria-labelledby="principles-heading" className="section-y">
      <div className="container-dw grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-4">
          <SectionHeading id="principles-heading" eyebrow={PRINCIPLES.eyebrow} title={PRINCIPLES.heading} />
          <div className="mt-10">
            <EnquiryButton variant="glass" size="lg" arrow>
              {CTA.contact}
            </EnquiryButton>
          </div>
        </div>

        <ol data-reveal-group className="border-b border-line lg:col-span-7 lg:col-start-6">
          {PRINCIPLES.items.map((item, i) => (
            <li
              key={item.title}
              data-reveal-item
              className="grid grid-cols-[3rem_1fr] gap-x-4 border-t border-line py-8 md:grid-cols-[4rem_1fr] md:py-10"
            >
              <span className="pt-1.5 text-[0.9375rem] text-ink-muted tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="text-[clamp(1.375rem,1rem+1.2vw,2rem)] leading-[1.15] font-medium tracking-[-0.02em] text-ink">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-[48ch] text-[0.9375rem] leading-relaxed text-ink-muted md:text-base">
                  {item.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

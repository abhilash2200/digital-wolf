import Image from "next/image";
import { ANCHORS, SITE } from "@/constants/site";
import { TRUST } from "@/constants/content";

/**
 * A slim band between the hero and the problems (the nav's "About" anchor).
 * With real client logos it is the trust strip: logos in a continuous, slow
 * marquee of glass pills. Without them it states who Digital Wolf is, from
 * the approved description, rather than showing empty logo slots or a trust
 * claim nothing backs up.
 */
export function TrustSection() {
  if (TRUST.logos.length === 0) return <AboutBand />;

  return (
    <section
      id={ANCHORS.about}
      aria-labelledby="trust-heading"
      className="border-y border-line/70"
    >
      <div className="container-dw grid grid-cols-1 gap-6 py-10 md:py-12 lg:grid-cols-12 lg:items-center lg:gap-x-6">
        <div className="lg:col-span-3" data-reveal>
          <h2 id="trust-heading" className="max-w-[22ch] text-[1.125rem] leading-snug font-medium text-ink">
            {TRUST.heading}
          </h2>
        </div>

        {/* Continuous logo marquee: two identical tracks loop seamlessly; the
            copy is hidden from assistive tech. Pauses on hover/focus; static
            under reduced motion (see .marquee in globals.css). */}
        <div data-reveal className="marquee lg:col-span-9">
          {[false, true].map((copy) => (
            <ul
              key={String(copy)}
              className="marquee-track"
              aria-hidden={copy || undefined}
              aria-label={copy ? undefined : "Clients"}
            >
              {TRUST.logos.map((logo) => (
                    <li key={logo.name} className="liquid-glass flex h-14 w-40 shrink-0 items-center justify-center rounded-full px-5 md:h-16 md:w-44">
                      <Image
                        src={logo.src}
                        alt={copy ? "" : logo.name}
                        width={140}
                        height={48}
                        className="h-6 w-auto object-contain opacity-70 grayscale transition-opacity hover:opacity-100"
                      />
                    </li>
                  ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The band while there are no logos: who we are, in the approved words. */
function AboutBand() {
  return (
    <section id={ANCHORS.about} aria-labelledby="about-heading" className="border-y border-line/70">
      <div className="container-dw grid grid-cols-1 gap-4 py-12 md:py-16 lg:grid-cols-12 lg:gap-x-6" data-reveal>
        <h2 id="about-heading" className="text-[1.125rem] leading-snug font-medium text-ink lg:col-span-3">
          {TRUST.aboutLabel}
        </h2>
        <p className="max-w-[46ch] text-[clamp(1.375rem,1rem+1.2vw,2rem)] leading-[1.25] tracking-[-0.015em] text-ink lg:col-span-9">
          {SITE.description}
        </p>
      </div>
    </section>
  );
}

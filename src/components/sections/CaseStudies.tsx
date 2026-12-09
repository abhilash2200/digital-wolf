import { ArrowUpRight } from "lucide-react";
import { EnquiryButton } from "@/components/forms/EnquiryButton";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SmartLink } from "@/components/ui/SmartLink";
import { Pending } from "@/components/ui/Placeholder";
import { ANCHORS, CTA } from "@/constants/site";
import { SERVICES, WORK } from "@/constants/content";
import type { CaseStudy } from "@/types/site";
import { cn } from "@/lib/cn";
import { WorkRibbon, type WorkCard } from "./WorkRibbon";


/** The approved heading split after each sentence: word-for-word slices. */
const HEADING_LINES = WORK.heading.match(/[^.]+\.?/g)?.map((l) => l.trim()).filter(Boolean) ?? [WORK.heading];

/** The six services in order, with their group: the cards and the list. */
const SERVICE_ROWS = SERVICES.categories.flatMap((c) => c.services.map((svc) => ({ ...svc, group: c.title })));
const CARDS: WorkCard[] = SERVICE_ROWS.map((svc) => ({ title: svc.title, note: svc.group }));

/**
 * Selected work / what we build: a train of service cards runs a fixed 3D
 * spiral on scroll while the poster headline's lines cross, then the cards
 * land as a 3×2 grid and slats close over it into the dark theme (WorkRibbon;
 * desktop pins the stage). All decorative; the list below carries the
 * content: real case studies once they exist (WORK.projects), until then
 * what each service builds, with an action that opens the enquiry for it.
 */
export function CaseStudies() {
  const projects = WORK.projects;
  return (
    <section
      id={ANCHORS.work}
      aria-labelledby="work-heading"
      className="overflow-x-clip"
    >
      <WorkRibbon cards={CARDS}>
        {/* Desktop with motion: the wrappers dissolve (display: contents) and
            the heading becomes a full-stage poster: its two lines cross the
            stage in opposite directions under the card train. */}
        <div className="container-dw lg:motion-safe:contents">
          <div
            data-reveal
            className="grid grid-cols-1 justify-items-start gap-6 lg:max-w-[44rem] lg:motion-safe:contents"
          >
            {/* Draft: the kicker sits between the two lines, centred. */}
            <div
              data-work-cap
              className="lg:motion-safe:absolute lg:motion-safe:top-[calc(31%+clamp(44px,7.4vw,128px)*1.02)] lg:motion-safe:left-1/2 lg:motion-safe:z-[1] lg:motion-safe:-translate-x-1/2"
            >
              <Eyebrow>{WORK.eyebrow}</Eyebrow>
            </div>
            <h2
              id="work-heading"
              className="text-section max-w-[18ch] text-ink lg:motion-safe:absolute lg:motion-safe:inset-x-0 lg:motion-safe:top-[31%] lg:motion-safe:max-w-none lg:motion-safe:text-center lg:motion-safe:text-[clamp(44px,7.4vw,128px)] lg:motion-safe:leading-[0.9] lg:motion-safe:tracking-[-0.045em]"
            >
              {HEADING_LINES.map((line, i) => (
                <span key={line}>
                  <span
                    data-work-line
                    className={cn(
                      "lg:motion-safe:block lg:motion-safe:whitespace-nowrap lg:motion-safe:will-change-transform",
                      i % 2 && "lg:motion-safe:mt-[0.4em]",
                    )}
                  >
                    {line}
                  </span>
                  {i < HEADING_LINES.length - 1 && " "}
                </span>
              ))}
            </h2>
          </div>
        </div>
      </WorkRibbon>

      {/* The dark theme starts here, where the slats closed, and runs to the
          footer (page.tsx). */}
      <div data-dark-start className="theme-dark pt-12 pb-(--section-y) md:pt-16 lg:pt-20">
        <div className="container-dw">
          <ol data-reveal-group className="border-b border-line">
            {projects.length > 0
              ? projects.map((project, i) => (
                  <ProjectRow key={project.id} project={project} index={i + 1} featured={i === 0} />
                ))
              : SERVICE_ROWS.map((svc, i) => <ServiceRow key={svc.id} service={svc} index={i + 1} />)}
          </ol>
          <div className="mt-12 md:mt-16">
            <EnquiryButton size="lg" arrow>
              {CTA.heroPrimary}
            </EnquiryButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/** One service: what it covers and an action that opens the enquiry for it. */
function ServiceRow({ service, index }: { service: (typeof SERVICE_ROWS)[number]; index: number }) {
  return (
    <li
      data-reveal-item
      className="grid grid-cols-[3rem_1fr] gap-x-4 gap-y-3 border-t border-line py-8 md:py-10 lg:grid-cols-12 lg:gap-x-6"
    >
      <span className="pt-1 text-[0.9375rem] text-ink-muted tabular-nums lg:col-span-1">
        {String(index).padStart(2, "0")}
      </span>
      <article
        aria-labelledby={`build-${service.id}`}
        className="col-start-2 grid gap-y-4 lg:col-span-11 lg:col-start-2 lg:grid-cols-11 lg:gap-x-6"
      >
        <div className="lg:col-span-4">
          <h3 id={`build-${service.id}`} className="text-card text-ink">
            {service.title}
          </h3>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">{service.group}</p>
        </div>
        <div className="lg:col-span-4">
          <p className="max-w-[44ch] text-[0.9375rem] leading-relaxed text-ink">{service.summary}</p>
          <ul aria-label={`${service.title}: what it covers`} className="mt-4 flex flex-wrap gap-2">
            {service.items.map((item) => (
              <li key={item} className="rounded-full border border-line px-3 py-1 text-[0.8125rem] text-ink-muted">
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-3 lg:justify-self-end">
          <EnquiryButton
            service={service.id}
            variant="ghost"
            aria-label={`Discuss ${service.title} with us`}
            className="group/link h-auto gap-2 py-1 text-[0.9375rem] font-medium text-ink hover:text-ember"
          >
            Discuss this service
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 transition-transform duration-500 ease-editorial group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
              strokeWidth={1.75}
            />
          </EnquiryButton>
        </div>
      </article>
    </li>
  );
}

function ProjectRow({
  project,
  index,
  featured,
}: {
  project: CaseStudy;
  index: number;
  featured: boolean;
}) {
  const services = project.services.length ? project.services.join(", ") : null;
  return (
    <li
      data-reveal-item
      className="grid grid-cols-[3rem_1fr] gap-x-4 gap-y-3 border-t border-line py-8 md:py-10 lg:grid-cols-12 lg:gap-x-6"
    >
      <span className="pt-1 text-[0.9375rem] text-ink-muted tabular-nums lg:col-span-1">
        {String(index).padStart(2, "0")}
      </span>
      <article
        aria-labelledby={`case-${project.id}`}
        className="col-start-2 grid gap-y-3 lg:col-span-11 lg:col-start-2 lg:grid-cols-11 lg:gap-x-6"
      >
        <div className="lg:col-span-4">
          {featured && (
            <p className="mb-2 text-[0.8125rem] text-ink-muted">
              Featured project
            </p>
          )}
          <h3 id={`case-${project.id}`} className="text-card text-ink">
            {project.client ?? <Pending label="Client name to be supplied" />}
          </h3>
          <p className="mt-2 text-[0.9375rem] text-ink-muted">
            {project.industry ?? <Pending label="Industry to be supplied" />}
          </p>
        </div>
        <dl className="grid gap-3 text-[0.9375rem] lg:col-span-4">
          <div>
            <dt className="sr-only">Challenge</dt>
            <dd className="max-w-[44ch] leading-relaxed text-ink">
              {project.challenge ??
                "Challenge, approach and verified outcomes will be added once project details are supplied."}
            </dd>
          </div>
          {services && (
            <div>
              <dt className="sr-only">Services</dt>
              <dd className="text-ink-muted">{services}</dd>
            </div>
          )}
          {project.outcomes && (
            <div>
              <dt className="sr-only">Verified outcomes</dt>
              <dd className="text-ink-muted">{project.outcomes}</dd>
            </div>
          )}
        </dl>
        <div className="lg:col-span-3 lg:justify-self-end">
          <CaseStudyAction project={project} />
        </div>
      </article>
    </li>
  );
}

function CaseStudyAction({
  project,
  className,
}: {
  project: CaseStudy;
  className?: string;
}) {
  if (project.href) {
    return (
      <SmartLink
        href={project.href}
        className={cn(
          "group/link inline-flex items-center gap-2 py-1 font-medium text-ink",
          className,
        )}
      >
        View case study
        <ArrowUpRight
          aria-hidden="true"
          className="size-4 transition-transform duration-500 ease-editorial group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
          strokeWidth={1.75}
        />
      </SmartLink>
    );
  }
  // No case study page yet — say so rather than linking to a dead route.
  return (
    <p className={cn("text-[0.9375rem] text-ink-muted", className)}>
      Case study coming soon
    </p>
  );
}

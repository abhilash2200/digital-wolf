import { ArrowUpRight } from "lucide-react";
import { EnquiryButton } from "@/components/forms/EnquiryButton";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SmartLink } from "@/components/ui/SmartLink";
import { Pending, PlaceholderTag } from "@/components/ui/Placeholder";
import { ANCHORS, CTA } from "@/constants/site";
import { WORK, WORK_WINDOW } from "@/constants/content";
import type { CaseStudy } from "@/types/site";
import { cn } from "@/lib/cn";
import { WorkRibbon } from "./WorkRibbon";

const isPlaceholder = (project: CaseStudy) => project.client === null;

/**
 * Selected work: an ember ribbon draws itself across the stage on scroll —
 * in from the left, one loop, out to the right — with the project frames
 * riding along it (WorkRibbon; desktop pins the stage). The ribbon is
 * decorative; the numbered list below carries each project's details and
 * case-study action.
 */
export function CaseStudies() {
  const projects = [WORK.featured, ...WORK.supporting];
  return (
    <section
      id={ANCHORS.work}
      aria-labelledby="work-heading"
      className="overflow-x-clip"
    >
      <WorkRibbon frames={WORK.frames} tileNote={WORK.tileNote}>
        <div className="container-dw">
          {/* Left column only: the ribbon's loop owns the right of the stage. */}
          <div className="grid grid-cols-1 justify-items-start gap-6 lg:max-w-[44rem]">
            <SectionHeading
              id="work-heading"
              eyebrow={WORK.eyebrow}
              title={WORK.heading}
            />
            <PlaceholderTag>{WORK.railNote}</PlaceholderTag>
          </div>
        </div>
      </WorkRibbon>

      {/* Desktop: the opened window's surface starts here and runs to the
          footer (WorkWindow), so what follows reads as inside that window. */}
      <div
        className="pt-12 pb-(--section-y) md:pt-16 lg:pt-20 lg:motion-safe:bg-(--window-tone)"
        style={{ ["--window-tone" as string]: WORK_WINDOW.tone }}
      >
        <div className="container-dw">
          {projects.some(isPlaceholder) && (
            <PlaceholderTag className="mb-8">
              Project content pending
            </PlaceholderTag>
          )}
          <ol data-reveal-group className="border-b border-line">
            {projects.map((project, i) => (
              <ProjectRow
                key={project.id}
                project={project}
                index={i + 1}
                featured={i === 0}
              />
            ))}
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

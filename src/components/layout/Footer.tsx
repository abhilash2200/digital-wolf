import { SmartLink as Link } from "@/components/ui/SmartLink";
import { cacheLife } from "next/cache";
import { Wordmark } from "@/components/ui/Wordmark";
import { FrameLines } from "@/components/ui/FrameLines";
import { cn } from "@/lib/cn";
import { NAV_LINKS, SERVICE_LINKS, SITE } from "@/constants/site";

const PAGE_LINKS = [...NAV_LINKS, { label: "Contact", href: "/contact" }];

// Legal pages don't exist yet — shown as pending, never linked to dead routes.
const LEGAL = ["Privacy Policy", "Terms of Use"];

/**
 * Dark footer (Dec 2026 redesign, after a user-supplied reference): wordmark
 * and description on the left, link columns on the right, framed by the same
 * hairlines as the closing CTA band above it on the homepage. Dark on every
 * page. Contact details and socials render only when supplied.
 */
export function Footer() {
  const hasContact = Boolean(SITE.email);

  return (
    <footer className="theme-dark relative">
      <FrameLines />
      <div className="container-dw relative z-[2] grid grid-cols-1 gap-y-14 pt-16 pb-14 md:pt-24 lg:grid-cols-12 lg:gap-x-6 lg:pt-[clamp(96px,8vw,128px)] lg:pb-24">
        <div className="lg:col-span-6">
          <Wordmark className="[&_img]:h-10 md:[&_img]:h-12" />
          <p className="mt-6 max-w-[36ch] text-base leading-[1.45] text-ink/80 md:text-[1.1875rem]">
            {SITE.description}
          </p>
          {SITE.socials.length > 0 && (
            <ul className="mt-10 flex flex-wrap gap-4">
              {SITE.socials.map((social) => (
                <li key={social.href}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 min-w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-[0.8125rem] text-ink transition-colors hover:border-white/30"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-12 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none lg:col-span-6 lg:gap-x-10">
          <FooterNav title="Pages" links={PAGE_LINKS} />
          <FooterNav title="Services" links={SERVICE_LINKS} />
          {hasContact && SITE.email && (
            <div>
              <p className={LABEL}>Email</p>
              <a href={`mailto:${SITE.email}`} className={cn(LINK, "mt-6 inline-block")}>
                {SITE.email}
              </a>
            </div>
          )}
        </div>
      </div>

      <div className="container-dw relative z-[2] flex flex-col gap-3 pb-8 text-[0.875rem] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © <CopyrightYear /> {SITE.name}. All rights reserved.
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          {LEGAL.map((label) => (
            <li key={label}>
              {label} <span className="italic">(pending)</span>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

const LABEL = "text-base text-ink-muted md:text-[1.1875rem]";
const LINK = "text-[1.0625rem] tracking-[-0.01em] text-ink transition-colors hover:text-ember md:text-[1.25rem]";

function FooterNav({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <nav aria-label={`Footer ${title.toLowerCase()}`}>
      <p className={LABEL}>{title}</p>
      <ul className="mt-5 flex flex-col">
        {links.map((link) => (
          <li key={link.label}>
            <Link href={link.href} className={cn(LINK, "inline-block py-1.5")}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Cached so the static shell can be prerendered under Cache Components.
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

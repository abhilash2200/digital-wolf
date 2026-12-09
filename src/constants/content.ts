import type {
  Capability,
  CaseStudy,
  FaqItem,
  ProcessStage,
  ServiceCategory,
  Testimonial,
} from "@/types/site";

/* ------------------------------------------------------------------
   Trust (spec §5.3) — real logos and verifiable metrics only.
   ------------------------------------------------------------------ */
export const TRUST = {
  heading: "Trusted by Businesses Building What’s Next.",
  /** Supplied client logos go here: { name, src }. Empty → placeholder slots. */
  logos: [] as { name: string; src: string }[],
  /** Shown in the band (the nav's "About" anchor) while there are no logos. */
  aboutLabel: "About Digital Wolf",
} as const;

/* ------------------------------------------------------------------
   Services (spec §5.5) — six services in three categories.
   ------------------------------------------------------------------ */
export const SERVICES = {
  eyebrow: "Capabilities",
  heading: "Everything Your Business Needs to Grow Digitally.",
  intro:
    "Six core services across strategy, technology and performance — available individually or brought together as one connected programme.",
  categories: [
    {
      id: "strategy-visibility",
      label: "A",
      title: "Strategy & Visibility",
      services: [
        {
          id: "seo",
          image: "/images/art/svc-seo-ember.webp",
          title: "SEO",
          summary: "Help the right customers find you through search.",
          items: [
            "Technical SEO",
            "On-page SEO",
            "Off-page SEO",
            "Local SEO",
            "Content strategy",
          ],
        },
        {
          id: "digital-strategy",
          image: "/images/art/svc-strategy-ember.webp",
          title: "Digital Strategy",
          summary: "Set clear priorities and a plan that connects every channel.",
          items: [
            "Consulting",
            "Growth planning",
            "Marketing strategy",
            "Analytics and reporting",
          ],
        },
      ],
    },
    {
      id: "technology-experience",
      label: "B",
      title: "Technology & Experience",
      services: [
        {
          id: "development",
          image: "/images/art/svc-development-ember.webp",
          title: "Website & Application Development",
          summary: "Build fast, dependable websites and web applications.",
          items: [
            "Corporate and business websites",
            "E-commerce websites",
            "Web applications",
            "Integrations",
            "Website maintenance",
          ],
        },
        {
          id: "creative",
          image: "/images/art/svc-creative-ember.webp",
          title: "Creative & Design",
          summary: "Shape a consistent brand and experiences people remember.",
          items: [
            "Brand identity",
            "UI/UX design",
            "Advertising creatives",
            "Digital design assets",
          ],
        },
      ],
    },
    {
      id: "performance-engagement",
      label: "C",
      title: "Performance & Engagement",
      services: [
        {
          id: "ppc",
          image: "/images/art/svc-ppc-ember.webp",
          title: "PPC & Performance Marketing",
          summary: "Run paid campaigns that are targeted, tracked and optimised.",
          items: [
            "Google Ads",
            "Meta Ads",
            "Campaign management",
            "Conversion tracking",
            "Landing-page optimisation",
          ],
        },
        {
          id: "social",
          image: "/images/art/svc-social-ember.webp",
          title: "Social Media Marketing",
          summary: "Build an engaged audience with a consistent social presence.",
          items: [
            "Social media strategy",
            "Content planning",
            "Social media management",
            "Social media optimisation",
            "Audience engagement",
          ],
        },
      ],
    },
  ] satisfies ServiceCategory[],
} as const;

/* ------------------------------------------------------------------
   Digital growth philosophy (spec §5.6)
   ------------------------------------------------------------------ */
export const PHILOSOPHY = {
  eyebrow: "Our approach",
  heading: "Different Disciplines. One Connected Vision.",
  intro:
    "Growth rarely comes from one channel working alone. We bring four disciplines together so each one strengthens the others.",
  capabilities: [
    {
      id: "strategy",
      title: "Strategy",
      body: "Clear priorities, grounded in your business goals, audience and market.",
    },
    {
      id: "technology",
      title: "Technology",
      body: "Websites, applications and integrations that are fast, reliable and built to scale.",
    },
    {
      id: "creativity",
      title: "Creativity",
      body: "Brand, design and content that make your business recognisable and worth remembering.",
    },
    {
      id: "performance",
      title: "Performance",
      body: "Search, paid media and social activity that is measured, reviewed and improved.",
    },
  ] satisfies Capability[],
} as const;

/* ------------------------------------------------------------------
   Process (spec §5.7) — approved stage copy.
   ------------------------------------------------------------------ */
export const PROCESS = {
  eyebrow: "Process",
  heading: "A Clear Strategy. A Smarter Way Forward.",
  stages: [
    {
      id: "discover",
      title: "Discover",
      body: "Understand the business, audience, goals, and challenges.",
    },
    {
      id: "define",
      title: "Define",
      body: "Establish priorities, direction, scope, and a practical plan.",
    },
    {
      id: "execute",
      title: "Execute",
      body: "Deliver the agreed strategy through design, development, and marketing.",
    },
    {
      id: "optimise",
      title: "Optimise",
      body: "Review performance, learn, and improve.",
    },
  ] satisfies ProcessStage[],
} as const;

/* ------------------------------------------------------------------
   Selected work (spec §5.8) — real projects only, never invented results.
   Until real projects exist the section shows what we build, service by
   service (from SERVICES above): the card train and grid carry the service
   names, and the list below gives each service's scope. Add real case
   studies to `projects` and they replace that list.
   ------------------------------------------------------------------ */
export const WORK = {
  eyebrow: "What we build",
  heading: "Ideas Into Execution. Execution Into Impact.",
  /** Real, approved case studies only. Empty → the service list shows. */
  projects: [] as CaseStudy[],
} as const;

/* ------------------------------------------------------------------
   Testimonials (spec §5.9) — genuine, approved quotes only.
   ------------------------------------------------------------------ */
export const TESTIMONIALS = {
  eyebrow: "Client words",
  heading: "Good Work Builds Lasting Partnerships.",
  // Genuine, approved quotes only ({ quote, name, role, company }). While
  // empty, the homepage shows PRINCIPLES in this slot instead.
  items: [
  ] as Testimonial[],
} as const;

/* ------------------------------------------------------------------
   How we work with you — shown where testimonials go until genuine quotes
   exist. Each point restates an approved FAQ answer: commitments about how
   we work, no praise, results or service levels.
   ------------------------------------------------------------------ */
export const PRINCIPLES = {
  eyebrow: "Working together",
  heading: "How We Work With You.",
  items: [
    {
      title: "One connected plan",
      body: "Technology, creative and marketing are planned together, so your website and your campaigns support each other.",
    },
    {
      title: "Shaped around your stage",
      body: "Startups, SMEs and established businesses each get an approach built around their goals and resources.",
    },
    {
      title: "Measured from the start",
      body: "We agree the goals and measures that matter to your business, set up tracking to follow them, and review performance regularly.",
    },
    {
      title: "A realistic plan, agreed up front",
      body: "Scope, milestones and timeline are agreed with you during the Define stage, before work begins.",
    },
  ],
} as const;

/* ------------------------------------------------------------------
   FAQ (spec §5.10) — answers avoid unconfirmed timelines, guarantees
   or service levels. Review with the Digital Wolf team before launch.
   ------------------------------------------------------------------ */
export const FAQ = {
  eyebrow: "FAQ",
  heading: "Questions, Answered.",
  items: [
    {
      question: "What services does Digital Wolf provide?",
      answer:
        "We are a full-service digital agency. Our core services are SEO, digital strategy, website and application development, creative and design, PPC and performance marketing, and social media marketing.",
    },
    {
      question: "Can we hire you for individual services?",
      answer:
        "Yes. You can work with us on a single service, such as SEO or a new website, or bring several services together under one connected plan.",
    },
    {
      question: "Do you work with startups and established companies?",
      answer:
        "Yes. We work with startups, SMEs and established businesses. The approach is shaped around each business’s stage, goals and resources.",
    },
    {
      question: "Do you provide website development and digital marketing together?",
      answer:
        "Yes. Bringing technology, creative and marketing together is central to how we work, so your website and your campaigns are planned to support each other.",
    },
    {
      question: "How do you measure campaign performance?",
      answer:
        "We agree the goals and measures that matter to your business at the start, set up tracking to follow them, and review performance regularly so we can learn and improve.",
    },
    {
      question: "What is a typical project timeline?",
      answer:
        "Timelines depend on the scope and complexity of the work. We agree a realistic plan and milestones with you during the Define stage, before work begins.",
    },
    {
      question: "How can we start working together?",
      answer:
        "Start a conversation with us. Tell us about your business, your challenges and where you want to go, and we’ll explore the right next step together.",
    },
  ] satisfies FaqItem[],
} as const;

/* ------------------------------------------------------------------
   Contact CTA (spec §5.11)
   ------------------------------------------------------------------ */
export const CONTACT = {
  heading: "Let’s Make Your Next Move Matter.",
  /** Generated ribbon (scripts/art/pearl-ribbon.html: seed 2.2, zoom 1.8, width .8, 1200×1800). */
  art: "/images/art/contact-ribbon-ember.webp",
  body: "Tell us about your business, your challenges and where you want to go. Let’s explore how Digital Wolf can help you move forward.",
} as const;

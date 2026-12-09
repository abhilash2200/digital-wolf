import { Hero } from "@/components/sections/Hero";
import { TrustSection } from "@/components/sections/TrustSection";
import { ProblemSection } from "@/components/sections/ProblemSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { GrowthPhilosophy } from "@/components/sections/GrowthPhilosophy";
import { ProcessSection } from "@/components/sections/ProcessSection";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { Testimonials } from "@/components/sections/Testimonials";
import { Principles } from "@/components/sections/Principles";
import { TESTIMONIALS } from "@/constants/content";
import { FAQ } from "@/components/sections/FAQ";
import { ContactSection } from "@/components/sections/ContactSection";
import { ScrollChoreography } from "@/components/motion/ScrollChoreography";
import { PageTransition } from "@/components/motion/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <Hero />
      <TrustSection />
      <ProblemSection />
      <ServicesSection />
      <GrowthPhilosophy />
      <ProcessSection />
      <CaseStudies />
      {/* After Selected work's slat transition the page stays dark through
          the footer (data-dark-tail also darkens the layout's footer). */}
      <div className="theme-dark" data-dark-tail>
        {/* Genuine quotes when they exist; until then, how we work. */}
        {TESTIMONIALS.items.length > 0 ? <Testimonials /> : <Principles />}
        <FAQ />
        <ContactSection />
      </div>
      <ScrollChoreography />
    </PageTransition>
  );
}

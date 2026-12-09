import { Hero } from "@/components/sections/Hero";
import { TrustSection } from "@/components/sections/TrustSection";
import { ProblemSection } from "@/components/sections/ProblemSection";
import { ServicesSection } from "@/components/sections/ServicesSection";
import { GrowthPhilosophy } from "@/components/sections/GrowthPhilosophy";
import { ProcessSection } from "@/components/sections/ProcessSection";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { Testimonials } from "@/components/sections/Testimonials";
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
        <Testimonials />
        <FAQ />
        <ContactSection />
      </div>
      <ScrollChoreography />
    </PageTransition>
  );
}

import Header from './sections/Header';
import Hero from './sections/Hero';
import { OperatingModelSection, ProblemSection, ValueSection, VisionSection } from './sections/StorySections';
import EcosystemSection from './sections/EcosystemSection';
import { GovernanceSection, PartnershipSection, RoadmapSection, TeamSection } from './sections/PlanSections';
import MediaCenter from './sections/MediaCenter';
import FaqSection from './sections/FaqSection';
import ContactSection from './sections/ContactSection';
import Footer from './sections/Footer';
import MobileBottomNav, { BOTTOM_NAV_SPACE } from './components/MobileBottomNav';
import SeoHead from './components/SeoHead';
import WatermarkOverlay from './components/auth/WatermarkOverlay';
import AudienceWindow from './features/presentation/AudienceWindow';
import { isAudienceWindow } from './features/presentation/sync';

export default function App() {
  // Second-screen window for the presentation (opened from the presenter console): slide only, nothing else.
  if (typeof window !== 'undefined' && isAudienceWindow(window.location.search)) {
    return (
      <>
        <WatermarkOverlay />
        <AudienceWindow />
      </>
    );
  }

  return (
    <div dir="rtl" lang="ar" className={`min-h-[100dvh] bg-paper text-ink ${BOTTOM_NAV_SPACE}`}>
      <SeoHead />
      <WatermarkOverlay />
      <Header />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Hero />
        <ProblemSection />
        <VisionSection />
        <EcosystemSection />
        <RoadmapSection />
        <GovernanceSection />
        <OperatingModelSection />
        <ValueSection />
        <PartnershipSection />
        <TeamSection />
        <MediaCenter />
        <FaqSection />
        <ContactSection />
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}

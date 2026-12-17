import CountdownVenue from "@/components/landing/CountdownVenue";
import Hero from "@/components/landing/Hero";
import KineticMarquee from "@/components/landing/KineticMarquee";
import Lineup from "@/components/landing/Lineup";
import MusicPlayer from "@/components/landing/MusicPlayer";
import RadioSection from "@/components/landing/RadioSection";
import SiteFooter from "@/components/landing/SiteFooter";
import SiteHeader from "@/components/landing/SiteHeader";
import SmoothScroll from "@/components/landing/SmoothScroll";
import TicketTiers from "@/components/landing/TicketTiers";
import { ConcertProvider } from "@/lib/concert-context";

export default function LandingPage() {
  return (
    <div className="landing-root relative min-h-screen bg-void font-sans text-mist">
      <ConcertProvider>
        <SmoothScroll>
          <SiteHeader />
          <main>
            <Hero />
            <KineticMarquee />
            <Lineup />
            <TicketTiers />
            <CountdownVenue />
            <RadioSection />
          </main>
          <SiteFooter />
          <MusicPlayer />
        </SmoothScroll>
      </ConcertProvider>
    </div>
  );
}

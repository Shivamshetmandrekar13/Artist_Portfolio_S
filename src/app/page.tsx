import type { Metadata } from "next";
import IntroAnimation from "@/components/ui/scroll-morph-hero";
import PortfolioHero from "@/components/ui/portfolio-hero";
import FeaturedCarousel from "@/components/home/FeaturedCarousel";
import type { FlexCarouselItem } from "@/components/ui/FlexCarousel";
import ArtistStatement from "@/components/home/ArtistStatement";
import Recognition from "@/components/home/Recognition";
import CallToAction from "@/components/home/CallToAction";
import { ARTWORKS } from "@/lib/artworks";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: { absolute: "Saish Shetmandrekar — Visual Artist" },
  description:
    "Official portfolio of Saish Shetmandrekar, a contemporary fine artist, portrait painter and photographer based in Goa, India.",
};

const FEATURED_WORKS: FlexCarouselItem[] = [
  ARTWORKS.saree,
  ARTWORKS.balcony,
  ARTWORKS.treeOfLife,
  ARTWORKS.turbanElder,
  ARTWORKS.yellowRoom,
  ARTWORKS.procession,
  ARTWORKS.sevenHorses,
  ARTWORKS.spectacles,
  ARTWORKS.lakeside,
];

export default function HomePage() {
  return (
    <div className={styles.page}>
      {/* Section 1: Hero — Scroll Morph Hero */}
      <section className="relative w-full h-[calc(100svh-var(--nav-h))] min-h-[520px] overflow-hidden border-b border-[var(--color-border-soft)]">
        <IntroAnimation
          introTitle="Saish Shetmandrekar — Visual Artist"
          introSubtitle="SCROLL TO EXPLORE MY CREATIVE WORLD"
          activeHeading="Explore My Art & Stories"
          activeDescription="Discover a collection of paintings, portraits, murals and photographs shaped by my artistic journey. Each creation reflects my passion for colour, culture and visual storytelling."
          theme="dark"
        />
      </section>

      {/* Section 2: Artist Introduction */}
      <section id="introduction" className="relative w-full border-b border-[var(--color-border-soft)]">
        <PortfolioHero scrollTargetId="section-3" />
      </section>

      {/* Section 3: Featured Works — Flex Carousel */}
      <FeaturedCarousel id="section-3" items={FEATURED_WORKS} />

      {/* Section 4: Artist Statement */}
      <section id="section-4" className="relative w-full py-[clamp(5rem,10vw,9rem)]">
        <ArtistStatement />
      </section>

      {/* Section 5: Journey & Milestones */}
      <section
        id="section-5"
        className="relative w-full border-y border-[var(--color-border-soft)] bg-[var(--color-surface)] py-[clamp(5rem,10vw,9rem)]"
      >
        <Recognition />
      </section>

      {/* Section 6: Call to Action */}
      <section id="section-6" className="relative w-full py-[clamp(5rem,10vw,9rem)]">
        <CallToAction />
      </section>
    </div>
  );
}

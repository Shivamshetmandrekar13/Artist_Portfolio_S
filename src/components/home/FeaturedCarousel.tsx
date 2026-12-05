"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import FlexCarousel, { type FlexCarouselControls, type FlexCarouselItem } from "@/components/ui/FlexCarousel";

/** Card height as a fraction of the stage on wide screens. */
const CARD_HEIGHT = 0.5;
/** Widest card aspect (landscape art) that must still fit a narrow screen. */
const MAX_CARD_ASPECT = 1.5;

interface FeaturedCarouselProps {
  id?: string;
  items: FlexCarouselItem[];
}

/**
 * A normal, one-screen section: page scrolling passes straight through to the
 * next section. The artworks change only through the arrow buttons.
 */
export default function FeaturedCarousel({ id, items }: FeaturedCarouselProps) {
  const controls = useRef<FlexCarouselControls | null>(null);
  const [cardHeight, setCardHeight] = useState(CARD_HEIGHT);

  useEffect(() => {
    const update = () => {
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 0;
      // On portrait phones a half-height card is wider than the screen; shrink it so the widest card fits.
      const stageH = window.innerHeight - nav;
      setCardHeight(Math.min(CARD_HEIGHT, (window.innerWidth * 0.88) / (MAX_CARD_ASPECT * stageH)));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const arrow =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] " +
    "bg-[var(--color-surface)] text-[var(--color-gold)] backdrop-blur-md transition-colors " +
    "hover:border-[var(--color-gold)] hover:bg-[var(--color-gold)] hover:text-[var(--color-bg)]";

  return (
    <section
      id={id}
      className="relative h-[calc(100svh-var(--nav-h))] min-h-[560px] w-full border-b border-[var(--color-border-soft)]"
    >
      {/* Overlaid at the top so the carousel keeps the full stage for its layout. */}
      <div className="container pointer-events-none absolute inset-x-0 top-[clamp(1.5rem,5vh,3rem)] z-10">
        <h2 className="text-[clamp(1.125rem,2.2vw,1.75rem)] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
          Featured Artworks
        </h2>
      </div>

      {/* Arrow buttons are the only way to move it (gestures off), so page
          scrolling always passes straight through. They sit under the
          artwork's name and number. */}
      <FlexCarousel
        items={items}
        controlsRef={controls}
        preset="liquid"
        intro="rise"
        cardHeight={cardHeight}
        gap={12}
        squeeze={0.2}
        gestures={false}
        captureWheel={false}
        focusOnClick={false}
        captions
      >
        <div className="flex gap-3">
          <button type="button" className={arrow} onClick={() => controls.current?.previous()} aria-label="Previous artwork">
            <ChevronLeft size={20} />
          </button>
          <button type="button" className={arrow} onClick={() => controls.current?.next()} aria-label="Next artwork">
            <ChevronRight size={20} />
          </button>
        </div>
      </FlexCarousel>
    </section>
  );
}

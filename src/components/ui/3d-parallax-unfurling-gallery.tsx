"use client";

import React, { useRef, useMemo } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { ALL_ARTWORKS } from "@/lib/artworks";
import { proxiedImage } from "@/lib/utils";

// The artist's own paintings, used until the gallery has enough uploads.
const DEFAULT_IMAGES = ALL_ARTWORKS.map((a) => a.src);

// Below this many images the four columns look sparse, so fall back to the defaults.
const MIN_IMAGES = 8;

// Vertical × horizontal fade, intersected so all four edges dissolve
const EDGE_FADE_MASK =
  "linear-gradient(to bottom, transparent, #000 18%, #000 82%, transparent), " +
  "linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)";

interface ImageCardProps {
  src: string;
}

const ImageCard = ({ src }: ImageCardProps) => {
  return (
    <div className="w-full h-[200px] sm:h-[300px] md:h-[400px] flex-shrink-0 bg-[var(--color-surface-2)] transition-transform duration-300 hover:scale-[1.02] cursor-pointer relative will-change-transform backface-hidden transform-3d">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={proxiedImage(src, 640)}
        alt="Gallery artwork"
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover opacity-80 hover:opacity-100 transition-opacity duration-300"
      />
    </div>
  );
};

interface ParallaxUnfurlingGalleryProps {
  /** Image URLs to show. Falls back to the bundled artworks when fewer than 8 are given. */
  images?: string[];
}

export default function ParallaxUnfurlingGallery({ images }: ParallaxUnfurlingGalleryProps) {
  const containerRef = useRef<HTMLElement>(null);

  const colMedia = useMemo(() => {
    const source = images && images.length >= MIN_IMAGES ? images : DEFAULT_IMAGES;
    const col = (n: number) => {
      const base = source.filter((_, i) => i % 4 === n);
      return [...base, ...base];
    };
    return { col1: col(0), col2: col(1), col3: col(2), col4: col(3) };
  }, [images]);

  // Tracks the page (window) scroll across this section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 20,
    mass: 0.5,
  });

  // Banner animations
  const bannerWidth = useTransform(smoothProgress, [0, 0.15], ["90vw", "100vw"]);
  const bannerHeight = useTransform(smoothProgress, [0, 0.15], ["80vh", "100vh"]);
  const bannerRadius = useTransform(smoothProgress, [0, 0.15], ["48px", "0px"]);
  const bannerBorderWidth = useTransform(smoothProgress, [0, 0.15], ["4px", "0px"]);

  // 3D Matrix animations
  const rotateY = useTransform(smoothProgress, [0.15, 1], [-45, -8]);
  const rotateX = useTransform(smoothProgress, [0.15, 1], [25, 4]);
  const rotateZ = useTransform(smoothProgress, [0.15, 1], [15, 2]);
  const translateZ = useTransform(smoothProgress, [0.15, 1], [-800, 0]);

  // Track columns parallax animations
  const yCol1 = useTransform(smoothProgress, [0.15, 1], ["0%", "-40%"]);
  const yCol2 = useTransform(smoothProgress, [0.15, 1], ["-40%", "10%"]);
  const yCol3 = useTransform(smoothProgress, [0.15, 1], ["0%", "-40%"]);
  const yCol4 = useTransform(smoothProgress, [0.15, 1], ["-30%", "20%"]);

  const columns = [
    { key: "col1", y: yCol1, items: colMedia.col1 },
    { key: "col2", y: yCol2, items: colMedia.col2 },
    { key: "col3", y: yCol3, items: colMedia.col3 },
    { key: "col4", y: yCol4, items: colMedia.col4 },
  ];

  return (
    <section
      ref={containerRef}
      className="relative w-full h-[600vh] font-sans"
    >
      <div className="sticky top-0 h-screen w-full flex justify-center items-center overflow-hidden">
        <motion.div
          style={{
            width: bannerWidth,
            height: bannerHeight,
            borderRadius: bannerRadius,
            borderWidth: bannerBorderWidth,
            borderColor: "var(--color-border)",
          }}
          className="relative bg-transparent overflow-hidden flex items-center justify-center max-w-[1920px] mx-auto will-change-transform backface-hidden transform-3d"
        >
          {/* Edges fade to transparent so the grid blends into the site background */}
          <div
            className="absolute inset-0 flex justify-center items-center pointer-events-none"
            style={{
              perspective: "1000px",
              maskImage: EDGE_FADE_MASK,
              WebkitMaskImage: EDGE_FADE_MASK,
              maskComposite: "intersect",
              WebkitMaskComposite: "source-in",
            }}
          >

            {/* Parallax Image Grid Matrix */}
            <motion.div
              style={{
                rotateX,
                rotateY,
                rotateZ,
                z: translateZ,
                transformStyle: "preserve-3d",
              }}
              className="flex gap-4 md:gap-6 justify-center items-center w-[120vw] h-[150vh] origin-center opacity-100 will-change-transform backface-hidden"
            >
              {columns.map((col) => (
                <motion.div
                  key={col.key}
                  style={{ y: col.y }}
                  className="flex flex-col gap-4 md:gap-6 w-[22vw] min-w-[200px] pointer-events-auto"
                >
                  {col.items.map((src, index) => (
                    <ImageCard key={`${col.key}-${index}`} src={src} />
                  ))}
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

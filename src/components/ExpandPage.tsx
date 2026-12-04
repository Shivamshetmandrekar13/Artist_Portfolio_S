import type { ReactNode } from "react";
import ScrollExpand from "@/components/ui/ScrollExpand";

export const SERIF = "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif";

interface ExpandPageProps {
  /** Full-bleed photo behind the page. */
  src: string;
  alt: string;
  /** Small caps line above the resting title. */
  eyebrow: string;
  /** Title held over the resting frame. */
  title: string;
  scrollHint: string;
  /** Content revealed once the photo fills the screen. */
  children: ReactNode;
}

/**
 * Single-section page: a framed photo that opens to full bleed as the page
 * scrolls, then reveals its content over it. Shared by About, Services and
 * Contact so they read as one set.
 */
export default function ExpandPage({ src, alt, eyebrow, title, scrollHint, children }: ExpandPageProps) {
  return (
    // Pulled up under the fixed glass navbar so the expanded image fills the whole viewport.
    <div className="-mt-[var(--nav-h)]">
      <ScrollExpand
        src={src}
        alt={alt}
        title={
          <span className="flex flex-col items-center gap-3" style={{ fontFamily: SERIF }}>
            <span className="font-sans text-[0.75rem] font-medium uppercase tracking-[0.3em] text-white/80">
              {eyebrow}
            </span>
            <span className="font-light tracking-normal">{title}</span>
          </span>
        }
        scrollHint={scrollHint}
        startWidth={42}
        startHeight={58}
        mediaZoom={1.35}
        scrollDistance={1.2}
        holdDistance={0.8}
        overlayScrim={0.45}
        useWindowScroll
      >
        <div className="mx-auto w-full max-w-4xl pt-[var(--nav-h)]">
          {/* Frosted card in the navbar's glass style, more opaque so the text reads over any painting. */}
          <div className="glass-card flex flex-col items-center text-[var(--color-text)]">{children}</div>
        </div>
      </ScrollExpand>
    </div>
  );
}

/** Eyebrow + serif headline used at the top of each revealed block. */
export function ExpandHeading({
  eyebrow,
  children,
  long = false,
}: {
  eyebrow: string;
  children: ReactNode;
  /** Smaller size for headlines that run past two lines. */
  long?: boolean;
}) {
  return (
    <>
      <p className="text-[0.7rem] font-medium uppercase leading-relaxed tracking-[0.3em] text-[var(--color-gold)]">{eyebrow}</p>
      <h1
        className={`mt-[clamp(0.5rem,1.5vh,1rem)] text-balance font-light leading-[1.05] ${
          long
            ? "text-[clamp(1.75rem,min(4.5vw,5.5vh),3.25rem)]"
            : "text-[clamp(2rem,min(5.5vw,7vh),4.25rem)]"
        }`}
        style={{ fontFamily: SERIF }}
      >
        {children}
      </h1>
    </>
  );
}

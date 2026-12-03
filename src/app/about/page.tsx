import type { Metadata } from "next";
import Link from "next/link";
import ExpandPage, { ExpandHeading, SERIF } from "@/components/ExpandPage";

export const metadata: Metadata = {
  title: "About",
  description: "Learn about Saish Shetmandrekar — his journey from Goa, his training in painting and portraiture, and what he tries to capture in his art.",
};

const FACTS = [
  { value: "BFA", label: "Fine Arts Education" },
  { value: "Goa", label: "Based in India" },
  { value: "Painting", label: "Portraiture & Mixed Media" },
];

export default function AboutPage() {
  return (
    <ExpandPage
      src="https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=2400&q=80"
      alt="Paint brushes and canvases in the artist's studio"
      eyebrow="The Artist"
      title="About Me"
      scrollHint="Scroll to step into the studio"
    >
      <ExpandHeading eyebrow="Saish Shetmandrekar · Visual Artist" long>
        I paint emotions through light, colour, and the stories hidden in everyday life.
      </ExpandHeading>

      <div className="mt-[clamp(0.75rem,2.5vh,1.5rem)] max-w-3xl space-y-4 text-[clamp(0.95rem,1.4vw,1.125rem)] leading-relaxed text-white/85">
        <p>
          I grew up in Goa, surrounded by its vibrant culture, natural beauty, and distinctive way of
          life. The colours of the landscape, the character of its people, and the stories found in
          everyday moments have shaped the way I observe and create art.
        </p>
        <p className="hidden [@media(min-width:640px)_and_(min-height:761px)]:block">
          A natural curiosity for drawing and colour led me to a Bachelor of Fine Arts, specialising in
          Painting and Portraiture. Today I try to capture light, shadow, human emotion, and everyday
          moments &mdash; and beyond the easel, photography, music, and travel keep bringing new
          perspectives into my work.
        </p>
      </div>

      <dl className="mt-[clamp(1rem,4vh,2.5rem)] grid w-full max-w-3xl grid-cols-3 gap-4 border-t border-white/20 pt-[clamp(0.75rem,2.5vh,1.5rem)]">
        {FACTS.map(({ value, label }) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <dt className="order-2 text-[0.65rem] uppercase tracking-[0.2em] text-white/60">{label}</dt>
            <dd className="order-1 text-[clamp(1.1rem,2.4vw,1.75rem)] font-light" style={{ fontFamily: SERIF }}>
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-[clamp(1rem,4vh,2.5rem)] flex flex-wrap justify-center gap-4">
        <Link href="/gallery" className="btn btn-primary">
          Explore My Artwork
        </Link>
        <Link href="/contact" className="btn btn-outline !border-white/50 !text-white hover:!border-white">
          Commission an Artwork
        </Link>
      </div>
    </ExpandPage>
  );
}

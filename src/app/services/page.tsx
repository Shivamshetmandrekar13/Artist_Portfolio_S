import type { Metadata } from "next";
import Link from "next/link";
import ExpandPage, { ExpandHeading, SERIF } from "@/components/ExpandPage";

export const metadata: Metadata = {
  title: "Commissions",
  description:
    "Commission an original artwork or a custom wall mural from Saish Shetmandrekar — portraits, landscapes, places, pets and cultural themes.",
};

const SERVICES = [
  {
    title: "Custom Commissions",
    body: "An original artwork created around your ideas, preferences, and personal story, from the first concept to the finished painting.",
  },
  {
    title: "Wall Murals",
    body: "Custom-designed murals that transform walls and spaces through colour, creativity, and visual storytelling.",
  },
];

export default function ServicesPage() {
  return (
    <ExpandPage
      src="https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=2400&q=80"
      alt="Paint brushes laying colour onto a canvas"
      eyebrow="What I Offer"
      title="Commissions"
      scrollHint="Scroll to see what we can make together"
    >
      <ExpandHeading eyebrow="Custom Commissions · Wall Murals">
        Let&rsquo;s Create Something Meaningful Together.
      </ExpandHeading>

      <p className="mt-[clamp(0.75rem,2.5vh,1.5rem)] max-w-2xl text-[clamp(0.95rem,1.4vw,1.125rem)] leading-relaxed text-white/85">
        Every project begins with a conversation about your ideas, inspiration, and expectations. We
        discuss the subject, style, colours, and details before shaping your vision into a personalised
        work of art.
      </p>

      <ul className="mt-[clamp(1rem,4vh,2.5rem)] grid w-full max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-[var(--r-lg)] border border-white/20 bg-white/20 text-left">
        {SERVICES.map(({ title, body }, i) => (
          <li key={title} className="flex flex-col gap-2 bg-black/30 p-4 backdrop-blur-sm sm:p-[clamp(1rem,2.5vh,1.5rem)]">
            <span className="text-[0.65rem] tracking-[0.2em] text-white/50">0{i + 1}</span>
            <h2 className="text-[clamp(1.1rem,1.8vw,1.4rem)] font-light leading-tight" style={{ fontFamily: SERIF }}>
              {title}
            </h2>
            <p className="hidden text-sm leading-relaxed text-white/75 [@media(min-width:640px)_and_(min-height:641px)]:block">{body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-[clamp(1rem,4vh,2.5rem)] flex flex-wrap justify-center gap-4">
        <Link href="/contact" className="btn btn-primary">
          Discuss a Project
        </Link>
        <Link href="/gallery" className="btn btn-outline !border-white/50 !text-white hover:!border-white">
          Explore My Artwork
        </Link>
      </div>
    </ExpandPage>
  );
}

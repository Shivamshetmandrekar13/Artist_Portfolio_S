import type { Metadata } from "next";
import Link from "next/link";
import ExpandPage, { ExpandHeading, SERIF } from "@/components/ExpandPage";
import EnquiryButton from "@/components/enquiry/EnquiryButton";
import { ARTWORKS } from "@/lib/artworks";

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
      src={ARTWORKS.saree.src}
      alt={ARTWORKS.saree.alt}
      eyebrow="What I Offer"
      title="Commissions"
      scrollHint="Scroll to see what we can make together"
    >
      <ExpandHeading eyebrow="Custom Commissions · Wall Murals">
        Let&rsquo;s Create Something Meaningful Together.
      </ExpandHeading>

      <p className="mt-[clamp(0.75rem,2.5vh,1.5rem)] max-w-2xl text-[clamp(0.95rem,1.4vw,1.125rem)] leading-relaxed text-[var(--color-text)]">
        Every project begins with a conversation about your ideas, inspiration, and expectations. We
        discuss the subject, style, colours, and details before shaping your vision into a personalised
        work of art.
      </p>

      <ul className="mt-[clamp(1rem,4vh,2.5rem)] grid w-full max-w-3xl grid-cols-2 gap-px overflow-hidden rounded-[var(--r-lg)] border border-[var(--color-border)] bg-[var(--color-border)] text-left">
        {SERVICES.map(({ title, body }, i) => (
          <li key={title} className="flex flex-col gap-2 bg-[var(--color-bg)]/60 p-4 sm:p-[clamp(1rem,2.5vh,1.5rem)]">
            <span className="text-[0.65rem] tracking-[0.2em] text-[var(--color-gold)]">0{i + 1}</span>
            <h2 className="text-[clamp(1.1rem,1.8vw,1.4rem)] font-light leading-tight" style={{ fontFamily: SERIF }}>
              {title}
            </h2>
            <p className="hidden text-sm leading-relaxed text-[var(--color-text-muted)] [@media(min-width:640px)_and_(min-height:641px)]:block">{body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-[clamp(1rem,4vh,2.5rem)] flex flex-wrap justify-center gap-4">
        <EnquiryButton enquiry="commission" className="btn btn-primary">
          Discuss a Project
        </EnquiryButton>
        <Link href="/gallery" className="btn btn-outline">
          Explore My Artwork
        </Link>
      </div>
    </ExpandPage>
  );
}

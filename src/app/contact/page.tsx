import type { Metadata } from "next";
import ExpandPage, { ExpandHeading, SERIF } from "@/components/ExpandPage";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with Saish Shetmandrekar for art commissions, portraits, murals, collaborations and exhibitions.",
};

const EMAIL = "saishshetmandrekar@gmail.com";

const CHANNELS = [
  { label: "Email", value: EMAIL, href: `mailto:${EMAIL}` },
  { label: "Instagram", value: "@__chitra_vichitra___", href: "https://www.instagram.com/__chitra_vichitra___/" },
  { label: "Studio", value: "Mandrem, Goa", note: "Saish SMK Artspace" },
];

export default function ContactPage() {
  return (
    <ExpandPage
      src="https://images.unsplash.com/photo-1452802447250-470a88ac82bc?auto=format&fit=crop&w=2400&q=80"
      alt="A well-used paint palette full of colour"
      eyebrow="Get In Touch"
      title="Contact"
      scrollHint="Scroll to say hello"
    >
      <ExpandHeading eyebrow="Commissions · Portraits · Murals · Collaborations">
        Let&rsquo;s bring your vision to life.
      </ExpandHeading>

      <p className="mt-6 max-w-2xl text-[clamp(0.95rem,1.4vw,1.125rem)] leading-relaxed text-white/85">
        Have an idea for a painting, portrait, mural, or creative collaboration? I&rsquo;d love to hear
        about it. Share your thoughts, and let&rsquo;s explore how we can bring your vision to life. I
        personally read and respond to every enquiry.
      </p>

      <dl className="mt-10 grid w-full max-w-3xl grid-cols-1 gap-6 border-t border-white/20 pt-6 sm:grid-cols-[1.5fr_1fr_1fr]">
        {CHANNELS.map(({ label, value, href, note }) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <dt className="text-[0.65rem] uppercase tracking-[0.2em] text-white/60">{label}</dt>
            <dd
              className={`font-light ${label === "Email" ? "text-[clamp(1rem,1.6vw,1.25rem)]" : "text-[clamp(1.1rem,2vw,1.5rem)]"}`}
              style={{ fontFamily: SERIF }}
            >
              {href ? (
                <a
                  href={href}
                  className="border-b border-white/30 transition-colors hover:border-white"
                  {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {value}
                </a>
              ) : (
                value
              )}
            </dd>
            {note && <dd className="text-xs text-white/60">{note}</dd>}
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <a href={`mailto:${EMAIL}?subject=Art%20enquiry`} className="btn btn-primary">
          Get in Touch
        </a>
      </div>
    </ExpandPage>
  );
}

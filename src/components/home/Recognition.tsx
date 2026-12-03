"use client";

import { useEffect, useRef } from "react";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import SectionHeader from "./SectionHeader";

// Only the figures the artist confirmed. Exhibitions and countries were left
// blank, and the awards and exhibitions lists are hidden at the artist's request.
const STATS = [
  { value: 7, suffix: "+", label: "Years of practice" },
  { value: 10, suffix: "+", label: "Works in private collections" },
  { value: 4, suffix: "", label: "Mediums in practice" },
];

const EASE = [0.16, 1, 0.3, 1] as const;

function CountUp({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    if (!inView || !node) return;
    if (reduced) {
      node.textContent = `${to}${suffix}`;
      return;
    }
    const controls = animate(0, to, {
      duration: 1.8,
      ease: EASE,
      onUpdate: (v) => {
        node.textContent = `${Math.round(v)}${suffix}`;
      },
    });
    return () => controls.stop();
  }, [inView, reduced, to, suffix]);

  return <span ref={ref}>0{suffix}</span>;
}

export default function Recognition() {
  return (
    <div className="container">
      {/* Heading */}
      <div className="grid gap-8 md:grid-cols-12 md:items-end">
        <div className="md:col-span-7">
          <SectionHeader label="My Journey" />
          <h2 className="mt-8 text-[clamp(2.5rem,6vw,4.75rem)] font-light leading-[1]">
            Art, Milestones &amp; <em className="text-[var(--color-gold)]">Recognition</em>
          </h2>
        </div>
        <p className="max-w-md text-[0.975rem] leading-relaxed text-[var(--color-text-muted)] md:col-span-5">
          My journey began with a deep curiosity for art, which grew into a dedicated practice through
          my BFA in Fine Arts, specialising in Painting and Portraiture. Today, I continue to explore
          my artistic vision through paintings, portraits, murals, and photography, creating work
          inspired by light, colour, culture, and the stories of everyday life.
        </p>
      </div>

      {/* Stats */}
      <dl className="mt-16 grid grid-cols-1 gap-px overflow-hidden rounded-[var(--r-lg)] border border-[var(--color-border-soft)] bg-[var(--color-border-soft)] sm:grid-cols-3">
        {STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, delay: i * 0.08, ease: EASE }}
            className="flex flex-col gap-2 bg-[var(--color-surface)] p-6 md:p-8"
          >
            <dt className="order-2 text-[0.75rem] uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
              {stat.label}
            </dt>
            <dd className="font-display order-1 text-[clamp(2.75rem,5vw,4rem)] font-light leading-none text-[var(--color-text)]">
              <CountUp to={stat.value} suffix={stat.suffix} />
            </dd>
          </motion.div>
        ))}
      </dl>
    </div>
  );
}

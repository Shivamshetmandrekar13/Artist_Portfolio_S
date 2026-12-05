"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import GlassSurface from "@/components/ui/GlassSurface";
import EnquiryButton from "@/components/enquiry/EnquiryButton";
import styles from "./Navbar.module.css";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/gallery", label: "Artwork" },
  { href: "/services", label: "Commissions" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the menu on route change. Done during render (React's pattern for
  // resetting state when a value changes) rather than in an effect.
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ""}`}>
      <div className={`${styles.bar} container`}>
        <GlassSurface
          width="100%"
          height="100%"
          borderRadius={28}
          distortionScale={-180}
          displace={0.5}
          backgroundOpacity={scrolled ? 0.6 : 0.35}
          className={styles.glass}
        >
      <nav className={styles.nav}>
        {/* Logo */}
        <Link href="/" className={styles.logo} aria-label="Saish Shetmandrekar — home">
          <span className={styles.logoInitial}>SMK</span>
          <span className={styles.logoText}>
            <span className={styles.logoName}>Saish Shetmandrekar</span>
            <span className={styles.logoSub}>Artist · Painter · Photographer</span>
          </span>
        </Link>

        {/* Desktop links */}
        <ul className={styles.links}>
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className={`${styles.link} ${
                  pathname === href ? styles.active : ""
                }`}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div className={styles.actions}>
          <EnquiryButton
            enquiry="collaboration"
            className="btn btn-outline"
            style={{ fontSize: "0.75rem", padding: "0.5rem 1.25rem" }}
          >
            Let&rsquo;s Collaborate
          </EnquiryButton>
        </div>

        {/* Hamburger */}
        <button
          className={`${styles.hamburger} ${menuOpen ? styles.open : ""}`}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>
        </GlassSurface>
      </div>

      {/* Mobile menu */}
      <div className={`${styles.mobileMenu} ${menuOpen ? styles.mobileOpen : ""}`}>
        <ul className={styles.mobileLinks}>
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className={`${styles.mobileLink} ${
                  pathname === href ? styles.active : ""
                }`}
              >
                {label}
              </Link>
            </li>
          ))}
          <li>
            <EnquiryButton
              enquiry="collaboration"
              className="btn btn-primary"
              style={{ marginTop: "0.5rem" }}
              onClick={() => setMenuOpen(false)}
            >
              Let&rsquo;s Collaborate
            </EnquiryButton>
          </li>
        </ul>
      </div>
    </header>
  );
}

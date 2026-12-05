"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Images, Inbox, LayoutDashboard, LogOut, Plus, Tags } from "lucide-react";
import type { AdminData } from "@/lib/admin/data";
import type { Painting } from "@/types/painting";
import { logout } from "./actions";
import { Button, cx, FeedbackProvider } from "./ui";
import Overview from "./views/Overview";
import Artworks from "./views/Artworks";
import ArtworkEditor from "./views/ArtworkEditor";
import Enquiries from "./views/Enquiries";
import Library from "./views/Library";

export type View = "overview" | "artworks" | "enquiries" | "library";

/** How often the panel checks for new enquiries while it's open and visible. */
const POLL_MS = 60_000;

export default function AdminApp(data: AdminData) {
  const router = useRouter();
  const [view, setView] = useState<View>("overview");
  // null = closed, "new" = adding, otherwise the painting being edited.
  const [editing, setEditing] = useState<Painting | "new" | null>(null);
  const [openEnquiry, setOpenEnquiry] = useState<string | null>(null);
  const [signingOut, startSignOut] = useTransition();

  const newCount = data.enquiries.filter((e) => e.status === "new").length;

  // Keep the inbox fresh without a manual reload.
  useEffect(() => {
    const tick = () => document.visibilityState === "visible" && router.refresh();
    const id = window.setInterval(tick, POLL_MS);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, [router]);

  const go = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
  };

  const nav: { id: View; label: string; icon: typeof Inbox; count?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "artworks", label: "Artworks", icon: Images, count: data.paintings.length },
    { id: "enquiries", label: "Enquiries", icon: Inbox, count: newCount },
    { id: "library", label: "Library", icon: Tags },
  ];

  const signOut = () => startSignOut(() => logout());

  return (
    <FeedbackProvider>
      <div className="lg:pl-64">
        {/* Sidebar (desktop) */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[#EAE0CF] bg-[#FFFDF9] lg:flex">
          <Brand />
          <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="Admin">
            {nav.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                onClick={() => go(id)}
                aria-current={view === id ? "page" : undefined}
                className={cx(
                  "flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                  view === id ? "bg-[#3B2108] text-white" : "text-[#5C3A17] hover:bg-[#F3EADB]"
                )}
              >
                <Icon className="size-[18px]" />
                {label}
                {!!count && (
                  <span
                    className={cx(
                      "ml-auto rounded-full px-2 py-0.5 text-xs",
                      id === "enquiries"
                        ? "bg-[#B45309] text-white"
                        : view === id
                          ? "bg-white/15 text-white"
                          : "bg-[#F3EADB] text-[#8A6A4A]"
                    )}
                  >
                    {count}
                  </span>
                )}
              </button>
            ))}
            <Button variant="primary" className="mt-4" onClick={() => setEditing("new")}>
              <Plus className="size-4" /> Add artwork
            </Button>
          </nav>
          <div className="flex flex-col gap-1 border-t border-[#EAE0CF] p-3">
            <a href="/" target="_blank" rel="noopener" className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-[#5C3A17] hover:bg-[#F3EADB]">
              <ExternalLink className="size-[18px]" /> View website
            </a>
            <button type="button" onClick={signOut} disabled={signingOut} className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-[#5C3A17] hover:bg-[#F3EADB]">
              <LogOut className="size-[18px]" /> {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </aside>

        {/* Top bar (phones and tablets) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#EAE0CF] bg-[#FFFDF9]/95 px-4 backdrop-blur lg:hidden">
          <Brand compact />
          <div className="flex items-center gap-1">
            <a href="/" target="_blank" rel="noopener" className="flex size-10 items-center justify-center rounded-lg text-[#5C3A17] hover:bg-[#F3EADB]" aria-label="View website">
              <ExternalLink className="size-5" />
            </a>
            <button type="button" onClick={signOut} disabled={signingOut} className="flex size-10 items-center justify-center rounded-lg text-[#5C3A17] hover:bg-[#F3EADB]" aria-label="Sign out">
              <LogOut className="size-5" />
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          <SetupNotice setup={data.setup} />

          {view === "overview" && (
            <Overview
              data={data}
              onNavigate={go}
              onAddArtwork={() => setEditing("new")}
              onOpenEnquiry={(id) => {
                setOpenEnquiry(id);
                go("enquiries");
              }}
            />
          )}
          {view === "artworks" && (
            <Artworks paintings={data.paintings} taxonomy={data.taxonomy} onAdd={() => setEditing("new")} onEdit={setEditing} />
          )}
          {view === "enquiries" && (
            <Enquiries enquiries={data.enquiries} paintings={data.paintings} openId={openEnquiry} onOpen={setOpenEnquiry} />
          )}
          {view === "library" && <Library taxonomy={data.taxonomy} paintings={data.paintings} ready={data.setup.schema} />}
        </main>

        {/* Bottom tabs (phones and tablets) */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#EAE0CF] bg-[#FFFDF9]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
          aria-label="Admin"
        >
          {nav.slice(0, 2).map((n) => (
            <TabButton key={n.id} {...n} active={view === n.id} onClick={() => go(n.id)} />
          ))}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setEditing("new")}
              className="flex size-12 items-center justify-center rounded-full bg-[#B45309] text-white shadow-lg shadow-[#B45309]/30"
              aria-label="Add artwork"
            >
              <Plus className="size-6" />
            </button>
          </div>
          {nav.slice(2).map((n) => (
            <TabButton key={n.id} {...n} active={view === n.id} onClick={() => go(n.id)} />
          ))}
        </nav>
      </div>

      <ArtworkEditor
        // Remount per artwork so the form starts from its saved values.
        key={editing === "new" ? "new" : (editing?.id ?? "closed")}
        painting={editing === "new" ? null : editing}
        open={editing !== null}
        taxonomy={data.taxonomy}
        onClose={() => setEditing(null)}
      />
    </FeedbackProvider>
  );
}

function Brand({ compact }: { compact?: boolean }) {
  return (
    <div className={cx("flex items-center gap-3", !compact && "h-16 border-b border-[#EAE0CF] px-5")}>
      <span className="flex size-9 items-center justify-center rounded-lg bg-[#3B2108] font-serif text-xs font-semibold tracking-wider text-[#FDF3DC]">
        SMK
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-[#2B1A0A]">Saish SMK Artspace</span>
        <span className="block text-xs text-[#8A6A4A]">Studio admin</span>
      </span>
    </div>
  );
}

function TabButton({
  label,
  icon: Icon,
  count,
  active,
  onClick,
  id,
}: {
  id: View;
  label: string;
  icon: typeof Inbox;
  count?: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cx("relative flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium", active ? "text-[#B45309]" : "text-[#8A6A4A]")}
    >
      <Icon className="size-5" />
      {label}
      {id === "enquiries" && !!count && (
        <span className="absolute left-1/2 top-2 ml-1.5 min-w-[18px] rounded-full bg-[#B45309] px-1 text-center text-[0.625rem] leading-[18px] text-white">
          {count}
        </span>
      )}
    </button>
  );
}

function SetupNotice({ setup }: { setup: AdminData["setup"] }) {
  const steps = [
    !setup.database && {
      title: "Connect the database",
      text: "Add SUPABASE_SECRET_KEY (Supabase → Project Settings → API Keys → Secret key) to .env.local and to your hosting settings, then restart the server.",
    },
    setup.database && !setup.schema && {
      title: "Finish the database setup",
      text: "Open Supabase → SQL Editor, paste the contents of supabase-setup.sql from the project, and click Run. It is safe to run more than once.",
    },
    !setup.email && {
      title: "Turn on email notifications",
      text: "Enquiries are saved here either way. To also get an email for each one, add RESEND_API_KEY (free at resend.com, sign up with the email you want notifications on).",
    },
  ].filter(Boolean) as { title: string; text: string }[];

  if (!steps.length) return null;
  return (
    <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5">
      <p className="text-sm font-semibold text-amber-900">Finish setting up</p>
      <ol className="mt-2 space-y-2">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 text-sm text-amber-900/90">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-xs font-semibold">{i + 1}</span>
            <span>
              <span className="font-medium">{s.title}.</span> {s.text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

"use client";

import { ArrowRight, Images, Inbox, Plus, Sparkles, Tag } from "lucide-react";
import type { AdminData } from "@/lib/admin/data";
import { proxiedImage } from "@/lib/utils";
import { ENQUIRY_TYPE_LABELS } from "@/types/enquiry";
import type { View } from "../AdminApp";
import { Badge, Button, timeAgo, useNow } from "../ui";

export default function Overview({
  data,
  onNavigate,
  onAddArtwork,
  onOpenEnquiry,
}: {
  data: AdminData;
  onNavigate: (v: View) => void;
  onAddArtwork: () => void;
  onOpenEnquiry: (id: string) => void;
}) {
  const { paintings, enquiries } = data;
  const now = useNow();
  const today = now === null ? null : new Date(now);
  const monthStart = today ? new Date(today.getFullYear(), today.getMonth(), 1) : null;

  const stats = [
    { label: "New enquiries", value: enquiries.filter((e) => e.status === "new").length, icon: Inbox, view: "enquiries" as View, accent: true },
    {
      label: "Enquiries this month",
      value: monthStart ? enquiries.filter((e) => new Date(e.created_at) >= monthStart).length : 0,
      icon: Sparkles,
      view: "enquiries" as View,
    },
    { label: "Artworks", value: paintings.length, icon: Images, view: "artworks" as View },
    { label: "Available", value: paintings.filter((p) => p.is_available).length, icon: Tag, view: "artworks" as View },
  ];

  const hour = today?.getHours();
  const greeting = hour === undefined ? "Welcome back" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const recent = enquiries.slice(0, 5);

  return (
    <div className="space-y-5 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#8A6A4A]">{greeting}, Saish</p>
          <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:mt-1 sm:text-3xl">Studio overview</h1>
        </div>
        {/* On phones the floating + button in the tab bar does this. */}
        <div className="hidden sm:block">
          <Button variant="primary" onClick={onAddArtwork}>
            <Plus className="size-4" /> Add artwork
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, view, accent }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(view)}
            className={
              "group flex min-w-0 flex-col rounded-2xl border p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md sm:p-5 " +
              (accent && value ? "border-[#B45309] bg-[#B45309] text-white" : "border-[#EAE0CF] bg-white")
            }
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-2xl font-semibold leading-none tabular-nums sm:text-3xl">{value}</span>
              <Icon className={"size-[18px] shrink-0 sm:size-5 " + (accent && value ? "text-white/80" : "text-[#B45309]")} />
            </span>
            <span className={"mt-2 text-[0.8125rem] leading-snug sm:text-sm " + (accent && value ? "text-white/85" : "text-[#8A6A4A]")}>
              {label}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-[#EAE0CF] bg-white lg:col-span-3">
          <header className="flex items-center justify-between border-b border-[#F1E9DB] px-4 py-3 sm:px-5 sm:py-4">
            <h2 className="font-semibold">Latest enquiries</h2>
            <button type="button" onClick={() => onNavigate("enquiries")} className="flex items-center gap-1 text-sm text-[#B45309] hover:underline">
              View all <ArrowRight className="size-4" />
            </button>
          </header>
          {recent.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-[#8A6A4A]">
              No enquiries yet. When someone sends the form on your website, it shows up here.
            </p>
          ) : (
            <ul className="divide-y divide-[#F1E9DB]">
              {recent.map((e) => (
                <li key={e.id}>
                  <button type="button" onClick={() => onOpenEnquiry(e.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#FDFAF4] sm:px-5 sm:py-3.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F3EADB] text-sm font-semibold uppercase text-[#6B4A2B]">
                      {e.name.charAt(0)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={"truncate text-sm " + (e.status === "new" ? "font-semibold" : "font-medium")}>{e.name}</span>
                        {e.status === "new" && <span className="size-2 shrink-0 rounded-full bg-[#B45309]" aria-label="New" />}
                        <span className="ml-auto shrink-0 text-xs text-[#8A6A4A]">{timeAgo(e.created_at, now)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-[#8A6A4A]">
                        {e.painting_title ? `“${e.painting_title}”` : ENQUIRY_TYPE_LABELS[e.type]} · {e.message}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[#EAE0CF] bg-white lg:col-span-2">
          <header className="flex items-center justify-between border-b border-[#F1E9DB] px-4 py-3 sm:px-5 sm:py-4">
            <h2 className="font-semibold">Recently added</h2>
            <button type="button" onClick={() => onNavigate("artworks")} className="flex items-center gap-1 text-sm text-[#B45309] hover:underline">
              All artworks <ArrowRight className="size-4" />
            </button>
          </header>
          {paintings.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-[#8A6A4A]">Your gallery is empty.</p>
              <Button variant="primary" size="sm" className="mt-4" onClick={onAddArtwork}>
                <Plus className="size-4" /> Add your first artwork
              </Button>
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2 p-3 sm:p-4">
              {paintings.slice(0, 6).map((p) => (
                <li key={p.id} className="relative aspect-square overflow-hidden rounded-lg bg-[#F3EADB]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={proxiedImage(p.image_url, 640)} alt={p.title} loading="lazy" className="size-full object-cover" />
                  {!p.is_available && (
                    <span className="absolute left-1.5 top-1.5">
                      <Badge>Sold</Badge>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

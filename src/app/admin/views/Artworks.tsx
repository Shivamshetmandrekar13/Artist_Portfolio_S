"use client";

import { useMemo, useState, useTransition } from "react";
import { ImagePlus, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { Painting } from "@/types/painting";
import type { TaxonomyItem } from "@/types/taxonomy";
import { proxiedImage } from "@/lib/utils";
import { deletePainting, setPaintingAvailability } from "../actions";
import { Button, Chip, cx, EmptyState, Toggle, useFeedback } from "../ui";

type Availability = "all" | "available" | "sold";

export default function Artworks({
  paintings,
  taxonomy,
  onAdd,
  onEdit,
}: {
  paintings: Painting[];
  taxonomy: TaxonomyItem[];
  onAdd: () => void;
  onEdit: (p: Painting) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [availability, setAvailability] = useState<Availability>("all");

  // Only categories that have artworks are useful as filters.
  const categories = useMemo(() => {
    const used = new Set(paintings.map((p) => p.category));
    const ordered = taxonomy.filter((t) => t.kind === "category" && used.has(t.name)).map((t) => t.name);
    for (const c of used) if (!ordered.includes(c)) ordered.push(c);
    return ordered;
  }, [paintings, taxonomy]);

  const q = query.trim().toLowerCase();
  const shown = paintings.filter(
    (p) =>
      (!category || p.category === category) &&
      (availability === "all" || (availability === "available") === p.is_available) &&
      (!q ||
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q)))
  );
  const filtered = !!q || !!category || availability !== "all";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Artworks</h1>
          <p className="mt-1 text-sm text-[#8A6A4A]">
            {paintings.length} in your gallery · {paintings.filter((p) => p.is_available).length} available
          </p>
        </div>
        <Button variant="primary" onClick={onAdd}>
          <Plus className="size-4" /> Add artwork
        </Button>
      </div>

      {paintings.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B39C80]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title, category or tag"
                className="h-10 w-full rounded-lg border border-[#E6DCCB] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#C98A3E] focus:ring-4 focus:ring-[#C98A3E]/15"
              />
            </div>
            <div className="inline-flex h-10 shrink-0 rounded-lg border border-[#E6DCCB] bg-white p-1" role="group" aria-label="Availability">
              {(["all", "available", "sold"] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={availability === a}
                  onClick={() => setAvailability(a)}
                  className={cx(
                    "flex-1 rounded-md px-3 text-sm capitalize transition-colors",
                    availability === a ? "bg-[#3B2108] text-white" : "text-[#6B4A2B] hover:bg-[#F3EADB]"
                  )}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
          {categories.length > 1 && (
            <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              <Chip selected={category === null} onClick={() => setCategory(null)}>
                All
              </Chip>
              {categories.map((c) => (
                <Chip key={c} selected={category === c} onClick={() => setCategory(category === c ? null : c)} className="shrink-0">
                  {c}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}

      {paintings.length === 0 ? (
        <EmptyState
          icon={<ImagePlus className="size-6" />}
          title="No artworks yet"
          text="Add your first painting. It appears in the gallery on your website as soon as you save it."
          action={
            <Button variant="primary" onClick={onAdd}>
              <Plus className="size-4" /> Add artwork
            </Button>
          }
        />
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E6DCCB] py-14 text-center text-sm text-[#8A6A4A]">
          Nothing matches these filters.
          {filtered && (
            <button
              type="button"
              className="ml-2 inline-flex items-center gap-1 text-[#B45309] hover:underline"
              onClick={() => {
                setQuery("");
                setCategory(null);
                setAvailability("all");
              }}
            >
              <X className="size-3.5" /> Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {shown.map((p) => (
            <ArtworkCard key={p.id} painting={p} onEdit={() => onEdit(p)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function ArtworkCard({ painting: p, onEdit }: { painting: Painting; onEdit: () => void }) {
  const { toast, confirm } = useFeedback();
  const [pending, start] = useTransition();
  // Shown immediately; the server value takes over after the refresh.
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const available = optimistic ?? p.is_available;

  const toggle = (v: boolean) => {
    setOptimistic(v);
    start(async () => {
      const res = await setPaintingAvailability(p.id, v);
      setOptimistic(null);
      if (res.ok) toast(v ? `“${p.title}” is now available` : `“${p.title}” marked as sold`);
      else toast(res.error, "error");
    });
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Delete “${p.title}”?`,
      text: "It will be removed from your website and its image deleted. This can’t be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    start(async () => {
      const res = await deletePainting(p.id);
      if (res.ok) toast("Artwork deleted");
      else toast(res.error, "error");
    });
  };

  return (
    <li className={cx("group flex flex-col overflow-hidden rounded-2xl border border-[#EAE0CF] bg-white transition hover:shadow-md", pending && "opacity-60")}>
      <button type="button" onClick={onEdit} className="relative block aspect-[4/5] overflow-hidden bg-[#F3EADB]" aria-label={`Edit ${p.title}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={proxiedImage(p.image_url, 640)}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-1 text-[0.6875rem] font-medium text-[#5C3A17] backdrop-blur">
          {p.category}
        </span>
        {!available && (
          <span className="absolute right-2 top-2 rounded-full bg-[#2B1A0A]/85 px-2.5 py-1 text-[0.6875rem] font-medium text-white">Sold</span>
        )}
      </button>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate font-medium" title={p.title}>
          {p.title}
        </p>
        <p className="mt-0.5 truncate text-xs text-[#8A6A4A]">
          {[p.year, p.dimensions, p.price ? `₹${Number(p.price).toLocaleString("en-IN")}` : null].filter(Boolean).join(" · ") || "—"}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F1E9DB] pt-3">
          <label className="flex items-center gap-2 text-xs text-[#6B4A2B]">
            <Toggle checked={available} onChange={toggle} label="Available" disabled={pending} />
            <span className="hidden sm:inline">{available ? "Available" : "Sold"}</span>
          </label>
          <div className="flex">
            <button type="button" onClick={onEdit} className="flex size-8 items-center justify-center rounded-lg text-[#8A6A4A] hover:bg-[#F3EADB] hover:text-[#2B1A0A]" aria-label={`Edit ${p.title}`}>
              <Pencil className="size-4" />
            </button>
            <button type="button" onClick={remove} className="flex size-8 items-center justify-center rounded-lg text-[#8A6A4A] hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${p.title}`}>
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

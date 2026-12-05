"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { Painting } from "@/types/painting";
import { TAXONOMY_KINDS, TAXONOMY_LABELS, type TaxonomyItem, type TaxonomyKind } from "@/types/taxonomy";
import { addTaxonomy, deleteTaxonomy, renameTaxonomy } from "../actions";
import { AddChip, cx, inputClass, useFeedback } from "../ui";

const HELP: Record<TaxonomyKind, string> = {
  category: "The medium or kind of work. Each artwork has one; visitors filter the gallery by it.",
  tag: "Subjects and themes. An artwork can have several; they make the gallery searchable.",
  dimension: "Sizes you work in, so you can pick them with a tap.",
};

function usage(kind: TaxonomyKind, name: string, paintings: Painting[]) {
  if (kind === "category") return paintings.filter((p) => p.category === name).length;
  if (kind === "dimension") return paintings.filter((p) => p.dimensions === name).length;
  return paintings.filter((p) => p.tags.includes(name)).length;
}

export default function Library({
  taxonomy,
  paintings,
  ready,
}: {
  taxonomy: TaxonomyItem[];
  paintings: Painting[];
  /** False until supabase-setup.sql has been run: show the lists, but read-only. */
  ready: boolean;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Library</h1>
        <p className="mt-1 text-sm text-[#8A6A4A]">
          The categories, tags and sizes you pick from when adding artworks. Renaming one updates every artwork that uses it.
        </p>
      </div>
      <div className={cx("grid grid-cols-1 gap-4 lg:grid-cols-3", !ready && "pointer-events-none opacity-60")} aria-disabled={!ready}>
        {TAXONOMY_KINDS.map((kind) => (
          <Section key={kind} kind={kind} items={taxonomy.filter((t) => t.kind === kind)} paintings={paintings} />
        ))}
      </div>
    </div>
  );
}

function Section({ kind, items, paintings }: { kind: TaxonomyKind; items: TaxonomyItem[]; paintings: Painting[] }) {
  const { toast } = useFeedback();
  const label = TAXONOMY_LABELS[kind];

  const add = async (name: string) => {
    const res = await addTaxonomy(kind, name);
    if (!res.ok) {
      toast(res.error, "error");
      return false;
    }
    toast(`${label.one} “${res.data.name}” added`);
    return true;
  };

  return (
    <section className="flex flex-col rounded-2xl border border-[#EAE0CF] bg-white">
      <header className="border-b border-[#F1E9DB] px-5 py-4">
        <h2 className="flex items-center gap-2 font-semibold">
          {label.many}
          <span className="rounded-full bg-[#F3EADB] px-2 text-xs font-medium text-[#8A6A4A]">{items.length}</span>
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-[#8A6A4A]">{HELP[kind]}</p>
      </header>
      <ul className="flex-1 divide-y divide-[#F6F0E5]">
        {items.length === 0 && <li className="px-5 py-6 text-center text-sm text-[#8A6A4A]">None yet.</li>}
        {items.map((item) => (
          <Row key={item.id} item={item} count={usage(kind, item.name, paintings)} />
        ))}
      </ul>
      <div className="border-t border-[#F1E9DB] px-5 py-3">
        <AddChip label={`New ${label.one.toLowerCase()}`} onAdd={add} />
      </div>
    </section>
  );
}

function Row({ item, count }: { item: TaxonomyItem; count: number }) {
  const { toast, confirm } = useFeedback();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [pending, start] = useTransition();
  const label = TAXONOMY_LABELS[item.kind].one;

  const rename = () => {
    const next = name.trim();
    if (!next || next === item.name) {
      setName(item.name);
      setEditing(false);
      return;
    }
    start(async () => {
      const res = await renameTaxonomy(item.id, next);
      if (res.ok) {
        toast(count ? `Renamed, and updated ${count} artwork${count === 1 ? "" : "s"}` : "Renamed");
        setEditing(false);
      } else toast(res.error, "error");
    });
  };

  const remove = async () => {
    if (item.kind === "category" && count) {
      toast(`${count} artwork${count === 1 ? " uses" : "s use"} “${item.name}”. Move them to another category first.`, "error");
      return;
    }
    const ok = await confirm({
      title: `Delete ${label.toLowerCase()} “${item.name}”?`,
      text:
        item.kind === "tag" && count
          ? `It will also be removed from ${count} artwork${count === 1 ? "" : "s"}.`
          : item.kind === "dimension" && count
            ? `${count} artwork${count === 1 ? " keeps" : "s keep"} this size; it just won’t be offered as a quick pick.`
            : undefined,
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    start(async () => {
      const res = await deleteTaxonomy(item.id);
      if (res.ok) toast(`${label} deleted`);
      else toast(res.error, "error");
    });
  };

  if (editing) {
    return (
      <li className="flex items-center gap-2 px-3 py-2">
        <input
          autoFocus
          value={name}
          maxLength={60}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") rename();
            if (e.key === "Escape") {
              setName(item.name);
              setEditing(false);
            }
          }}
          className={`${inputClass} h-9`}
          aria-label={`Rename ${item.name}`}
        />
        <button type="button" onClick={rename} disabled={pending} className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#B45309] text-white" aria-label="Save">
          <Check className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            setName(item.name);
            setEditing(false);
          }}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-[#8A6A4A] hover:bg-[#F3EADB]"
          aria-label="Cancel"
        >
          <X className="size-4" />
        </button>
      </li>
    );
  }

  return (
    <li className={cx("group flex items-center gap-2 px-5 py-2.5", pending && "opacity-50")}>
      <span className="min-w-0 flex-1 truncate text-sm">{item.name}</span>
      <span className="shrink-0 text-xs text-[#B39C80]" title={`${count} artworks`}>
        {count || ""}
      </span>
      <span className="flex shrink-0 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
        <button type="button" onClick={() => setEditing(true)} className="flex size-8 items-center justify-center rounded-lg text-[#8A6A4A] hover:bg-[#F3EADB] hover:text-[#2B1A0A]" aria-label={`Rename ${item.name}`}>
          <Pencil className="size-3.5" />
        </button>
        <button type="button" onClick={remove} className="flex size-8 items-center justify-center rounded-lg text-[#8A6A4A] hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${item.name}`}>
          <Trash2 className="size-3.5" />
        </button>
      </span>
    </li>
  );
}

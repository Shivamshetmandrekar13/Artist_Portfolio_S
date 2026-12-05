"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { refresh, updateTag } from "next/cache";
import { adminDb, STORAGE_BUCKET, storagePathFromUrl, storagePublicPrefix } from "@/lib/supabase/admin";
import { checkPassword, endSession, isAdminConfigured, requireAdmin, startSession } from "@/lib/admin/session";
import { rateLimit } from "@/lib/rate-limit";
import { PAINTINGS_TAG } from "@/lib/paintings";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@/types/enquiry";
import { TAXONOMY_KINDS, type TaxonomyItem, type TaxonomyKind } from "@/types/taxonomy";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/** Runs an admin mutation: checks the session, reports errors as values, refreshes the panel. */
async function adminAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    await requireAdmin();
    const data = await fn();
    refresh();
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Something went wrong." };
  }
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

const clean = (v: unknown, max: number) =>
  String(v ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/* ── Session ─────────────────────────────────────────────────────── */

export async function login(_prev: { error: string } | null, formData: FormData) {
  if (!isAdminConfigured()) return { error: "ADMIN_PASSWORD is not set on the server." };
  if (!(await rateLimit("admin-login", 8, 15 * 60 * 1000))) {
    return { error: "Too many attempts. Please wait 15 minutes and try again." };
  }
  if (!checkPassword(String(formData.get("password") ?? ""))) {
    return { error: "That password isn’t right." };
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin");
}

/* ── Artworks ────────────────────────────────────────────────────── */

export interface PaintingInput {
  id?: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  dimensions: string;
  year: number | null;
  price: number | null;
  is_available: boolean;
  image_url: string;
}

/** A one-time URL the browser uploads the (already compressed) image to. */
export async function createImageUpload(format: "webp" | "jpg") {
  return adminAction(async () => {
    const path = `${new Date().getFullYear()}/${randomUUID()}.${format === "jpg" ? "jpg" : "webp"}`;
    const { data, error } = await adminDb().storage.from(STORAGE_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new Error(error?.message ?? "Couldn’t prepare the upload.");
    return { path, token: data.token, publicUrl: `${storagePublicPrefix()}${path}` };
  });
}

/** Adds any new category, tags and size to the library so they show up as quick picks. */
async function rememberTaxonomy(p: { category: string; tags: string[]; dimensions: string }) {
  const rows = [
    { kind: "category", name: p.category },
    ...p.tags.map((name) => ({ kind: "tag", name })),
    ...(p.dimensions ? [{ kind: "dimension", name: p.dimensions }] : []),
  ];
  // The unique index is on lower(name), which upsert can't target, so insert
  // only the names the library doesn't already have.
  const existing = check(await adminDb().from("taxonomy").select("kind, name")) as { kind: string; name: string }[];
  const have = new Set(existing.map((r) => `${r.kind}:${r.name.toLowerCase()}`));
  const missing = rows.filter((r) => !have.has(`${r.kind}:${r.name.toLowerCase()}`));
  if (missing.length) await adminDb().from("taxonomy").insert(missing);
}

export async function savePainting(input: PaintingInput) {
  return adminAction(async () => {
    const title = clean(input.title, 120);
    const category = clean(input.category, 60);
    if (!title) throw new Error("Please add a title.");
    if (!category) throw new Error("Please pick a category.");
    const year = input.year === null ? null : Math.trunc(Number(input.year));
    if (year !== null && (!Number.isFinite(year) || year < 1900 || year > new Date().getFullYear() + 1)) {
      throw new Error("Please enter a valid year.");
    }
    const price = input.price === null ? null : Number(input.price);
    if (price !== null && (!Number.isFinite(price) || price < 0)) throw new Error("Please enter a valid price.");

    const row = {
      title,
      description: String(input.description ?? "").trim().slice(0, 4000),
      category,
      tags: [...new Set((input.tags ?? []).map((t) => clean(t, 60)).filter(Boolean))].slice(0, 30),
      dimensions: clean(input.dimensions, 60) || null,
      year,
      price,
      is_available: !!input.is_available,
      image_url: String(input.image_url ?? ""),
    };

    const db = adminDb();
    const previous = input.id
      ? (check(await db.from("paintings").select("image_url").eq("id", input.id).single()) as { image_url: string })
      : null;
    // New images must be ones uploaded through the panel; an edit may keep its current image.
    if (!storagePathFromUrl(row.image_url) && row.image_url !== previous?.image_url) {
      throw new Error("Please upload an image.");
    }

    if (input.id) {
      check(await db.from("paintings").update(row).eq("id", input.id));
      const oldPath = previous && previous.image_url !== row.image_url ? storagePathFromUrl(previous.image_url) : null;
      if (oldPath) await db.storage.from(STORAGE_BUCKET).remove([oldPath]);
    } else {
      check(await db.from("paintings").insert(row));
    }

    // The painting is saved; a library hiccup shouldn't report the save as failed.
    await rememberTaxonomy({ category: row.category, tags: row.tags, dimensions: row.dimensions ?? "" }).catch((err) =>
      console.error("Updating the library failed:", err)
    );
    updateTag(PAINTINGS_TAG);
  });
}

export async function setPaintingAvailability(id: string, isAvailable: boolean) {
  return adminAction(async () => {
    check(await adminDb().from("paintings").update({ is_available: isAvailable }).eq("id", id));
    updateTag(PAINTINGS_TAG);
  });
}

export async function deletePainting(id: string) {
  return adminAction(async () => {
    const db = adminDb();
    const { image_url } = check(await db.from("paintings").select("image_url").eq("id", id).single()) as {
      image_url: string;
    };
    check(await db.from("paintings").delete().eq("id", id));
    const path = storagePathFromUrl(image_url);
    if (path) await db.storage.from(STORAGE_BUCKET).remove([path]);
    updateTag(PAINTINGS_TAG);
  });
}

/** Removes an image uploaded for a painting that was then never saved. */
export async function discardUpload(path: string) {
  return adminAction(async () => {
    if (!/^\d{4}\/[0-9a-f-]{36}\.(webp|jpg)$/.test(path)) throw new Error("Invalid path.");
    const used = check(
      await adminDb().from("paintings").select("id").eq("image_url", `${storagePublicPrefix()}${path}`).limit(1)
    ) as unknown[];
    if (!used.length) await adminDb().storage.from(STORAGE_BUCKET).remove([path]);
  });
}

/* ── Library: categories, tags, sizes ────────────────────────────── */

function assertKind(kind: string): asserts kind is TaxonomyKind {
  if (!(TAXONOMY_KINDS as readonly string[]).includes(kind)) throw new Error("Unknown list.");
}

export async function addTaxonomy(kind: TaxonomyKind, rawName: string) {
  return adminAction(async () => {
    assertKind(kind);
    const name = clean(rawName, 60);
    if (!name) throw new Error("Please enter a name.");
    const db = adminDb();
    const all = check(await db.from("taxonomy").select("id, kind, name").eq("kind", kind)) as TaxonomyItem[];
    const existing = all.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;
    return check(await db.from("taxonomy").insert({ kind, name }).select("id, kind, name").single()) as TaxonomyItem;
  });
}

/** Renames an entry and every painting that uses it. */
export async function renameTaxonomy(id: string, rawName: string) {
  return adminAction(async () => {
    const name = clean(rawName, 60);
    if (!name) throw new Error("Please enter a name.");
    const db = adminDb();
    const item = check(await db.from("taxonomy").select("id, kind, name").eq("id", id).single()) as TaxonomyItem;
    if (item.name === name) return;
    const clash = (check(await db.from("taxonomy").select("id, name").eq("kind", item.kind)) as TaxonomyItem[]).find(
      (t) => t.id !== id && t.name.toLowerCase() === name.toLowerCase()
    );
    if (clash) throw new Error(`“${clash.name}” already exists.`);

    check(await db.from("taxonomy").update({ name }).eq("id", id));
    if (item.kind === "category") {
      check(await db.from("paintings").update({ category: name }).eq("category", item.name));
    } else if (item.kind === "dimension") {
      check(await db.from("paintings").update({ dimensions: name }).eq("dimensions", item.name));
    } else {
      const rows = check(await db.from("paintings").select("id, tags").contains("tags", [item.name])) as {
        id: string;
        tags: string[];
      }[];
      for (const r of rows) {
        const tags = [...new Set(r.tags.map((t) => (t === item.name ? name : t)))];
        check(await db.from("paintings").update({ tags }).eq("id", r.id));
      }
    }
    updateTag(PAINTINGS_TAG);
  });
}

/**
 * Deletes an entry. A tag is also removed from the paintings that have it; a
 * category still in use can't be deleted (those paintings need a new one first).
 */
export async function deleteTaxonomy(id: string) {
  return adminAction(async () => {
    const db = adminDb();
    const item = check(await db.from("taxonomy").select("id, kind, name").eq("id", id).single()) as TaxonomyItem;
    if (item.kind === "category") {
      const { count } = await db.from("paintings").select("id", { count: "exact", head: true }).eq("category", item.name);
      if (count) throw new Error(`${count} artwork${count === 1 ? " uses" : "s use"} “${item.name}”. Move them to another category first.`);
    }
    if (item.kind === "tag") {
      const rows = check(await db.from("paintings").select("id, tags").contains("tags", [item.name])) as {
        id: string;
        tags: string[];
      }[];
      for (const r of rows) {
        check(await db.from("paintings").update({ tags: r.tags.filter((t) => t !== item.name) }).eq("id", r.id));
      }
      if (rows.length) updateTag(PAINTINGS_TAG);
    }
    check(await db.from("taxonomy").delete().eq("id", id));
  });
}

/* ── Enquiries ───────────────────────────────────────────────────── */

export async function setEnquiryStatus(id: string, status: EnquiryStatus) {
  return adminAction(async () => {
    if (!(ENQUIRY_STATUSES as readonly string[]).includes(status)) throw new Error("Unknown status.");
    check(await adminDb().from("enquiries").update({ status }).eq("id", id));
  });
}

export async function saveEnquiryNotes(id: string, notes: string) {
  return adminAction(async () => {
    check(await adminDb().from("enquiries").update({ notes: String(notes).slice(0, 4000) }).eq("id", id));
  });
}

export async function deleteEnquiry(id: string) {
  return adminAction(async () => {
    check(await adminDb().from("enquiries").delete().eq("id", id));
  });
}

import "server-only";
import { adminDb, isAdminDbConfigured } from "@/lib/supabase/admin";
import { isEmailConfigured } from "@/lib/email";
import { requireAdmin } from "./session";
import { CATEGORIES, type Painting } from "@/types/painting";
import type { Enquiry } from "@/types/enquiry";
import type { TaxonomyItem, TaxonomyKind } from "@/types/taxonomy";

export interface SetupStatus {
  /** SUPABASE_SECRET_KEY is set. */
  database: boolean;
  /** supabase-setup.sql has been run (the new tables exist). */
  schema: boolean;
  /** RESEND_API_KEY is set. */
  email: boolean;
}

export interface AdminData {
  paintings: Painting[];
  enquiries: Enquiry[];
  taxonomy: TaxonomyItem[];
  setup: SetupStatus;
}

/** Everything the admin panel shows. Only for a signed-in admin. */
export async function loadAdminData(): Promise<AdminData> {
  await requireAdmin();
  const setup: SetupStatus = { database: isAdminDbConfigured(), schema: false, email: isEmailConfigured() };
  if (!setup.database) return { paintings: [], enquiries: [], taxonomy: [], setup };

  const db = adminDb();
  const [paintings, enquiries, taxonomy] = await Promise.all([
    db.from("paintings").select("*").order("created_at", { ascending: false }),
    db.from("enquiries").select("*").order("created_at", { ascending: false }).limit(500),
    db.from("taxonomy").select("id, kind, name").order("name"),
  ]);
  setup.schema = !enquiries.error && !taxonomy.error;
  const paintingRows = (paintings.data as Painting[]) ?? [];

  return {
    paintings: paintingRows,
    enquiries: (enquiries.data as Enquiry[]) ?? [],
    taxonomy: setup.schema ? ((taxonomy.data as TaxonomyItem[]) ?? []) : fallbackTaxonomy(paintingRows),
    setup,
  };
}

/**
 * Before the library table exists, offer the defaults plus whatever the
 * paintings already use, so artworks can still be added with quick picks.
 * Ids start with "local:"; the Library screen is read-only until setup.
 */
function fallbackTaxonomy(paintings: Painting[]): TaxonomyItem[] {
  const seen = new Set<string>();
  const items: TaxonomyItem[] = [];
  const add = (kind: TaxonomyKind, name: string | null | undefined) => {
    const key = `${kind}:${name?.toLowerCase()}`;
    if (!name || seen.has(key)) return;
    seen.add(key);
    items.push({ id: `local:${key}`, kind, name });
  };
  CATEGORIES.forEach((c) => add("category", c));
  for (const p of paintings) {
    add("category", p.category);
    add("dimension", p.dimensions);
    p.tags.forEach((t) => add("tag", t));
  }
  return items;
}

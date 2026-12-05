"use server";

import { headers } from "next/headers";
import { adminDb, isAdminDbConfigured } from "@/lib/supabase/admin";
import { sendEnquiryEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { ENQUIRY_TYPES, type EnquiryType } from "@/types/enquiry";

export type EnquiryResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Partial<Record<"name" | "email" | "phone" | "message", string>> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const field = (fd: FormData, key: string, max: number) =>
  String(fd.get(key) ?? "")
    .trim()
    .slice(0, max);

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Saves an enquiry from the public form and emails the artist. */
export async function submitEnquiry(formData: FormData): Promise<EnquiryResult> {
  const rawType = field(formData, "type", 20);
  const type: EnquiryType = (ENQUIRY_TYPES as readonly string[]).includes(rawType) ? (rawType as EnquiryType) : "other";
  const name = field(formData, "name", 100);
  const email = field(formData, "email", 200).toLowerCase();
  const phone = field(formData, "phone", 30) || null;
  const message = field(formData, "message", 4000);
  const budget = field(formData, "budget", 40) || null;
  const timeline = field(formData, "timeline", 40) || null;
  const paintingId = field(formData, "painting_id", 40);

  const fieldErrors: NonNullable<Extract<EnquiryResult, { ok: false }>["fieldErrors"]> = {};
  if (name.length < 2) fieldErrors.name = "Please enter your name.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Please enter a valid email address.";
  if (phone && !/^[+()\d\s-]{7,30}$/.test(phone)) fieldErrors.phone = "Please enter a valid phone number.";
  if (message.length < 10) fieldErrors.message = "Please tell me a little more (at least 10 characters).";
  if (Object.keys(fieldErrors).length) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors };
  }

  // Bots fill the hidden field or submit instantly (checked after validation,
  // so a person who is merely quick still sees what's missing). Pretend it
  // worked so they get no signal to adapt to.
  const startedAt = Number(formData.get("started_at"));
  if (field(formData, "website", 200) || !startedAt || Date.now() - startedAt < 2000) {
    return { ok: true };
  }

  if (!(await rateLimit("enquiry", 5, 10 * 60 * 1000))) {
    return { ok: false, error: "Too many messages in a short time. Please try again in a few minutes." };
  }

  // The artwork's title and image come from the database, not the form.
  let painting: { id: string; title: string; image_url: string } | null = null;
  let savedId: string | null = null;
  if (isAdminDbConfigured()) {
    const db = adminDb();
    if (UUID_RE.test(paintingId)) {
      const { data } = await db.from("paintings").select("id, title, image_url").eq("id", paintingId).maybeSingle();
      painting = data;
    }
    const { data, error } = await db
      .from("enquiries")
      .insert({
        type,
        name,
        email,
        phone,
        message,
        budget,
        timeline,
        painting_id: painting?.id ?? null,
        painting_title: painting?.title ?? null,
      })
      .select("id")
      .single();
    if (error) console.error("Saving enquiry failed:", error.message);
    savedId = data?.id ?? null;
  }

  const emailed = await sendEnquiryEmail({
    type,
    name,
    email,
    phone,
    message,
    budget,
    timeline,
    paintingTitle: painting?.title ?? null,
    paintingImage: painting?.image_url ?? null,
    adminUrl: `${await siteUrl()}/admin`,
  });

  if (savedId && emailed) {
    await adminDb().from("enquiries").update({ email_sent: true }).eq("id", savedId);
  }

  if (!savedId && !emailed) {
    return {
      ok: false,
      error: "Sorry, your message couldn’t be sent right now. You can email it instead:",
    };
  }
  return { ok: true };
}

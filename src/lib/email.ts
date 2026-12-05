import "server-only";
import { ENQUIRY_TYPE_LABELS, type EnquiryType } from "@/types/enquiry";

const ARTIST_EMAIL = "saishshetmandrekar@gmail.com";

export function isEmailConfigured() {
  return !!process.env.RESEND_API_KEY;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

interface EnquiryEmail {
  type: EnquiryType;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  budget: string | null;
  timeline: string | null;
  paintingTitle: string | null;
  paintingImage: string | null;
  adminUrl: string;
}

/**
 * Notifies the artist of a new enquiry through Resend (https://resend.com).
 * "Reply" in the artist's mail app goes straight to the visitor.
 * Returns false, never throws, so a mail outage can't lose the enquiry: it is
 * already saved and shows in the admin panel either way.
 */
export async function sendEnquiryEmail(e: EnquiryEmail) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;

  const to = process.env.ENQUIRY_NOTIFY_EMAIL || ARTIST_EMAIL;
  // onboarding@resend.dev works without a domain, but only delivers to the
  // email the Resend account was created with. Verify a domain to change it.
  const from = process.env.ENQUIRY_FROM_EMAIL || "Saish SMK Artspace <onboarding@resend.dev>";
  const kind = ENQUIRY_TYPE_LABELS[e.type];
  const subject = e.paintingTitle
    ? `New enquiry: “${e.paintingTitle}” from ${e.name}`
    : `New ${kind.toLowerCase()} enquiry from ${e.name}`;

  const rows: [string, string | null][] = [
    ["Enquiry", kind],
    ["Artwork", e.paintingTitle],
    ["Name", e.name],
    ["Email", e.email],
    ["Phone", e.phone],
    ["Budget", e.budget],
    ["Timeline", e.timeline],
  ];
  const present = rows.filter((r): r is [string, string] => !!r[1]);

  const html = `<!doctype html><html><body style="margin:0;background:#f6efe2;font-family:Arial,Helvetica,sans-serif;color:#3b2108">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf7;border:1px solid #ead9bb;border-radius:14px;overflow:hidden">
<tr><td style="padding:22px 28px;background:#3b2108;color:#fdf3dc;font-size:13px;letter-spacing:2px;text-transform:uppercase">Saish SMK Artspace · New enquiry</td></tr>
${e.paintingImage ? `<tr><td><img src="${escapeHtml(e.paintingImage)}" alt="" width="560" style="display:block;width:100%;max-height:320px;object-fit:cover"></td></tr>` : ""}
<tr><td style="padding:24px 28px 8px;font-size:20px;font-family:Georgia,serif">${escapeHtml(subject)}</td></tr>
<tr><td style="padding:8px 28px"><table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;line-height:1.5">
${present.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#94693f;white-space:nowrap;vertical-align:top">${k}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`).join("")}
</table></td></tr>
<tr><td style="padding:12px 28px 4px;color:#94693f;font-size:12px;letter-spacing:1px;text-transform:uppercase">Message</td></tr>
<tr><td style="padding:0 28px 20px;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(e.message)}</td></tr>
<tr><td style="padding:0 28px 28px">
<a href="mailto:${escapeHtml(e.email)}" style="display:inline-block;background:#b45309;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:13px;letter-spacing:1px;text-transform:uppercase">Reply to ${escapeHtml(e.name.split(" ")[0])}</a>
&nbsp;<a href="${escapeHtml(e.adminUrl)}" style="display:inline-block;color:#b45309;padding:11px 8px;font-size:13px">Open in admin panel →</a>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    subject,
    "",
    ...present.map(([k, v]) => `${k}: ${v}`),
    "",
    e.message,
    "",
    `Admin panel: ${e.adminUrl}`,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], reply_to: e.email, subject, html, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Enquiry email failed:", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Enquiry email failed:", err);
    return false;
  }
}

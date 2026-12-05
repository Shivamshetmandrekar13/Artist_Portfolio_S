"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { Copy, Inbox, Mail, MailCheck, MessageCircle, Phone, Search, Trash2 } from "lucide-react";
import type { Painting } from "@/types/painting";
import {
  ENQUIRY_STATUS_LABELS,
  ENQUIRY_STATUSES,
  ENQUIRY_TYPE_LABELS,
  type Enquiry,
  type EnquiryStatus,
} from "@/types/enquiry";
import { proxiedImage } from "@/lib/utils";
import { deleteEnquiry, saveEnquiryNotes, setEnquiryStatus } from "../actions";
import { Badge, Button, cx, EmptyState, fullDate, inputClass, Sheet, timeAgo, useFeedback, useNow } from "../ui";

type Filter = EnquiryStatus | "all";

const STATUS_TONE = { new: "gold", in_progress: "blue", closed: "neutral" } as const;

const desktopQuery = "(min-width: 1024px)";
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(desktopQuery);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(desktopQuery).matches,
    () => true
  );
}

export default function Enquiries({
  enquiries,
  paintings,
  openId,
  onOpen,
}: {
  enquiries: Enquiry[];
  paintings: Painting[];
  openId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const now = useNow();
  const isDesktop = useIsDesktop();
  const [filter, setFilter] = useState<Filter>(() => (enquiries.some((e) => e.status === "new") ? "new" : "all"));
  const [query, setQuery] = useState("");

  const counts = Object.fromEntries(ENQUIRY_STATUSES.map((s) => [s, enquiries.filter((e) => e.status === s).length])) as Record<
    EnquiryStatus,
    number
  >;
  const q = query.trim().toLowerCase();
  const shown = enquiries.filter(
    (e) =>
      (filter === "all" || e.status === filter) &&
      (!q || [e.name, e.email, e.message, e.painting_title ?? "", e.phone ?? ""].some((v) => v.toLowerCase().includes(q)))
  );
  const open = enquiries.find((e) => e.id === openId) ?? null;
  // On desktop, show the first message instead of an empty pane.
  const paneEnquiry = open ?? (isDesktop ? shown[0] ?? null : null);

  const tabs: { id: Filter; label: string; count?: number }[] = [
    ...ENQUIRY_STATUSES.map((s) => ({ id: s as Filter, label: ENQUIRY_STATUS_LABELS[s], count: counts[s] })),
    { id: "all", label: "All", count: enquiries.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Enquiries</h1>
        <p className="mt-1 text-sm text-[#8A6A4A]">Messages from the forms on your website. New ones also arrive by email.</p>
      </div>

      {enquiries.length === 0 ? (
        <EmptyState
          icon={<Inbox className="size-6" />}
          title="No enquiries yet"
          text="When a visitor sends “Enquire about this work”, “Let’s collaborate” or the contact form, it appears here."
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* On phones the tabs share one row, each as wide as its label, so every status shows without scrolling. */}
            <div className="flex gap-0.5 rounded-xl border border-[#E6DCCB] bg-white p-1 sm:gap-1 sm:border-0 sm:bg-transparent sm:p-0" role="tablist">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === t.id}
                  onClick={() => setFilter(t.id)}
                  className={cx(
                    "flex h-9 min-w-0 grow items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-[0.8125rem] font-medium transition-colors sm:grow-0 sm:gap-2 sm:px-3 sm:text-sm",
                    filter === t.id ? "bg-[#3B2108] text-white" : "text-[#6B4A2B] hover:bg-[#F3EADB]"
                  )}
                >
                  {t.label}
                  <span className={cx("shrink-0 rounded-full px-1.5 text-xs", filter === t.id ? "bg-white/20" : "bg-[#F3EADB]")}>{t.count}</span>
                </button>
              ))}
            </div>
            <div className="relative sm:ml-auto sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#B39C80]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search messages"
                className="h-9 w-full rounded-lg border border-[#E6DCCB] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#C98A3E] focus:ring-4 focus:ring-[#C98A3E]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
            <ul className="divide-y divide-[#F1E9DB] self-start overflow-hidden rounded-2xl border border-[#EAE0CF] bg-white">
              {shown.length === 0 && <li className="px-5 py-10 text-center text-sm text-[#8A6A4A]">No enquiries here.</li>}
              {shown.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(e.id)}
                    className={cx(
                      "flex w-full gap-3 px-4 py-3.5 text-left transition-colors",
                      paneEnquiry?.id === e.id && isDesktop ? "bg-[#FBF3E6]" : "hover:bg-[#FDFAF4]"
                    )}
                  >
                    <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: e.status === "new" ? "#B45309" : "transparent" }} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className={cx("truncate text-sm", e.status === "new" ? "font-semibold" : "font-medium")}>{e.name}</span>
                        <span className="ml-auto shrink-0 text-xs text-[#8A6A4A]">{timeAgo(e.created_at, now)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs font-medium text-[#B45309]">
                        {e.painting_title ? `“${e.painting_title}”` : ENQUIRY_TYPE_LABELS[e.type]}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-sm text-[#8A6A4A]">{e.message}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {isDesktop && (
              <div className="self-start rounded-2xl border border-[#EAE0CF] bg-white p-6 lg:sticky lg:top-10">
                {paneEnquiry ? (
                  <EnquiryDetail key={paneEnquiry.id} enquiry={paneEnquiry} paintings={paintings} onDeleted={() => onOpen(null)} />
                ) : (
                  <p className="py-16 text-center text-sm text-[#8A6A4A]">Select a message to read it.</p>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {!isDesktop && (
        <Sheet open={!!open} onClose={() => onOpen(null)} title={open?.name ?? ""}>
          {open && <EnquiryDetail key={open.id} enquiry={open} paintings={paintings} onDeleted={() => onOpen(null)} />}
        </Sheet>
      )}
    </div>
  );
}

function EnquiryDetail({ enquiry: e, paintings, onDeleted }: { enquiry: Enquiry; paintings: Painting[]; onDeleted: () => void }) {
  const now = useNow();
  const { toast, confirm } = useFeedback();
  const [pending, start] = useTransition();
  const [notes, setNotes] = useState(e.notes);
  const painting = e.painting_id ? paintings.find((p) => p.id === e.painting_id) : null;
  const phoneDigits = e.phone?.replace(/[^\d]/g, "") ?? "";
  // Indian numbers are often typed without the country code.
  const whatsapp = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

  const subject = e.painting_title ? `Re: Your enquiry about “${e.painting_title}”` : "Re: Your enquiry — Saish SMK Artspace";
  const quoted = e.message
    .split("\n")
    .map((l) => `> ${l}`)
    .join("\n");
  const mailto = `mailto:${e.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    `Hi ${e.name.split(" ")[0]},\n\nThank you for getting in touch.\n\n\n\nWarm regards,\nSaish\n\n${quoted}`
  )}`;

  const changeStatus = (status: EnquiryStatus, silent = false) =>
    start(async () => {
      const res = await setEnquiryStatus(e.id, status);
      if (!res.ok) toast(res.error, "error");
      else if (!silent) toast(`Marked as ${ENQUIRY_STATUS_LABELS[status].toLowerCase()}`);
    });

  const saveNotes = () => {
    if (notes === e.notes) return;
    start(async () => {
      const res = await saveEnquiryNotes(e.id, notes);
      if (res.ok) toast("Note saved");
      else toast(res.error, "error");
    });
  };

  const remove = async () => {
    if (!(await confirm({ title: `Delete the enquiry from ${e.name}?`, text: "This can’t be undone.", confirmLabel: "Delete", danger: true }))) return;
    start(async () => {
      const res = await deleteEnquiry(e.id);
      if (res.ok) {
        toast("Enquiry deleted");
        onDeleted();
      } else toast(res.error, "error");
    });
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast("Copied");
  };

  return (
    <div className={cx("space-y-6", pending && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-semibold">{e.name}</p>
          <p className="mt-0.5 text-sm text-[#8A6A4A]">
            {fullDate(e.created_at, now)}
            {now !== null && ` · ${timeAgo(e.created_at, now)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge tone="gold">{ENQUIRY_TYPE_LABELS[e.type]}</Badge>
          <Badge tone={STATUS_TONE[e.status]}>{ENQUIRY_STATUS_LABELS[e.status]}</Badge>
        </div>
      </div>

      {/* Contact */}
      <div className="flex flex-col gap-2 text-sm">
        <span className="flex items-center gap-2">
          <Mail className="size-4 shrink-0 text-[#B39C80]" />
          <a href={`mailto:${e.email}`} className="truncate text-[#B45309] hover:underline">
            {e.email}
          </a>
          <button type="button" onClick={() => copy(e.email)} className="rounded p-1 text-[#B39C80] hover:bg-[#F3EADB] hover:text-[#3B2108]" aria-label="Copy email">
            <Copy className="size-3.5" />
          </button>
        </span>
        {e.phone && (
          <span className="flex items-center gap-2">
            <Phone className="size-4 shrink-0 text-[#B39C80]" />
            <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="text-[#B45309] hover:underline">
              {e.phone}
            </a>
          </span>
        )}
      </div>

      {/* Artwork */}
      {e.painting_title && (
        <div className="flex items-center gap-3 rounded-xl border border-[#EAE0CF] bg-[#FDFAF4] p-3">
          {painting ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={proxiedImage(painting.image_url, 640)} alt="" className="size-14 rounded-lg object-cover" />
          ) : (
            <span className="size-14 rounded-lg bg-[#F3EADB]" />
          )}
          <div className="min-w-0">
            <p className="text-xs text-[#8A6A4A]">About the artwork</p>
            <p className="truncate font-medium">{e.painting_title}</p>
            {painting ? (
              <p className="text-xs text-[#8A6A4A]">
                {painting.is_available ? "Available" : "Sold"}
                {painting.price ? ` · ₹${Number(painting.price).toLocaleString("en-IN")}` : ""}
              </p>
            ) : (
              <p className="text-xs text-[#8A6A4A]">No longer in the gallery</p>
            )}
          </div>
        </div>
      )}

      {(e.budget || e.timeline) && (
        <dl className="grid grid-cols-2 gap-3">
          {e.budget && (
            <div className="rounded-xl bg-[#FDFAF4] px-3 py-2.5">
              <dt className="text-xs text-[#8A6A4A]">Budget</dt>
              <dd className="text-sm font-medium">{e.budget}</dd>
            </div>
          )}
          {e.timeline && (
            <div className="rounded-xl bg-[#FDFAF4] px-3 py-2.5">
              <dt className="text-xs text-[#8A6A4A]">Timeline</dt>
              <dd className="text-sm font-medium">{e.timeline}</dd>
            </div>
          )}
        </dl>
      )}

      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-[#8A6A4A]">Message</p>
        <p className="mt-2 whitespace-pre-wrap text-[0.9375rem] leading-relaxed">{e.message}</p>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-[#8A6A4A]">
          <MailCheck className="size-3.5" />
          {e.email_sent ? "Email notification sent" : "No email notification (email not set up)"}
        </p>
      </div>

      {/* Reply */}
      <div className="flex flex-wrap gap-2">
        <a
          href={mailto}
          onClick={() => e.status === "new" && changeStatus("in_progress", true)}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#B45309] px-4 text-sm font-medium text-white hover:bg-[#9A4708]"
        >
          <Mail className="size-4" /> Reply by email
        </a>
        {whatsapp.length >= 10 && (
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi ${e.name.split(" ")[0]}, this is Saish from Saish SMK Artspace. Thank you for your enquiry!`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => e.status === "new" && changeStatus("in_progress", true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-emerald-600 px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
          >
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        )}
      </div>

      {/* Status */}
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#8A6A4A]">Status</p>
        <div className="inline-flex rounded-lg border border-[#E6DCCB] bg-white p-1">
          {ENQUIRY_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={e.status === s}
              disabled={pending}
              onClick={() => e.status !== s && changeStatus(s)}
              className={cx(
                "h-8 rounded-md px-3 text-sm transition-colors",
                e.status === s ? "bg-[#3B2108] text-white" : "text-[#6B4A2B] hover:bg-[#F3EADB]"
              )}
            >
              {ENQUIRY_STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div>
        <label htmlFor={`notes-${e.id}`} className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#8A6A4A]">
          Private notes
        </label>
        <textarea
          id={`notes-${e.id}`}
          value={notes}
          onChange={(ev) => setNotes(ev.target.value)}
          onBlur={saveNotes}
          rows={3}
          placeholder="Only you can see these: quotes, follow-ups, sizes discussed…"
          className={`${inputClass} h-auto resize-y py-2.5`}
        />
      </div>

      <div className="border-t border-[#F1E9DB] pt-4">
        <Button variant="ghost" size="sm" onClick={remove} className="text-red-600 hover:bg-red-50 hover:text-red-700">
          <Trash2 className="size-4" /> Delete enquiry
        </Button>
      </div>
    </div>
  );
}

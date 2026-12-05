"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { submitEnquiry, type EnquiryResult } from "@/lib/enquiry/actions";
import { proxiedImage } from "@/lib/utils";
import {
  BUDGET_OPTIONS,
  ENQUIRY_TYPE_LABELS,
  TIMELINE_OPTIONS,
  type EnquiryArtwork,
  type EnquiryType,
} from "@/types/enquiry";

const ARTIST_EMAIL = "saishshetmandrekar@gmail.com";

const SERIF = "var(--font-cormorant), 'Cormorant Garamond', Georgia, serif";

const TITLES: Record<EnquiryType, string> = {
  artwork: "Enquire about this work",
  commission: "Commission an artwork",
  collaboration: "Let’s collaborate",
  other: "Get in touch",
};

const PLACEHOLDERS: Record<EnquiryType, string> = {
  artwork: "Hi Saish, I’d love to know more about this piece: availability, framing, shipping…",
  commission: "Tell me about the idea: subject, size, style, where it will hang, any reference photos you have…",
  collaboration: "Tell me about your project, space or event and how you’d like to work together…",
  other: "How can I help?",
};

type FieldErrors = Extract<EnquiryResult, { ok: false }>["fieldErrors"];

interface EnquiryDialogProps {
  open: boolean;
  onClose: () => void;
  defaultType?: EnquiryType;
  artwork?: EnquiryArtwork | null;
}

/**
 * One enquiry form for every case. Opened from a painting it is about that
 * artwork; from anywhere else the visitor picks commission, collaboration or
 * other. Saved to the admin inbox and emailed to the artist.
 */
export default function EnquiryDialog({ open, onClose, defaultType = "commission", artwork }: EnquiryDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const startedAt = useRef(0);
  const formId = useId();
  const [type, setType] = useState<EnquiryType>(artwork ? "artwork" : defaultType);
  const [budget, setBudget] = useState("");
  const [timeline, setTimeline] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  // Pre-filled email to fall back on if the message couldn't be delivered.
  const [fallback, setFallback] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      startedAt.current = Date.now();
      dialog.showModal();
      // Keep the page behind still while the form is open.
      const root = document.documentElement;
      const prev = root.style.overflow;
      root.style.overflow = "hidden";
      return () => {
        root.style.overflow = prev;
      };
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const choices: EnquiryType[] = artwork ? ["artwork"] : ["commission", "collaboration", "other"];
  const showProjectFields = type === "commission" || type === "collaboration";

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("type", type);
    fd.set("started_at", String(startedAt.current));
    if (showProjectFields) {
      fd.set("budget", budget);
      fd.set("timeline", timeline);
    }
    if (artwork) fd.set("painting_id", artwork.id);
    setFormError("");
    startTransition(async () => {
      const res = await submitEnquiry(fd);
      if (res.ok) {
        setSent(true);
        setErrors({});
        setFallback("");
      } else {
        setErrors(res.fieldErrors ?? {});
        setFormError(res.error);
        const subject = artwork ? `Enquiry: ${artwork.title}` : `${ENQUIRY_TYPE_LABELS[type]} enquiry`;
        const body = [fd.get("message"), "", fd.get("name"), fd.get("phone")].filter((v) => v !== null).join("\n");
        setFallback(
          res.fieldErrors ? "" : `mailto:${ARTIST_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
        );
      }
    });
  };

  const input =
    "w-full rounded-xl border bg-white/70 px-4 py-3 text-[0.9375rem] text-[var(--color-text)] outline-none transition " +
    "placeholder:text-[var(--color-text-dim)]/70 focus:border-[var(--color-gold-dim)] focus:bg-white focus:ring-4 focus:ring-[rgba(200,169,110,0.15)]";
  const border = (key: keyof NonNullable<FieldErrors>) =>
    errors?.[key] ? "border-red-400" : "border-[var(--color-border)]";

  return (
    <dialog
      ref={ref}
      // text-left: it may sit inside centred page content and inherit it.
      className="enquiry-dialog text-left"
      aria-labelledby={`${formId}-title`}
      onClose={onClose}
      // The gallery closes its enlarged view on Escape; stop it reaching there.
      onKeyDown={(e) => e.key === "Escape" && e.stopPropagation()}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
    >
      <div className="relative flex max-h-[inherit] flex-col overflow-hidden md:flex-row">
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-white/80 text-[var(--color-text-muted)] shadow-sm transition hover:bg-white hover:text-[var(--color-gold)]"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        {artwork && (
          <div className="relative h-36 shrink-0 bg-[var(--color-surface-2)] md:h-auto md:w-[38%]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={proxiedImage(artwork.image_url, 640)} alt="" className="absolute inset-0 size-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-10 text-white">
              <p className="text-[0.625rem] uppercase tracking-[0.25em] text-white/75">Artwork</p>
              <p className="text-xl leading-tight" style={{ fontFamily: SERIF }}>
                {artwork.title}
              </p>
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-7 sm:px-8 sm:pt-9">
          {sent ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center text-center" role="status">
              <span className="flex size-14 items-center justify-center rounded-full bg-[var(--color-gold)] text-white">
                <Check size={28} />
              </span>
              <h2 id={`${formId}-title`} className="mt-5 text-3xl font-light" style={{ fontFamily: SERIF }}>
                Thank you!
              </h2>
              <p className="mt-2 max-w-sm text-[var(--color-text-muted)]">
                Your message is on its way. I read every enquiry personally and usually reply within two days.
              </p>
              <button type="button" className="btn btn-primary mt-7" onClick={() => ref.current?.close()}>
                Close
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <p className="text-[0.6875rem] font-medium uppercase tracking-[0.25em] text-[var(--color-gold)]">
                Saish SMK Artspace
              </p>
              <h2 id={`${formId}-title`} className="mt-1 pr-10 text-[2rem] font-light leading-tight" style={{ fontFamily: SERIF }}>
                {TITLES[type]}
              </h2>

              {choices.length > 1 && (
                <fieldset className="mt-5">
                  <legend className="sr-only">What is it about?</legend>
                  <div className="flex flex-wrap gap-2">
                    {choices.map((t) => (
                      <ChoiceChip key={t} selected={type === t} onClick={() => setType(t)}>
                        {ENQUIRY_TYPE_LABELS[t]}
                      </ChoiceChip>
                    ))}
                  </div>
                </fieldset>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Your name" error={errors?.name} htmlFor={`${formId}-name`}>
                  <input id={`${formId}-name`} name="name" autoComplete="name" required maxLength={100} className={`${input} ${border("name")}`} />
                </Field>
                <Field label="Email" error={errors?.email} htmlFor={`${formId}-email`}>
                  <input id={`${formId}-email`} name="email" type="email" autoComplete="email" required maxLength={200} className={`${input} ${border("email")}`} />
                </Field>
                <Field label="Phone / WhatsApp" optional error={errors?.phone} htmlFor={`${formId}-phone`} className="sm:col-span-2">
                  <input id={`${formId}-phone`} name="phone" type="tel" autoComplete="tel" inputMode="tel" maxLength={30} className={`${input} ${border("phone")}`} />
                </Field>
              </div>

              {showProjectFields && (
                <div className="mt-5 grid gap-4">
                  <ChipGroup label="Budget" options={BUDGET_OPTIONS} value={budget} onChange={setBudget} />
                  <ChipGroup label="Timeline" options={TIMELINE_OPTIONS} value={timeline} onChange={setTimeline} />
                </div>
              )}

              <Field label="Message" error={errors?.message} htmlFor={`${formId}-message`} className="mt-5">
                <textarea
                  id={`${formId}-message`}
                  name="message"
                  required
                  rows={5}
                  maxLength={4000}
                  placeholder={PLACEHOLDERS[type]}
                  className={`${input} ${border("message")} min-h-[130px] resize-y`}
                />
              </Field>

              {/* Honeypot: hidden from people, filled in by bots. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
                <label>
                  Website <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              {formError && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  <p className="flex-1">{formError}</p>
                  {fallback && (
                    <a href={fallback} className="shrink-0 rounded-md bg-white px-3 py-1.5 font-medium text-red-700 shadow-sm hover:bg-red-100">
                      Email instead
                    </a>
                  )}
                </div>
              )}

              <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-center text-xs text-[var(--color-text-dim)] sm:text-left">
                  Your details are only used to reply to you.
                </p>
                <button type="submit" className="btn btn-primary justify-center" disabled={pending}>
                  {pending ? <Loader2 size={16} className="animate-spin" /> : null}
                  {pending ? "Sending…" : "Send enquiry"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Field({
  label,
  optional,
  error,
  htmlFor,
  className = "",
  children,
}: {
  label: string;
  optional?: boolean;
  error?: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 text-left ${className}`}>
      <label htmlFor={htmlFor} className="text-[0.75rem] font-medium uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
        {label}
        {optional && <span className="ml-1.5 normal-case tracking-normal text-[var(--color-text-dim)]">(optional)</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

function ChoiceChip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm transition ${
        selected
          ? "border-[var(--color-gold)] bg-[var(--color-gold)] text-white shadow-sm"
          : "border-[var(--color-border)] bg-white/60 text-[var(--color-text-muted)] hover:border-[var(--color-gold-dim)] hover:text-[var(--color-gold)]"
      }`}
    >
      {children}
    </button>
  );
}

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset className="text-left">
      <legend className="mb-2 text-[0.75rem] font-medium uppercase tracking-[0.12em] text-[var(--color-text-muted)]">
        {label} <span className="ml-1 normal-case tracking-normal text-[var(--color-text-dim)]">(optional)</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <ChoiceChip key={o} selected={value === o} onClick={() => onChange(value === o ? "" : o)}>
            {o}
          </ChoiceChip>
        ))}
      </div>
    </fieldset>
  );
}

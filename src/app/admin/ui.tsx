"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Check, Loader2, X } from "lucide-react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/* ── Buttons ─────────────────────────────────────────────────────── */

type Variant = "primary" | "secondary" | "ghost" | "danger";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-[#B45309] text-white shadow-sm hover:bg-[#9A4708] disabled:bg-[#B45309]/60",
  secondary: "border border-[#E6DCCB] bg-white text-[#3B2108] hover:border-[#C98A3E] hover:text-[#B45309]",
  ghost: "text-[#6B4A2B] hover:bg-[#F3EADB] hover:text-[#3B2108]",
  danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-600/60",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading,
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md"; loading?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C98A3E] focus-visible:ring-offset-2 disabled:cursor-not-allowed",
        size === "sm" ? "h-8 px-3 text-[0.8125rem]" : "h-10 px-4 text-sm",
        VARIANTS[variant],
        className
      )}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/* ── Chips ───────────────────────────────────────────────────────── */

export function Chip({
  selected,
  onClick,
  children,
  className,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] transition-colors",
        selected
          ? "border-[#B45309] bg-[#B45309] text-white"
          : "border-[#E6DCCB] bg-white text-[#5C3A17] hover:border-[#C98A3E] hover:text-[#B45309]",
        className
      )}
    >
      {selected && <Check className="size-3.5" strokeWidth={2.5} />}
      {children}
    </button>
  );
}

/** Inline "+ New" chip that turns into a text box. */
export function AddChip({ label, onAdd }: { label: string; onAdd: (name: string) => Promise<boolean> | boolean }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const commit = async () => {
    const name = value.trim();
    if (!name) {
      setEditing(false);
      return;
    }
    setBusy(true);
    const ok = await onAdd(name);
    setBusy(false);
    if (ok) {
      setValue("");
      setEditing(false);
    }
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-[#C98A3E] px-3 text-[0.8125rem] text-[#B45309] transition-colors hover:bg-[#FBF3E6]"
      >
        + {label}
      </button>
    );
  }
  return (
    <span className="inline-flex h-8 items-center rounded-full border border-[#B45309] bg-white pl-3 pr-1 ring-4 ring-[#B45309]/10">
      <input
        autoFocus
        value={value}
        maxLength={60}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
          if (e.key === "Escape") {
            e.stopPropagation();
            setEditing(false);
          }
        }}
        onBlur={() => !value.trim() && setEditing(false)}
        placeholder={label}
        className="w-32 bg-transparent text-[0.8125rem] outline-none"
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={commit}
        disabled={busy}
        className="flex size-6 items-center justify-center rounded-full bg-[#B45309] text-white"
        aria-label="Add"
      >
        {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
      </button>
    </span>
  );
}

/* ── Form bits ───────────────────────────────────────────────────── */

export const inputClass =
  "h-10 w-full rounded-lg border border-[#E6DCCB] bg-white px-3 text-sm text-[#2B1A0A] outline-none transition placeholder:text-[#B39C80] focus:border-[#C98A3E] focus:ring-4 focus:ring-[#C98A3E]/15";

export function Label({ children, hint, htmlFor }: { children: React.ReactNode; hint?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-[0.8125rem] font-medium text-[#3B2108]">
      {children}
      {hint && <span className="text-xs font-normal text-[#94693F]">{hint}</span>}
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
        checked ? "bg-emerald-600" : "bg-[#D9CDB8]"
      )}
    >
      <span
        className={cx(
          "inline-block size-5 rounded-full bg-white shadow transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "gold" | "green" | "blue" | "red"; children: React.ReactNode }) {
  const tones = {
    neutral: "bg-[#F3EADB] text-[#6B4A2B]",
    gold: "bg-[#FBEBD3] text-[#9A4708]",
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-sky-50 text-sky-700",
    red: "bg-red-50 text-red-700",
  };
  return (
    <span className={cx("inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium", tones[tone])}>{children}</span>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-[#E6DCCB] bg-white/60 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-[#FBF3E6] text-[#B45309]">{icon}</span>
      <p className="mt-4 font-medium text-[#2B1A0A]">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-[#8A6A4A]">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ── Dates ───────────────────────────────────────────────────────── */

const subscribeMinute = (cb: () => void) => {
  const id = window.setInterval(cb, 30_000);
  return () => window.clearInterval(id);
};
const currentMinute = () => Math.floor(Date.now() / 60_000) * 60_000;

/**
 * The current time, to the minute, in the browser only (null during the
 * server render). Relative times and the visitor's time zone would otherwise
 * differ between server and browser and break hydration.
 */
export function useNow(): number | null {
  return useSyncExternalStore(subscribeMinute, currentMinute, () => 0) || null;
}

export function timeAgo(iso: string, now: number | null) {
  if (now === null) return "";
  const diff = (now - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function fullDate(iso: string, now: number | null) {
  if (now === null) return "";
  return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

/* ── Sheet: slide-over panel (native dialog for focus + Escape) ──── */

export function Sheet({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cx("admin-sheet", wide && "admin-sheet--wide")}
    >
      <div className="flex h-full flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#EFE6D6] px-5 sm:px-6">
          <h2 className="truncate text-lg font-semibold text-[#2B1A0A]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-lg text-[#8A6A4A] hover:bg-[#F3EADB] hover:text-[#2B1A0A]"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{open && children}</div>
        {footer && <footer className="shrink-0 border-t border-[#EFE6D6] bg-[#FDFAF4] px-5 py-3 sm:px-6">{footer}</footer>}
      </div>
    </dialog>
  );
}

/* ── Toasts and confirmations ────────────────────────────────────── */

type Toast = { id: number; text: string; tone: "success" | "error" };
type ConfirmOptions = { title: string; text?: string; confirmLabel?: string; danger?: boolean };

const FeedbackContext = createContext<{
  toast: (text: string, tone?: Toast["tone"]) => void;
  confirm: (o: ConfirmOptions) => Promise<boolean>;
} | null>(null);

export function useFeedback() {
  const ctx = use(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used inside <FeedbackProvider>");
  return ctx;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextId = useRef(0);

  const toast = useCallback((text: string, tone: Toast["tone"] = "success") => {
    const id = ++nextId.current;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 3000);
  }, []);

  const confirm = useCallback(
    (o: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ ...o, resolve })),
    []
  );

  useEffect(() => {
    if (pending && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [pending]);

  const answer = (v: boolean) => {
    pending?.resolve(v);
    setPending(null);
    dialogRef.current?.close();
  };

  return (
    <FeedbackContext value={{ toast, confirm }}>
      {children}

      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cx(
              "admin-toast pointer-events-auto flex max-w-md items-center gap-2.5 rounded-xl px-4 py-3 text-sm text-white shadow-lg",
              t.tone === "error" ? "bg-red-700" : "bg-[#2B1A0A]"
            )}
          >
            {t.tone === "error" ? <AlertTriangle className="size-4 shrink-0" /> : <Check className="size-4 shrink-0 text-emerald-400" />}
            {t.text}
          </div>
        ))}
      </div>

      <dialog ref={dialogRef} className="admin-confirm" onCancel={() => answer(false)}>
        {pending && (
          <div className="p-6">
            <p className="text-base font-semibold text-[#2B1A0A]">{pending.title}</p>
            {pending.text && <p className="mt-2 text-sm leading-relaxed text-[#6B4A2B]">{pending.text}</p>}
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => answer(false)}>
                Cancel
              </Button>
              <Button variant={pending.danger ? "danger" : "primary"} onClick={() => answer(true)} autoFocus>
                {pending.confirmLabel ?? "Confirm"}
              </Button>
            </div>
          </div>
        )}
      </dialog>
    </FeedbackContext>
  );
}

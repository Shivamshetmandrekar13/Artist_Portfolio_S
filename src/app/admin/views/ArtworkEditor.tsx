"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw } from "lucide-react";
import type { Painting } from "@/types/painting";
import type { TaxonomyItem, TaxonomyKind } from "@/types/taxonomy";
import { createClient } from "@/lib/supabase/client";
import { proxiedImage } from "@/lib/utils";
import { createImageUpload, discardUpload, savePainting } from "../actions";
import { ACCEPTED_IMAGES, compressImage, formatBytes } from "../image";
import { AddChip, Button, Chip, cx, inputClass, Label, Sheet, Toggle, useFeedback } from "../ui";

const STORAGE_BUCKET = "paintings";

interface Draft {
  title: string;
  description: string;
  category: string;
  tags: string[];
  dimensions: string;
  year: string;
  price: string;
  is_available: boolean;
}

function draftFrom(p: Painting | null): Draft {
  return {
    title: p?.title ?? "",
    description: p?.description ?? "",
    category: p?.category ?? "",
    tags: p?.tags ?? [],
    dimensions: p?.dimensions ?? "",
    year: p?.year ? String(p.year) : "",
    price: p?.price ? String(p.price) : "",
    is_available: p?.is_available ?? true,
  };
}

/** Names from the library plus any the artist adds in this form (saved to the library with the artwork). */
function useOptions(taxonomy: TaxonomyItem[], kind: TaxonomyKind, extra: string[]) {
  return useMemo(() => {
    const names = taxonomy.filter((t) => t.kind === kind).map((t) => t.name);
    for (const n of extra) if (n && !names.some((x) => x.toLowerCase() === n.toLowerCase())) names.push(n);
    return names;
  }, [taxonomy, kind, extra]);
}

export default function ArtworkEditor({
  painting,
  open,
  taxonomy,
  onClose,
}: {
  painting: Painting | null;
  open: boolean;
  taxonomy: TaxonomyItem[];
  onClose: () => void;
}) {
  const { toast, confirm } = useFeedback();
  const initial = useMemo(() => draftFrom(painting), [painting]);
  const [draft, setDraft] = useState<Draft>(initial);
  const [image, setImage] = useState<{ blob: Blob; preview: string; note: string } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  // The message sits at the end of the form; bring it into view on small screens.
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [error]);

  const categories = useOptions(taxonomy, "category", [draft.category]);
  const tags = useOptions(taxonomy, "tag", draft.tags);
  const sizes = useOptions(taxonomy, "dimension", [draft.dimensions]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = !!image || JSON.stringify(draft) !== JSON.stringify(initial);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.preview);
  }, [image]);

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Please choose an image file.", "error");
      return;
    }
    setProcessing(true);
    try {
      const { blob, width, height } = await compressImage(file);
      setImage({
        blob,
        preview: URL.createObjectURL(blob),
        note: `${width} × ${height}px · ${formatBytes(file.size)} → ${formatBytes(blob.size)}`,
      });
      // Suggest a title from the file name for a new artwork.
      if (!painting && !draft.title) {
        const guess = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\b(img|dsc|whatsapp image.*)\b.*/i, "").trim();
        if (guess.length > 2 && !/^\d/.test(guess)) set("title", guess.charAt(0).toUpperCase() + guess.slice(1));
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn’t read that image.", "error");
    } finally {
      setProcessing(false);
    }
  };

  // Paste an image from the clipboard while the editor is open.
  useEffect(() => {
    if (!open) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"));
      if (file) pickFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  const requestClose = async () => {
    if (saving) return;
    if (dirty && !(await confirm({ title: "Discard your changes?", text: "What you’ve entered for this artwork won’t be saved.", confirmLabel: "Discard", danger: true }))) {
      return;
    }
    onClose();
  };

  const save = async () => {
    setError("");
    if (!image && !painting) return setError("Please add an image of the artwork.");
    if (!draft.title.trim()) return setError("Please add a title.");
    if (!draft.category) return setError("Please pick a category.");

    setSaving(true);
    let uploadedPath: string | null = null;
    try {
      let imageUrl = painting?.image_url ?? "";
      if (image) {
        const format = image.blob.type === "image/jpeg" ? "jpg" : "webp";
        const slot = await createImageUpload(format);
        if (!slot.ok) throw new Error(slot.error);
        const { error: uploadError } = await createClient()
          .storage.from(STORAGE_BUCKET)
          .uploadToSignedUrl(slot.data.path, slot.data.token, image.blob, { contentType: image.blob.type, cacheControl: "31536000" });
        if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
        uploadedPath = slot.data.path;
        imageUrl = slot.data.publicUrl;
      }

      const res = await savePainting({
        id: painting?.id,
        title: draft.title,
        description: draft.description,
        category: draft.category,
        tags: draft.tags,
        dimensions: draft.dimensions,
        year: draft.year ? Number(draft.year) : null,
        price: draft.price ? Number(draft.price) : null,
        is_available: draft.is_available,
        image_url: imageUrl,
      });
      if (!res.ok) throw new Error(res.error);
      uploadedPath = null;
      toast(painting ? "Changes saved" : "Artwork added to your gallery");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn’t save the artwork.");
      if (uploadedPath) discardUpload(uploadedPath);
    } finally {
      setSaving(false);
    }
  };

  const thisYear = new Date().getFullYear();
  const preview = image?.preview ?? (painting ? proxiedImage(painting.image_url, 828) : null);

  return (
    <Sheet
      open={open}
      onClose={requestClose}
      wide
      title={painting ? "Edit artwork" : "Add artwork"}
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="hidden text-xs text-[#8A6A4A] sm:block">
            <kbd className="rounded border border-[#E6DCCB] bg-white px-1.5 py-0.5 font-sans">Ctrl</kbd> +{" "}
            <kbd className="rounded border border-[#E6DCCB] bg-white px-1.5 py-0.5 font-sans">Enter</kbd> to save
          </p>
          <div className="flex flex-1 justify-end gap-2">
            <Button variant="ghost" onClick={requestClose} disabled={saving}>
              Cancel
            </Button>
            <Button variant="primary" onClick={save} loading={saving} disabled={processing} className="min-w-32">
              {saving ? "Saving…" : painting ? "Save changes" : "Add to gallery"}
            </Button>
          </div>
        </div>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save();
          }
        }}
        className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)]"
      >
        {/* Image */}
        <div>
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), fileRef.current?.click())}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files[0]);
            }}
            className={cx(
              "group relative flex aspect-[4/5] cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed transition-colors",
              dragging ? "border-[#B45309] bg-[#FBF3E6]" : preview ? "border-transparent bg-[#F3EADB]" : "border-[#E0D3BD] bg-[#FDFAF4] hover:border-[#C98A3E]"
            )}
            aria-label={preview ? "Change image" : "Add image"}
          >
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
                <span className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-lg bg-white/90 py-2 text-xs font-medium text-[#3B2108] opacity-0 shadow backdrop-blur transition group-hover:opacity-100 group-focus-visible:opacity-100 max-md:opacity-100">
                  <RefreshCw className="size-3.5" /> Change image
                </span>
              </>
            ) : (
              <span className="flex flex-col items-center px-4 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-[#FBEBD3] text-[#B45309]">
                  <ImagePlus className="size-6" />
                </span>
                <span className="mt-3 text-sm font-medium">Add a photo</span>
                <span className="mt-1 text-xs text-[#8A6A4A]">Drop, paste, or tap to choose. Optimised automatically.</span>
              </span>
            )}
            {processing && (
              <span className="absolute inset-0 flex items-center justify-center bg-white/70">
                <Loader2 className="size-6 animate-spin text-[#B45309]" />
              </span>
            )}
          </div>
          {image && <p className="mt-2 text-center text-xs text-emerald-700">Optimised: {image.note}</p>}
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_IMAGES}
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        {/* Details */}
        <div className="space-y-5">
          <div>
            <Label htmlFor="art-title">Title</Label>
            <input
              id="art-title"
              value={draft.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Woman in Saree"
              maxLength={120}
              className={inputClass}
              autoFocus={!!painting}
            />
          </div>

          <div>
            <Label hint="Pick one">Category</Label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <Chip key={c} selected={draft.category === c} onClick={() => set("category", c)}>
                  {c}
                </Chip>
              ))}
              <AddChip
                label="New category"
                onAdd={(name) => {
                  set("category", categories.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name);
                  return true;
                }}
              />
            </div>
          </div>

          <div>
            <Label hint={draft.tags.length ? `${draft.tags.length} selected` : "Pick any"}>Tags</Label>
            <div className="flex flex-wrap gap-2">
              {tags.map((t) => {
                const on = draft.tags.includes(t);
                return (
                  <Chip key={t} selected={on} onClick={() => set("tags", on ? draft.tags.filter((x) => x !== t) : [...draft.tags, t])}>
                    {t}
                  </Chip>
                );
              })}
              <AddChip
                label="New tag"
                onAdd={(name) => {
                  const existing = tags.find((t) => t.toLowerCase() === name.toLowerCase()) ?? name;
                  if (!draft.tags.includes(existing)) set("tags", [...draft.tags, existing]);
                  return true;
                }}
              />
            </div>
          </div>

          <div>
            <Label hint="Optional">Size</Label>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <Chip key={s} selected={draft.dimensions === s} onClick={() => set("dimensions", draft.dimensions === s ? "" : s)}>
                  {s}
                </Chip>
              ))}
              <AddChip
                label="Custom size"
                onAdd={(name) => {
                  set("dimensions", sizes.find((s) => s.toLowerCase() === name.toLowerCase()) ?? name);
                  return true;
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="art-year">Year</Label>
              <input
                id="art-year"
                type="number"
                inputMode="numeric"
                min={1900}
                max={thisYear + 1}
                value={draft.year}
                onChange={(e) => set("year", e.target.value)}
                placeholder={String(thisYear)}
                className={inputClass}
              />
              <div className="mt-2 flex gap-1.5">
                {[thisYear, thisYear - 1].map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => set("year", String(y))}
                    className={cx(
                      "rounded-md px-2 py-0.5 text-xs transition-colors",
                      draft.year === String(y) ? "bg-[#3B2108] text-white" : "bg-[#F3EADB] text-[#6B4A2B] hover:bg-[#EADDC6]"
                    )}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="art-price" hint="Optional">
                Price
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#8A6A4A]">₹</span>
                <input
                  id="art-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={500}
                  value={draft.price}
                  onChange={(e) => set("price", e.target.value)}
                  placeholder="25000"
                  className={`${inputClass} pl-7`}
                />
              </div>
              {draft.price && Number(draft.price) > 0 && (
                <p className="mt-2 text-xs text-[#8A6A4A]">₹{Number(draft.price).toLocaleString("en-IN")}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-[#EAE0CF] bg-[#FDFAF4] px-4 py-3">
            <div>
              <p className="text-sm font-medium">Available for sale</p>
              <p className="text-xs text-[#8A6A4A]">
                {draft.is_available ? "Visitors can enquire to buy it." : "Shown as sold, with a commission button instead."}
              </p>
            </div>
            <Toggle checked={draft.is_available} onChange={(v) => set("is_available", v)} label="Available for sale" />
          </div>

          <div>
            <Label htmlFor="art-description" hint="Optional">
              Description
            </Label>
            <textarea
              id="art-description"
              value={draft.description}
              onChange={(e) => set("description", e.target.value)}
              rows={4}
              maxLength={4000}
              placeholder="The story behind the piece, technique, inspiration…"
              className={`${inputClass} h-auto resize-y py-2.5 leading-relaxed`}
            />
          </div>

          {error && (
            <p ref={errorRef} className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>
      </form>
    </Sheet>
  );
}

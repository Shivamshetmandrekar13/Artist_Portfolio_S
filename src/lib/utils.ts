import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Route an image through Next's optimizer so the browser gets a resized,
 * modern-format copy from this site. Covers local files in /public (served as
 * a copy sized to `width` instead of the full original) and remote images
 * (some desktop blockers stop images.unsplash.com). `width` must be one of
 * the configured image sizes and quality stays at 75, the only value Next 16
 * allows by default. blob: and data: URLs are returned unchanged.
 */
export function proxiedImage(src: string, width = 1200) {
  if (!/^(https?:\/\/|\/(?!\/|_next\/))/.test(src)) return src;
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;
}

/** Widths for a full-screen `srcSet`, all from Next's default device sizes. */
const SRCSET_WIDTHS = [640, 828, 1200, 1920];

/** A `srcSet` string of optimizer copies, for plain <img> elements. */
export function proxiedSrcSet(src: string) {
  const first = proxiedImage(src, SRCSET_WIDTHS[0]);
  if (first === src) return undefined;
  return SRCSET_WIDTHS.map((w) => `${proxiedImage(src, w)} ${w}w`).join(", ");
}

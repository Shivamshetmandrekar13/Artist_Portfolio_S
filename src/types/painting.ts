/** Categories are managed by the artist in the admin Library, so any name is valid. */
export type PaintingCategory = string;

export interface Painting {
  id: string;
  title: string;
  description: string;
  category: PaintingCategory;
  tags: string[];
  image_url: string;
  year?: number | null;
  dimensions?: string | null;
  is_available: boolean;
  price?: number | null;
  created_at: string;
  updated_at: string;
}

/** Fallback filter list for the gallery before any paintings exist. */
export const CATEGORIES: PaintingCategory[] = [
  "Oil",
  "Acrylic",
  "Watercolor",
  "Mixed Media",
  "Pastel",
  "Gouache",
  "Other",
];

import type { Metadata } from "next";
import GalleryClient from "./GalleryClient";
import { getPaintings } from "@/lib/paintings";

export const metadata: Metadata = {
  title: "Artwork",
  description: "Browse original paintings and portraits by Saish Shetmandrekar — oil, acrylic, watercolour, pastel and mixed-media works.",
};

// Paintings come from a cached query, so the whole page is prerendered — no loading state.
export default async function GalleryPage() {
  const paintings = await getPaintings();
  return <GalleryClient paintings={paintings} />;
}

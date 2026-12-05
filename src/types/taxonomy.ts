export const TAXONOMY_KINDS = ["category", "tag", "dimension"] as const;
export type TaxonomyKind = (typeof TAXONOMY_KINDS)[number];

export interface TaxonomyItem {
  id: string;
  kind: TaxonomyKind;
  name: string;
}

export const TAXONOMY_LABELS: Record<TaxonomyKind, { one: string; many: string }> = {
  category: { one: "Category", many: "Categories" },
  tag: { one: "Tag", many: "Tags" },
  dimension: { one: "Size", many: "Sizes" },
};

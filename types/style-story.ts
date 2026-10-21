import type { categories } from "@/data/categories";

export type CategorySlug = (typeof categories)[number]["slug"];
export interface EditorialPhoto {
  src: string;
  alt: string;
}
export interface StyleStory {
  slug: CategorySlug;
  name: string;
  href: string;
  composition: "light" | "architecture" | "refined";
  phrase: string;
  description: string;
  photo: EditorialPhoto;
  detail?: EditorialPhoto;
}

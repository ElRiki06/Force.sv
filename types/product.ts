import type { CategorySlug } from "./style-story";

export interface ProductPhoto {
  sourceFile?: string;
  src: string;
  alt: string;
}
export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  photos: readonly ProductPhoto[];
}
export interface ProductVariant {
  id: string;
  colorId: string;
  size: string;
  available: boolean;
}
export interface Product {
  attributes?: {
    source: "demo";
    occasion: readonly string[];
    height: readonly string[];
    detail: readonly string[];
    finish: readonly string[];
  };
  id: string;
  slug: string;
  name: string;
  categorySlug: CategorySlug;
  categoryName: string;
  description: string;
  priceCents: number;
  currency: "USD";
  commercialStatus: "demo";
  colors: readonly ProductColor[];
  variants: readonly ProductVariant[];
}

import { products } from "@/data/products";
import { sizes } from "@/data/sizes";
import type { Product } from "@/types/product";

export interface ProductRepository {
  getFeaturedProducts(): readonly Product[];
  getProductById(id: string): Product | undefined;
  getProductBySlug(slug: string): Product | undefined;
}

export const productRepository: ProductRepository = {
  getFeaturedProducts: () => products,
  getProductById: (id) => products.find((product) => product.id === id),
  getProductBySlug: (slug) => products.find((product) => product.slug === slug),
};
export const getSizeGuide = () => sizes;

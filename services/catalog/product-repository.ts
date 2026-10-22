import { products } from "@/data/products";
import { sizes } from "@/data/sizes";
import type { Product } from "@/types/product";

export interface ProductRepository {
  getProducts(): readonly Product[];
  getFeaturedProducts(): readonly Product[];
  getProductById(id: string): Product | undefined;
  getProductBySlug(slug: string): Product | undefined;
}

export const productRepository: ProductRepository = {
  getProducts: () => products,
  getFeaturedProducts: () =>
    products.filter((product) =>
      ["martina", "macarena", "ameli", "selene"].includes(product.id),
    ),
  getProductById: (id) => products.find((product) => product.id === id),
  getProductBySlug: (slug) => products.find((product) => product.slug === slug),
};
export const getSizeGuide = () => sizes;

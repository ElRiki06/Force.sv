import { productRepository } from "./product-repository";
import { matchesQuery } from "@/features/catalog/catalog-domain";
import type { Product } from "@/types/product";
export interface SearchResult {
  status: "success";
  query: string;
  products: readonly Product[];
}
export interface CatalogService {
  searchProducts(query: string, signal?: AbortSignal): Promise<SearchResult>;
}
// Replace the local adapter when the approved catalog becomes available.
export const catalogService: CatalogService = {
  async searchProducts(query, signal) {
    signal?.throwIfAborted();
    return {
      status: "success",
      query: query.trim(),
      products: productRepository
        .getProducts()
        .filter((product) => matchesQuery(product, query)),
    };
  },
};

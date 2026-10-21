export interface SearchResult {
  status: "not-published";
  query: string;
}
export interface CatalogService {
  searchProducts(query: string, signal?: AbortSignal): Promise<SearchResult>;
}
// Replace the local adapter when the approved catalog becomes available.
export const catalogService: CatalogService = {
  async searchProducts(query, signal) {
    signal?.throwIfAborted();
    return { status: "not-published", query: query.trim() };
  },
};

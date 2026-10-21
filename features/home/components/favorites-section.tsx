import { productRepository } from "@/services/catalog/product-repository";
import { FavoritesGallery } from "./favorites-gallery";
import "./favorites.css";

export function FavoritesSection() {
  return (
    <FavoritesGallery products={productRepository.getFeaturedProducts()} />
  );
}

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { productRepository } from "@/services/catalog/product-repository";
import { ProductDetail } from "@/features/product/components/product-detail";

export function generateStaticParams() {
  return productRepository
    .getFeaturedProducts()
    .map((product) => ({ slug: product.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: productRepository.getProductBySlug(slug)?.name ?? "Producto",
  };
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = productRepository.getProductBySlug(slug);
  if (!product) notFound();
  return (
    <main id="contenido">
      <ProductDetail product={product} />
    </main>
  );
}

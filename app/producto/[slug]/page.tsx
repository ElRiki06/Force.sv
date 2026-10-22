import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { productRepository } from "@/services/catalog/product-repository";
import { ProductDetail } from "@/features/product/components/product-detail";

export function generateStaticParams() {
  return productRepository
    .getProducts()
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
      <ProductDetail key={product.id} product={product} related={productRepository.getProducts().filter(item => item.id !== product.id).sort((a, b) => Number(b.categorySlug === product.categorySlug) - Number(a.categorySlug === product.categorySlug)).slice(0, 3)} />
    </main>
  );
}

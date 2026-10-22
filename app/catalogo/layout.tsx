import { Suspense } from "react";
import { productRepository } from "@/services/catalog/product-repository";
import { CatalogExperience } from "@/features/catalog/components/catalog-experience";
export default function CatalogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense
        fallback={
          <main id="contenido" className="catalog-loading">
            <h1>La colección</h1>
            <p role="status">Preparando tus próximos pasos…</p>
          </main>
        }
      >
        <CatalogExperience products={productRepository.getProducts()} />
      </Suspense>
      {children}
    </>
  );
}

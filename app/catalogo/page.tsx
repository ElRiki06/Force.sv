import type { Metadata } from "next";
import { EditorialLink } from "@/components/ui/editorial-link";

export const metadata: Metadata = { title: "Colección" };

export default function CatalogPage() {
  return (
    <main
      id="contenido"
      className="catalog-preview mx-auto flex min-h-[65svh] max-w-3xl flex-col items-start justify-center gap-8 px-6 py-24"
    >
      <p>El universo FORCÉ</p>
      <h1>La colección, muy pronto.</h1>
      <p>
        Estamos dando forma a este espacio. Pronto podrás explorar la colección
        aquí.
      </p>
      <EditorialLink href="/">Volver al inicio</EditorialLink>
    </main>
  );
}

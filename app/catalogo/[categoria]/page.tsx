import { notFound } from "next/navigation";
import { categories } from "@/data/categories";
import { EditorialLink } from "@/components/ui/editorial-link";

export function generateStaticParams() {
  return categories.map((category) => ({ categoria: category.slug }));
}
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categoria: string }>;
}) {
  const { categoria } = await params;
  const category = categories.find((item) => item.slug === categoria);
  if (!category) notFound();
  return (
    <main
      id="contenido"
      className="catalog-preview mx-auto flex min-h-[65svh] max-w-3xl flex-col items-start justify-center gap-8 px-6 py-24"
    >
      <p>La colección FORCÉ</p>
      <h1>{category.name}</h1>
      <p>
        Estamos preparando esta parte de la colección. Pronto podrás descubrirla
        aquí.
      </p>
      <EditorialLink href="/catalogo">Ver la colección</EditorialLink>
    </main>
  );
}

import { notFound } from "next/navigation";
import { categories } from "@/data/categories";
export function generateStaticParams() {
  return categories.map((category) => ({ categoria: category.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ categoria: string }>;
}) {
  const { categoria } = await params;
  return {
    title: categories.find((c) => c.slug === categoria)?.name ?? "La colección",
  };
}
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ categoria: string }>;
}) {
  const { categoria } = await params;
  if (!categories.some((c) => c.slug === categoria)) notFound();
  return null;
}

import { categories } from "@/data/categories";

export const categoryLinks = categories.map((category) => ({
  label: category.name,
  href: `/catalogo/${category.slug}`,
}));
export const navigationLinks = [
  { label: "Inicio", href: "/" },
  { label: "Catálogo", href: "/catalogo" },
  ...categoryLinks,
  { label: "Preguntas frecuentes", href: "/preguntas-frecuentes" },
];

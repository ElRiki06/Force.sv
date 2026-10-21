import type { Metadata } from "next";
import { EditorialLink } from "@/components/ui/editorial-link";
export const metadata: Metadata = { title: "Preguntas frecuentes" };
export default function FaqPage() {
  return (
    <main
      id="contenido"
      className="catalog-preview mx-auto flex min-h-[65svh] max-w-3xl flex-col items-start justify-center gap-8 px-6 py-24"
    >
      <h1>Preguntas frecuentes</h1>
      <p>
        Estamos preparando las respuestas para acompañarte a elegir. Este
        prototipo todavía no procesa pedidos.
      </p>
      <EditorialLink href="/">Volver al inicio</EditorialLink>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { faqTopics } from "@/data/faq";
import { getSizeGuide } from "@/services/catalog/product-repository";
import { FaqAccordion } from "@/features/faq/components/faq-accordion";
import "@/features/faq/components/faq.css";
export const metadata: Metadata = { title: "Preguntas frecuentes" };
export default function FaqPage() {
  return (
    <main id="contenido" className="faq-page">
      <header className="faq-intro">
        <p>Estamos para acompañarte.</p>
        <h1>
          Preguntas
          <br />
          frecuentes
        </h1>
        <div>
          <p>
            Elegir con calma.
            <br />
            Caminar con confianza.
          </p>
          <p>
            Esta es una experiencia demostrativa. Aquí distinguimos lo
            confirmado de lo que aún necesitamos confirmar.
          </p>
        </div>
      </header>
      <div className="faq-layout">
        <nav aria-label="Temas de preguntas frecuentes">
          {faqTopics.map((topic) => (
            <a href={`#${topic.id}`} key={topic.id}>
              {topic.title}
            </a>
          ))}
          <Link prefetch={false} href="/#como-comprar">Cómo comprar</Link>
        </nav>
        <div>
          {faqTopics.map((topic) => (
            <section
              id={topic.id}
              key={topic.id}
              className="faq-topic"
              aria-labelledby={`${topic.id}-title`}
            >
              <h2 id={`${topic.id}-title`}>{topic.title}</h2>
              <FaqAccordion
                questions={topic.questions}
                sizes={getSizeGuide()}
              />
            </section>
          ))}
        </div>
      </div>
      <aside className="faq-contact">
        <h2>Sigamos conversando.</h2>
        <p>
          Para confirmar los detalles de una compra real, encuentra a FORCÉ en
          Instagram.
        </p>
        <a
          href="https://www.instagram.com/force.sv"
          target="_blank"
          rel="noopener noreferrer"
        >
          Hablar con @force.sv
          <span className="sr-only"> (abre en otra pestaña)</span>
        </a>
        <Link prefetch={false} href="/catalogo">Volver a la colección</Link>
      </aside>
    </main>
  );
}

"use client";
import Link from "next/link";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll } from "motion/react";
import "./next-steps.css";
const steps = [
  {
    title: "Encuentra tu favorito",
    text: "Déjate llevar por las formas, las texturas y eso que se siente tan tú.",
    href: "/#explora-tu-estilo",
    action: "Explorar estilos",
  },
  {
    title: "Hazlo tuyo",
    text: "Elige tu talla y tu color. Guarda en el carrito el par que acompañará tus próximos pasos.",
    href: "/#nuestros-favoritos",
    action: "Elegir un favorito",
  },
  {
    title: "Prepara tu pedido",
    text: "Revisa tus elecciones en la bolsa. Confirmaremos la disponibilidad y los detalles de entrega antes de enviar tu orden.",
    href: "/preguntas-frecuentes#pedidos",
    action: "Conocer el proceso",
  },
];
export function NextSteps() {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 70%"],
  });
  return (
    <section
      ref={ref}
      id="como-comprar"
      className="next-steps"
      aria-labelledby="steps-title"
    >
      <div className="steps-intro">
        <p>A tu ritmo. A tu manera.</p>
        <h2 id="steps-title">
          Tus próximos
          <br />
          pasos
        </h2>
        <p>
          Un par que te encuentra.
          <br />
          Una historia que empieza contigo.
        </p>
      </div>
      <svg
        className="steps-thread"
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <motion.path
          d="M10 80C350 -40 170 410 500 220S750 590 990 490"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
          style={{ pathLength: reduced ? 1 : scrollYProgress }}
        />
      </svg>
      <ol className="steps-sequence">
        {steps.map((step, i) => (
          <motion.li
            key={step.title}
            initial={false}
            whileInView={{
              opacity: reduced ? 1 : [0.4, 1],
              y: reduced ? 0 : [12, 0],
            }}
            transition={{ duration: reduced ? 0 : 0.4, delay: i * 0.06 }}
            viewport={{ once: true }}
          >
            <span className="step-number" aria-hidden="true">
              0{i + 1}
            </span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <Link prefetch={false} href={step.href}>{step.action}</Link>
            </div>
          </motion.li>
        ))}
      </ol>
      <div className="steps-end">
        <Link prefetch={false} className="steps-cta" href="/catalogo">
          Explorar colección
        </Link>
        <Link prefetch={false} href="/preguntas-frecuentes">
          ¿Te acompañamos? Preguntas frecuentes
        </Link>
        <p>Atención personalizada · Coordinación directa de entrega y pago.</p>
      </div>
    </section>
  );
}

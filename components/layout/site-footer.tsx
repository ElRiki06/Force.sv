"use client";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { navigationLinks } from "@/lib/navigation";
import "./site-footer.css";
export function SiteFooter() {
  const reduced = useReducedMotion();
  return (
    <motion.footer
      initial={false}
      whileInView={{ opacity: reduced ? 1 : [0.7, 1] }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: reduced ? 0 : 0.45 }}
      className="editorial-footer"
    >
      <div className="footer-opening">
        <p>
          Hay caminos que empiezan
          <br />
          con un pequeño deseo.
        </p>
        <Link prefetch={false} href="/catalogo">Encuentra tu próximo par</Link>
      </div>
      <div className="footer-body">
        <Link prefetch={false} href="/" className="footer-brand" aria-label="FORCÉ, Pasos del alma, inicio">
          <Image
            src="/assets/brand/force-logo.webp"
            alt="FORCÉ"
            width={350}
            height={172}
            sizes="(min-width:900px) 400px, 70vw"
          />
          
        </Link>
        <nav aria-label="Navegación del pie de página">
          {[
            ...navigationLinks,
            { label: "Cómo comprar", href: "/#como-comprar" },
          ].map((link) => (
            <Link prefetch={false} key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="footer-note">
          <p>
            Calzado femenino.
            <br />
            Desde El Salvador,
            <br />
            para tus propios caminos.
          </p>
          <a
            href="https://www.instagram.com/force.sv"
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram @force.sv
            <span className="sr-only"> (abre en otra pestaña)</span>
          </a>
        </div>
      </div>
      <svg viewBox="0 0 1000 100" className="footer-thread" aria-hidden="true">
        <path
          d="M-20 80C200 -60 300 150 540 55S850 0 1020 80"
          fill="none"
          stroke="currentColor"
          strokeWidth=".8"
        />
      </svg>
      <div className="footer-bottom">
        <span>FORCÉ · El Salvador</span>
        <span>Atelier FORCÉ · Calzado artesanal exclusivo. Envíos a todo El Salvador.</span>
        <Link prefetch={false} href="/#contenido">Regresar al comienzo</Link>
      </div>
    </motion.footer>
  );
}

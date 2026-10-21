import Image from "next/image";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header relative z-10 flex items-center justify-between">
      <Link href="/" prefetch={false} className="header-link">
        Inicio
      </Link>
      <Link
        href="/"
        prefetch={false}
        className="brand-mark"
        aria-label="FORCÉ — Inicio"
        translate="no"
      >
        <Image
          src="/assets/brand/force-logo.webp"
          width={350}
          height={172}
          alt="FORCÉ. Pasos del alma"
          unoptimized
        />
      </Link>
      <nav aria-label="Navegación principal">
        <Link href="/catalogo" prefetch={false} className="header-link">
          La colección
        </Link>
      </nav>
    </header>
  );
}

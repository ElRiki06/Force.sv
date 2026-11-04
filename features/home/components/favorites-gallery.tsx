"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  MotionConfig,
  stagger,
  useAnimate,
  useInView,
  useReducedMotion,
} from "motion/react";
import { ProductPortrait } from "@/features/product/components/product-portrait";
import { QuickAddPanel } from "@/features/product/components/quick-add-panel";
import type { Product } from "@/types/product";

export function FavoritesGallery({
  products,
}: {
  products: readonly Product[];
}) {
  const [scope, animate] = useAnimate<HTMLElement>();
  const visible = useInView(scope, { once: true, amount: 0.1 });
  const reduced = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [selection, setSelection] = useState({
    product: products[0],
    colorId: products[0].colors[0].id,
  });
  const [open, setOpen] = useState(false);
  const secondary = products.slice(1);
  useEffect(() => {
    if (!visible || reduced) return;
    const controls = animate(
      ".product-portrait",
      { opacity: [0.65, 1], y: [18, 0] },
      { duration: 0.55, delay: stagger(0.07), ease: [0.22, 1, 0.36, 1] },
    );
    return () => controls.stop();
  }, [animate, reduced, visible]);
  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    let frame = 0;
    let offsets: number[] = [];
    function sync() {
      const position = element!.scrollLeft;
      let nearest = 0;
      for (let index = 1; index < offsets.length; index++) {
        if (
          Math.abs(offsets[index] - position) <
          Math.abs(offsets[nearest] - position)
        )
          nearest = index;
      }
      setActive(nearest);
    }
    function resize() {
      const children = Array.from(element!.children) as HTMLElement[];
      const origin = children[0]?.offsetLeft ?? 0;
      offsets = children.map((child) => child.offsetLeft - origin);
      sync();
    }
    function scroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    }
    // A browser can retain the old snap target across layout modes even after
    // clamping scrollLeft. Read the settled position rather than that stale node.
    function snap() {
      sync();
    }
    const nativeSnapEvents = "onscrollsnapchange" in element;
    // Native snap state when supported, passive scrolling as a fallback.
    // Resize is independent of vertical visibility, so switching from the
    // desktop composition to mobile cannot leave a stale progress indicator.
    if (nativeSnapEvents) element.addEventListener("scrollsnapchange", snap);
    else element.addEventListener("scroll", scroll, { passive: true });
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.removeEventListener("scrollsnapchange", snap);
      element.removeEventListener("scroll", scroll);
    };
  }, []);
  function goTo(index: number) {
    const element = rail.current;
    const child = element?.children[index];
    if (!element || !(child instanceof HTMLElement)) return;
    element.scrollTo({
      left: child.offsetLeft - (element.children[0] as HTMLElement).offsetLeft,
      behavior: reduced ? "instant" : "smooth",
    });
  }
  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    const index =
      event.key === "ArrowRight"
        ? Math.min(active + 1, secondary.length - 1)
        : event.key === "ArrowLeft"
          ? Math.max(active - 1, 0)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? secondary.length - 1
              : null;
    if (index !== null) {
      event.preventDefault();
      goTo(index);
    }
  }
  function quickAdd(product: Product, colorId: string) {
    setSelection({ product, colorId });
    setOpen(true);
  }
  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={scope}
        id="nuestros-favoritos"
        className="favorites-section"
        aria-labelledby="favorites-title"
      >
        <div className="favorites-intro">
          <h2 id="favorites-title">Nuestros favoritos</h2>
          <div>
            <p>
              Pequeños flechazos.
              <br />
              Mucho de ti.
            </p>
            <p className="favorites-demo">
              Colección de temporada · Disponibilidad exclusiva por lote.
              <br />
              Fotografías oficiales de FORCÉ.
            </p>
          </div>
        </div>
        <div className="favorites-composition">
          <div className="favorites-featured">
            <ProductPortrait
              product={products[0]}
              variant="featured"
              onQuickAdd={quickAdd}
            />
            <p className="favorites-handnote">El detalle que cambia tu día.</p>
          </div>
          <div
            className="favorites-rail"
            ref={rail}
            role="group"
            aria-roledescription="carrusel"
            aria-label="Más favoritos"
            tabIndex={0}
            onKeyDown={keyboard}
          >
            {secondary.map((product, index) => (
              <div
                className={`favorite-slide favorite-slide-${index}`}
                key={product.id}
                data-slide={index}
                role="group"
                aria-label={`${index + 1} de ${secondary.length}: ${product.name}`}
              >
                <ProductPortrait
                  product={product}
                  variant="standard"
                  onQuickAdd={quickAdd}
                />
              </div>
            ))}
          </div>
          <svg
            className="favorites-thread"
            viewBox="0 0 1100 900"
            fill="none"
            aria-hidden="true"
          >
            <path d="M1 647C214 852 514 929 635 670S747 316 700 391 794 765 1095 405" />
          </svg>
        </div>
        <div className="favorites-carousel-controls">
          <button
            type="button"
            aria-label="Favorito anterior"
            disabled={active === 0}
            onClick={() => goTo(active - 1)}
          >
            ←
          </button>
          <div className="favorites-progress-track" aria-hidden="true">
            <span style={{ transform: `translateX(${active * 100}%)` }} />
          </div>
          <span className="favorites-progress" role="status" aria-live="polite">
            {active + 1} de {secondary.length}
          </span>
          <button
            type="button"
            aria-label="Siguiente favorito"
            disabled={active === secondary.length - 1}
            onClick={() => goTo(active + 1)}
          >
            →
          </button>
        </div>
      </section>
      <QuickAddPanel
        product={selection.product}
        initialColorId={selection.colorId}
        open={open}
        onClose={() => setOpen(false)}
      />
    </MotionConfig>
  );
}

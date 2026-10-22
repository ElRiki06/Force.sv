"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useRef } from "react";
import { CartFlight } from "@/features/cart/components/cart-flight";
import {
  LayoutGroup,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { NavigationPanel } from "./navigation-panel";
import { SearchPanel } from "@/features/search/components/search-panel";
import { CartPanel } from "@/features/cart/components/cart-panel";
import { NavIcon } from "@/components/ui/nav-icon";
import { useCartStore, selectCartQuantity } from "@/stores/cart-store";
import { jewelSpring } from "@/components/motion/navigation-motion";
import { useCartHydration } from "@/hooks/use-cart-hydration";

type Panel = "menu" | "search" | "cart" | null;

export function SiteHeader() {
  useCartHydration();
  const [panel, setPanel] = useState<Panel>(null);
  const [floating, setFloating] = useState(false);
  const quantity = useCartStore(selectCartQuantity);
  const bag = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  // Hysteresis avoids oscillation. Only state changes reach React, and the
  // same controls retain their DOM identity throughout the layout animation.
  useMotionValueEvent(scrollY, "change", (y) => {
    setFloating((current) => (current ? y > 32 : y > 80));
  });
  const close = () => setPanel(null);
  const transition = reduced ? { duration: 0 } : jewelSpring;

  return (
    <MotionConfig reducedMotion="user" transition={transition}>
      <div className="header-space" />
      <header className="site-header" data-floating={floating}>
        <LayoutGroup id="force-navigation">
          <motion.nav
            layoutRoot
            aria-label="Navegación principal"
            className="jewel-nav"
          >
            <motion.button
              layout
              className="nav-piece nav-menu icon-button"
              style={{ borderRadius: 999 }}
              aria-label="Abrir menú"
              aria-expanded={panel === "menu"}
              aria-controls="force-menu"
              aria-haspopup="dialog"
              onClick={() => setPanel("menu")}
              transition={transition}
            >
              <NavIcon name="menu" />
            </motion.button>
            <motion.div
              layout
              className="nav-piece brand-medallion"
              style={{ borderRadius: 999 }}
              transition={transition}
            >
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
            </motion.div>
            <motion.div
              layout
              className="nav-piece nav-actions"
              style={{ borderRadius: 999 }}
              transition={transition}
            >
              <button
                className="icon-button"
                aria-label="Buscar"
                aria-expanded={panel === "search"}
                aria-controls="force-search"
                aria-haspopup="dialog"
                onClick={() => setPanel("search")}
              >
                <NavIcon name="search" />
              </button>
              <span className="nav-actions-divider" aria-hidden="true" />
              <button
                className="icon-button cart-trigger"
                aria-label={`Carrito, ${quantity} ${quantity === 1 ? "producto" : "productos"}`}
                aria-expanded={panel === "cart"}
                aria-controls="force-cart"
                aria-haspopup="dialog"
                onClick={() => setPanel("cart")}
              >
                <span ref={bag} className="cart-bag-receiver"><NavIcon name="bag" /></span>
                <span className="cart-quantity" aria-hidden="true">
                  {quantity}
                </span>
              </button>
            </motion.div>
          </motion.nav>
        </LayoutGroup>
      </header>
      <NavigationPanel open={panel === "menu"} onClose={close} />
      <SearchPanel open={panel === "search"} onClose={close} />
      <CartPanel open={panel === "cart"} onClose={close} />
      <CartFlight bag={bag} />
    </MotionConfig>
  );
}

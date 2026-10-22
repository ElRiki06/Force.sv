"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { NavIcon } from "@/components/ui/nav-icon";
import { useCartStore, selectCartQuantity } from "@/stores/cart-store";
import Image from "next/image";
import {
  cartSubtotal,
  MAX_CART_QUANTITY,
  resolveCartItem,
} from "../cart-domain";
import { formatMoney } from "@/lib/money";
import "./cart-panel.css";

export function CartPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const quantity = useCartStore(selectCartQuantity);
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const lines = items.map(resolveCartItem).filter((item) => item !== null);
  return (
    <AnimatedPanel
      id="force-cart"
      open={open}
      onClose={onClose}
      title="Mi selección"
      placement="cart"
    >
      <p className="cart-panel-count">
        {quantity} {quantity === 1 ? "producto" : "productos"}
      </p>
      {lines.length > 0 ? (
        <div className="cart-populated">
          <ul className="cart-lines">
            <AnimatePresence initial={false}>{lines.map((line) => (
              <motion.li layout={!reduced} initial={{ opacity: 1 }} exit={{ opacity: 0, height: reduced ? undefined : 0 }} transition={{ duration: reduced ? 0 : .2 }} key={line.variantId} className="cart-line">
                <div className="cart-line-photo">
                  <Image
                    src={line.color.photos[0].src}
                    alt={line.color.photos[0].alt}
                    fill
                    sizes="76px"
                  />
                </div>
                <div className="cart-line-information">
                  <Link
                    href={`/producto/${line.product.slug}`}
                    prefetch={false}
                    onClick={onClose}
                  >
                    {line.product.name}
                  </Link>
                  <p>
                    {line.product.categoryName} · {line.color.name} · Talla {line.variant.size}
                  </p>
                  <p>
                    {formatMoney(line.product.priceCents)}{" "}
                    <span className="cart-demo-price">DEMO</span>
                  </p>
                  <p>Subtotal · {formatMoney(line.product.priceCents * line.quantity)}</p><div className="cart-line-actions">
                    <div className="cart-quantity-control">
                      <button
                        type="button"
                        aria-label={`Reducir cantidad de ${line.product.name} talla ${line.variant.size}`}
                        disabled={line.quantity <= 1}
                        onClick={() =>
                          setQuantity(line.variantId, line.quantity - 1)
                        }
                      >
                        −
                      </button>
                      <span
                        aria-live="polite"
                        aria-atomic="true"
                        aria-label={`Cantidad: ${line.quantity}`}
                      >
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Aumentar cantidad de ${line.product.name} talla ${line.variant.size}`}
                        disabled={line.quantity >= MAX_CART_QUANTITY}
                        onClick={() =>
                          setQuantity(line.variantId, line.quantity + 1)
                        }
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="cart-remove"
                      type="button"
                      aria-label={`Eliminar ${line.product.name} talla ${line.variant.size}`}
                      onClick={(event) => {
                        removeItem(line.variantId);
                        event.currentTarget
                          .closest("dialog")
                          ?.querySelector<HTMLElement>(".panel-heading h2")
                          ?.focus();
                      }}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </motion.li>
            ))}</AnimatePresence>
          </ul>
          <div className="cart-summary">
            <p>
              <span>Subtotal DEMO</span>
              <strong>{formatMoney(cartSubtotal(items))}</strong>
            </p>
            <Link
              href="/pedido"
              prefetch={false}
              className="cart-continue"
              onClick={onClose}
            >
              Continuar con mi pedido
            </Link>
          </div>
        </div>
      ) : (
        <div className="cart-empty">
          <span className="empty-bag">
            <NavIcon name="bag" />
          </span>
          <h3>
            Tu próximo paso <br />
            empieza aquí.
          </h3>
          <p>
            Tu carrito está vacío. Descubre la colección y encuentra algo que
            hable de ti.
          </p>
          <Link
            className="panel-cta"
            href="/catalogo"
            prefetch={false}
            onClick={onClose}
          >
            Explorar colección
          </Link>
        </div>
      )}
      <p className="cart-demo-note">
        Prototipo de FORCÉ. No se procesan pedidos reales.
      </p>
    </AnimatedPanel>
  );
}


"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { useCartStore } from "@/stores/cart-store";
import { getSizeGuide } from "@/services/catalog/product-repository";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/types/product";
import { launchCartFlight } from "@/features/cart/cart-flight-event";
import "./product-commerce.css";

export function QuickAddPanel({
  product,
  initialColorId,
  open,
  onClose,
}: {
  product: Product;
  initialColorId: string;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <AnimatedPanel
      id="force-quick-add"
      title="Elige tu próximo paso"
      placement="quick-add"
      open={open}
      onClose={onClose}
    >
      <VariantSelection
        key={`${product.id}-${initialColorId}-${open}`}
        product={product}
        initialColorId={initialColorId}
      />
    </AnimatedPanel>
  );
}

function VariantSelection({
  product,
  initialColorId,
}: {
  product: Product;
  initialColorId: string;
}) {
  const [colorId, setColorId] = useState(initialColorId);
  const [size, setSize] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "added" | "error">("idle");
  const addItem = useCartStore((state) => state.addItem);
  const reduced = useReducedMotion();
  const color =
    product.colors.find((candidate) => candidate.id === colorId) ??
    product.colors[0];
  const variant = product.variants.find(
    (candidate) =>
      candidate.colorId === color.id &&
      candidate.size === size &&
      candidate.available,
  );
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!variant) return;
    const added = addItem(product.id, variant.id);
    setStatus(added ? "added" : "error");
    const source = (event.nativeEvent as SubmitEvent).submitter ?? event.currentTarget.querySelector('button[type="submit"]');
    if (added && source instanceof HTMLElement) launchCartFlight(source);
  }
  return (
    <form className="quick-selection" onSubmit={submit}>
      <div className="quick-product">
        <div className="quick-product-photo">
          <Image
            src={color.photos[0].src}
            alt={color.photos[0].alt}
            fill
            sizes="100px"
          />
        </div>
        <div>
          <p className="portrait-category">{product.categoryName}</p>
          <h3>{product.name}</h3>
          <p>
            {formatMoney(product.priceCents)}{" "}
            <span className="demo-label">USD</span>
          </p>
        </div>
      </div>
      <fieldset className="variant-colors">
        <legend>Color · {color.name}</legend>
        <div className="variant-options">
          {product.colors.map((option) => (
            <label className="variant-color-option" key={option.id}>
              <input
                type="radio"
                name="color"
                value={option.id}
                checked={color.id === option.id}
                onChange={() => {
                  setColorId(option.id);
                  setStatus("idle");
                  if (
                    !product.variants.some(
                      (candidate) =>
                        candidate.colorId === option.id &&
                        candidate.size === size &&
                        candidate.available,
                    )
                  )
                    setSize(null);
                }}
              />
              <span style={{ "--swatch": option.hex } as React.CSSProperties}>
                <i aria-hidden="true" />
                {option.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="variant-sizes">
        <legend>
          Talla <span>· guía en centímetros</span>
        </legend>
        <div className="size-options">
          {getSizeGuide().map((option) => {
            const available = product.variants.some(
              (candidate) =>
                candidate.colorId === color.id &&
                candidate.size === option.value &&
                candidate.available,
            );
            return (
              <label className="size-option" key={option.value}>
                <input
                  type="radio"
                  name="size"
                  aria-label={option.value}
                  aria-describedby={`${product.id}-size-${option.value}-cm`}
                  value={option.value}
                  checked={size === option.value}
                  disabled={!available}
                  onChange={() => {
                    setSize(option.value);
                    setStatus("idle");
                  }}
                />
                <span>
                  {option.value}
                  <small id={`${product.id}-size-${option.value}-cm`}>
                    {option.cm} cm
                  </small>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="quick-demo-note">
        Disponibilidad por lote artesanal. Cada par se confecciona y revisa
        individualmente.
      </p>
      <motion.button
        className="quick-add-submit"
        type="submit"
        disabled={!variant}
        whileTap={reduced ? undefined : { scale: 0.985 }}
      >
        {status === "added" ? "Añadir otro par" : "Añadir al carrito"}
        <span aria-hidden="true">+</span>
      </motion.button>
      <div
        role="status"
        aria-live="polite"
        className={`quick-add-feedback ${status === "added" ? "is-added" : ""}`}
      >
        {status === "added"
          ? `${product.name} añadida a tu carrito. ${color.name} · Talla ${size}.`
          : status === "error"
            ? "No se pudo añadir este par. Revisa el carrito: el límite es de 99 pares por variante."
            : !variant
              ? "Elige color y talla para añadir tu par."
              : `${color.name} · Talla ${size} seleccionada.`}
      </div>
    </form>
  );
}

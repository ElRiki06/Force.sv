"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Product } from "@/types/product";
import { formatMoney } from "@/lib/money";
import { ProductVisual } from "./product-visual";

export interface ProductPortraitProps {
  product: Product;
  variant: "featured" | "standard";
  onQuickAdd: (product: Product, colorId: string) => void;
  imageSizes?: string;
}

export function ProductPortrait({
  product,
  variant,
  onQuickAdd,
  imageSizes,
}: ProductPortraitProps) {
  const [colorId, setColorId] = useState(product.colors[0].id);
  const [photoIndex, setPhotoIndex] = useState(0);
  const reduced = useReducedMotion();
  const color =
    product.colors.find((candidate) => candidate.id === colorId) ??
    product.colors[0];
  const photo = color.photos[photoIndex] ?? color.photos[0];
  return (
    <article
      className={`product-portrait product-portrait--${variant}`}
      data-product={product.id}
    >
      <div
        className="portrait-frame"
        onPointerEnter={(event) => {
          if (
            event.pointerType !== "touch" &&
            window.matchMedia("(hover: hover)").matches &&
            color.photos.length > 1
          )
            setPhotoIndex(1);
        }}
        onPointerLeave={(event) => {
          if (
            event.pointerType !== "touch" &&
            window.matchMedia("(hover: hover)").matches
          )
            setPhotoIndex(0);
        }}
      >
        <Link
          className="portrait-image-link"
          href={`/producto/${product.slug}`}
          prefetch={false}
        >
          <span className="sr-only">Ver {product.name}. </span>
          <ProductVisual
            photo={photo}
            sizes={
              imageSizes ??
              (variant === "featured"
                ? "(min-width: 1000px) 43vw, 90vw"
                : "(min-width: 1000px) 25vw, 76vw")
            }
          />
        </Link>
        {color.photos.length > 1 ? (
          <button
            className="portrait-photo-toggle"
            type="button"
            aria-label={`Cambiar fotografía de ${product.name}, ${photoIndex + 1} / ${color.photos.length}`}
            onClick={() =>
              setPhotoIndex((current) => (current + 1) % color.photos.length)
            }
          >
            <span aria-hidden="true">
              {photoIndex + 1} / {color.photos.length}
            </span>
          </button>
        ) : null}
        <motion.button
          tabIndex={0}
          type="button"
          className="portrait-add"
          aria-label={`Añadir ${product.name} al carrito`}
          aria-haspopup="dialog"
          aria-controls="force-quick-add"
          onClick={() => onQuickAdd(product, color.id)}
          whileTap={reduced ? undefined : { scale: 0.94 }}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </motion.button>
      </div>
      <div className="portrait-information">
        <p className="portrait-category">{product.categoryName}</p>
        <div className="portrait-name-price">
          <h3>{product.name}</h3>
          <p>
            {formatMoney(product.priceCents)}{" "}
            <span className="demo-label">DEMO</span>
          </p>
        </div>
        <div
          className="portrait-colors"
          role="group"
          aria-label={`Colores fotografiados de ${product.name}`}
        >
          {product.colors.map((option) => (
            <button
              key={option.id}
              className="portrait-swatch"
              type="button"
              style={{ "--swatch": option.hex } as React.CSSProperties}
              aria-label={`Ver ${product.name} en ${option.name}`}
              aria-pressed={color.id === option.id}
              onClick={() => {
                setColorId(option.id);
                setPhotoIndex(0);
              }}
            >
              <span aria-hidden="true" />
            </button>
          ))}
          <span className="portrait-color-name">{color.name}</span>
        </div>
      </div>
    </article>
  );
}

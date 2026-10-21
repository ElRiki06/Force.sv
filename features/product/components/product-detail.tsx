"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/product";
import { ProductVisual } from "./product-visual";
import { QuickAddPanel } from "./quick-add-panel";
import { formatMoney } from "@/lib/money";
import "./product-detail.css";

export function ProductDetail({ product }: { product: Product }) {
  const [colorId, setColorId] = useState(product.colors[0].id);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const color =
    product.colors.find((candidate) => candidate.id === colorId) ??
    product.colors[0];
  return (
    <>
      <div className="product-detail">
        <Link
          href="/#nuestros-favoritos"
          prefetch={false}
          className="product-back"
        >
          Volver a favoritos
        </Link>
        <div className="product-detail-composition">
          <div className="product-detail-photo">
            <ProductVisual
              photo={color.photos[photoIndex] ?? color.photos[0]}
              sizes="(min-width: 1000px) 45vw, 90vw"
            />
          </div>
          <div className="product-detail-copy">
            <Link
              href={`/catalogo/${product.categorySlug}`}
              prefetch={false}
              className="portrait-category"
            >
              {product.categoryName}
            </Link>
            <h1>{product.name}</h1>
            <p className="product-detail-price">
              {formatMoney(product.priceCents)}{" "}
              <span className="demo-label">DEMO</span>
            </p>
            <p className="product-detail-description">{product.description}</p>
            <div
              className="product-detail-colors"
              role="group"
              aria-label="Color fotografiado"
            >
              {product.colors.map((option) => (
                <button
                  type="button"
                  key={option.id}
                  aria-pressed={option.id === color.id}
                  onClick={() => {
                    setColorId(option.id);
                    setPhotoIndex(0);
                  }}
                >
                  {option.name}
                </button>
              ))}
            </div>
            {color.photos.length > 1 ? (
              <div
                className="product-detail-views"
                role="group"
                aria-label="Fotografías del producto"
              >
                {color.photos.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    aria-pressed={photoIndex === index}
                    onClick={() => setPhotoIndex(index)}
                  >
                    Vista {index + 1}
                  </button>
                ))}
              </div>
            ) : null}
            <button
              type="button"
              className="quick-add-submit"
              onClick={() => setOpen(true)}
              aria-haspopup="dialog"
              aria-controls="force-quick-add"
            >
              Elegir talla y color<span aria-hidden="true">+</span>
            </button>
            <p className="quick-demo-note">
              Precio, descripción y disponibilidad de demostración. Fotografías
              reales de FORCÉ; no se procesan pedidos.
            </p>
          </div>
        </div>
      </div>
      <QuickAddPanel
        product={product}
        initialColorId={color.id}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Product } from "@/types/product";
import { getSizeGuide } from "@/services/catalog/product-repository";
import { formatMoney } from "@/lib/money";
import { useAtelierPurchase } from "../use-atelier-purchase";
import { AtelierGallery } from "./atelier-gallery";
import { ProductPortrait } from "./product-portrait";
import { QuickAddPanel } from "./quick-add-panel";
import { FaqAccordion } from "@/features/faq/components/faq-accordion";
import "./product-commerce.css";
import "@/features/faq/components/faq.css";
import "./product-detail.css";

export function ProductDetail({ product, related }: { product: Product; related: readonly Product[] }) {
  const { color, size: selectedSize, setSize, chooseColor, message, setMessage, selector, cta, floating, add } = useAtelierPurchase(product);
  const reduced = useReducedMotion();
  const [quick, setQuick] = useState<{ product: Product; color: string } | null>(null);
  return <div className="product-detail atelier">
    <Link href="/catalogo" prefetch={false} className="product-back">← Volver a la colección</Link>
    <div className="atelier-edition"><span>FORCÉ / Product Atelier</span><i>Pasos del alma</i></div>
    <motion.div className="product-detail-composition" initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : .4 }}>
      <AtelierGallery key={`${product.id}-${color.id}`} color={color} name={product.name} />
      <div className="product-detail-copy">
        <Link href={`/catalogo/${product.categorySlug}`} prefetch={false} className="portrait-category">{product.categoryName}</Link>
        <h1>{product.name}<span aria-hidden="true">,</span></h1>
        <p className="atelier-motto"><i>hecha para acompañarte.</i></p>
        <p className="product-detail-price">{formatMoney(product.priceCents)} <span className="demo-label">USD · DEMO</span></p>
        <p className="product-detail-description">{product.description}</p>
        <fieldset className="atelier-colors"><legend>Color <i>· {color.name}</i></legend><div>
          {product.colors.map(color => <button key={color.id} type="button" aria-label={`Color ${color.name}`} aria-pressed={color.id === color.id} style={{ "--swatch": color.hex } as React.CSSProperties} onClick={() => chooseColor(color.id)}><span />{color.id === color.id ? <motion.i layoutId={`color-ring-${product.id}`} transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }} /> : null}</button>)}
        </div></fieldset>
        <fieldset className="atelier-sizes" ref={selector} aria-describedby="atelier-feedback"><legend>Tu talla</legend><div>
          {getSizeGuide().map(size => <button type="button" key={size.value} disabled={!product.variants.some(v => v.colorId === color.id && v.size === size.value && v.available)} aria-label={`Talla ${size.value}, ${size.cm} cm`} aria-pressed={selectedSize === size.value} onClick={() => { setSize(size.value); setMessage(""); }}>{size.value}</button>)}
        </div></fieldset>
        <details className="atelier-size-guide"><summary>Guía de tallas ↗</summary><dl>{getSizeGuide().map(size => <div key={size.value}><dt>Talla {size.value}</dt><dd>{size.cm} cm</dd></div>)}</dl></details>
        <motion.button ref={cta} className="quick-add-submit" whileTap={reduced ? undefined : { scale: .985 }} onClick={event => add(event.currentTarget)}>Añadir al carrito <span aria-hidden="true">＋</span></motion.button>
        <p id="atelier-feedback" className="atelier-feedback" role="status">{message || "Elige tu talla. El siguiente paso es tuyo."}</p>
        <p className="quick-demo-note">Precio, descripción y disponibilidad DEMO. Fotografías reales de FORCÉ. No se procesan pedidos reales.</p>
        <div className="atelier-information"><h2 className="sr-only">Información del producto</h2><FaqAccordion sizes={[]} questions={[
          { id: "details", question: "Descripción y detalles", answer: `${product.description} Descripción demostrativa. La composición de materiales y otros detalles técnicos están pendientes de confirmación.` },
          { id: "shipping", question: "Envíos y formas de pago", answer: "Envíos a todo El Salvador. Métodos observados: transferencia bancaria y efectivo. Costos, plazos, condiciones de pago, cambios y devoluciones pendientes de confirmación. Este proceso es demostrativo." }
        ]} /></div>
      </div>
    </motion.div>
    <section className="atelier-related" aria-labelledby="atelier-related-heading"><div className="atelier-related-heading"><p>Un encuentro inesperado</p><h2 id="atelier-related-heading">También podrían <i>enamorarte</i></h2><svg aria-hidden="true" viewBox="0 0 300 60"><path d="M2 45C75-20 100 90 175 30S265 5 298 30" fill="none" stroke="currentColor" /></svg></div><div className="atelier-related-grid">{related.map(item => <ProductPortrait key={item.id} product={item} variant="standard" imageSizes="(min-width: 1000px) 28vw, 76vw" onQuickAdd={(product, color) => setQuick({ product, color })} />)}</div></section>
    <AnimatePresence>{floating ? <motion.div className="atelier-floating" initial={{ opacity: 0, y: reduced ? 0 : 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : 30 }} transition={{ duration: reduced ? 0 : .22 }}><div><span>{product.name}</span><small>{formatMoney(product.priceCents)} · DEMO</small></div><button onClick={event => add(event.currentTarget)}>Añadir al carrito <span aria-hidden="true">＋</span></button></motion.div> : null}</AnimatePresence>
    <QuickAddPanel product={quick?.product ?? product} initialColorId={quick?.color ?? product.colors[0].id} open={!!quick} onClose={() => setQuick(null)} />
  </div>;
}




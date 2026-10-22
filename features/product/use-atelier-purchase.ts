"use client";
import { useState, useRef, useEffect } from "react";
import { useCartStore } from "@/stores/cart-store";
import type { Product } from "@/types/product";
import { launchCartFlight } from "@/features/cart/cart-flight-event";

export function useAtelierPurchase(product: Product) {
  const [colorId, setColorId] = useState(product.colors[0].id);
  const [size, setSize] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const addItem = useCartStore(state => state.addItem);
  const selector = useRef<HTMLFieldSetElement>(null);
  const cta = useRef<HTMLButtonElement>(null);
  const [floating, setFloating] = useState(false);
  const color = product.colors.find(option => option.id === colorId) ?? product.colors[0];
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setFloating(!entry.isIntersecting && entry.boundingClientRect.top < 0), { threshold: 0 });
    if (cta.current) observer.observe(cta.current);
    return () => observer.disconnect();
  }, []);
  function chooseColor(id: string) {
    setColorId(id);
    setMessage("");
    if (!product.variants.some(v => v.colorId === id && v.size === size && v.available)) setSize(null);
  }
  function add(source: HTMLElement) {
    const variant = product.variants.find(v => v.colorId === color.id && v.size === size && v.available);
    if (!variant) {
      setMessage("Elige una talla disponible para tu par.");
      selector.current?.scrollIntoView({ block: "center", behavior: "instant" });
      selector.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
      return;
    }
    const added = addItem(product.id, variant.id);
    setMessage(added ? `${product.name} añadida a tu carrito. ${color.name} · Talla ${size}.` : "No se pudo añadir: límite de 99 pares por variante.");
    if (added) launchCartFlight(source);
  }
  return { color, size, setSize, chooseColor, message, setMessage, selector, cta, floating, add };
}

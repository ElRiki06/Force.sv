"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useCartStore } from "@/stores/cart-store";
import { cartSubtotal, resolveCartItem } from "@/features/cart/cart-domain";
import { formatMoney } from "@/lib/money";
import { demoLocations } from "@/data/order-locations";
import { orderDetailsSchema, type OrderDetails, type OrderConfirmation, type OrderLine } from "./order-schema";
import { submitOrderRequest } from "@/services/orders/order-service";
import "./order.css";
const subscribe = (callback: () => void) => useCartStore.persist.onFinishHydration(callback);
function Summary({ lines, subtotal }: { lines: readonly OrderLine[]; subtotal: number }) {
  return <><ul className="order-lines">{lines.map(line => <li key={line.variantId}><div className="order-photo"><Image src={line.photo} alt={`${line.name}, ${line.color}`} fill sizes="76px" /></div><div><h3>{line.name}</h3><p>{line.category}</p><p>{line.color} · Talla {line.size} · ×{line.quantity}</p><p>{formatMoney(line.unitPriceCents)} / par · DEMO</p><strong>{formatMoney(line.subtotalCents)}</strong></div></li>)}</ul><dl className="order-totals"><div><dt>Subtotal DEMO</dt><dd>{formatMoney(subtotal)}</dd></div><div><dt>Envío</dt><dd>Pendiente de confirmar</dd></div></dl><p className="order-note">El subtotal no es un importe final. No se realizan cobros.</p></>;
}
export function OrderExperience() {
  const hydrated = useSyncExternalStore(subscribe, () => useCartStore.persist.hasHydrated(), () => false);
  const items = useCartStore(s => s.items);
  const setQuantity = useCartStore(s => s.setQuantity);
  const remove = useCartStore(s => s.removeItem);
  const [step, setStep] = useState<"details" | "review" | "done">("details");
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const form = useForm<OrderDetails>({ resolver: zodResolver(orderDetailsSchema), defaultValues: { name: "", email: "", department: "", municipality: "", address: "", notes: "" } });
  const department = useWatch({ control: form.control, name: "department" });
  const lines: OrderLine[] = items.flatMap(item => { const line = resolveCartItem(item); return line ? [{ productId: item.productId, variantId: item.variantId, name: line.product.name, category: line.product.categoryName, color: line.color.name, size: line.variant.size, photo: line.color.photos[0].src, quantity: item.quantity, unitPriceCents: line.product.priceCents, subtotalCents: line.product.priceCents * item.quantity }] : []; });
  function change(next: typeof step) { setStep(next); requestAnimationFrame(() => heading.current?.focus()); }
  async function confirm() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { const result = await submitOrderRequest({ details: form.getValues(), items: [...items] }); setConfirmation(result); form.reset(); change("done"); }
    catch { setError("No se pudo completar la simulación. Revisa los datos y tu selección."); }
    finally { lock.current = false; setBusy(false); }
  }
  if (!hydrated) return <div className="order-page" role="status">Preparando tu selección…</div>;
  if (!lines.length && !confirmation) return <div className="order-page order-empty"><p>Mi selección</p><h1>Todo empieza <i>con un deseo.</i></h1><p>Tu selección está vacía. Encuentra tu próximo par antes de continuar.</p><Link href="/catalogo" prefetch={false} className="order-primary">Explorar colección</Link></div>;
  const fields = [{ key: "name", label: "Nombre", type: "text" }, { key: "email", label: "Correo electrónico", type: "email" }, { key: "address", label: "Dirección", type: "text" }, { key: "notes", label: "Indicaciones de entrega (opcional)", type: "text" }] as const;
  return <div className="order-page"><nav aria-label="Progreso de tu pedido" className="order-progress"><span>01 · Mi selección</span><span aria-current={step !== "done" ? "step" : undefined}>02 · Los detalles</span><span aria-current={step === "done" ? "step" : undefined}>03 · Lista</span></nav><motion.header initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }}><p className="order-eyebrow">FORCÉ / Tu pedido, a tu manera</p><h1 ref={heading} tabIndex={-1}>{step === "done" ? <>Tu selección <i>está lista.</i></> : step === "review" ? <>Cada detalle, <i>a tu manera.</i></> : <>Casi <i>tuyos.</i></>}</h1><svg className="order-stroke" viewBox="0 0 500 65" aria-hidden="true"><motion.path d="M2 50C110-30 145 110 265 30S430 10 498 38" fill="none" stroke="currentColor" initial={{ pathLength: reduced ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : .7 }} /></svg></motion.header>
    <p className="order-disclosure">{step === "done" ? "Solicitud simulada. Este sitio es una demostración y no procesa pedidos reales" : "Este sitio es una demostración y no procesa pedidos reales. Los datos no se envían ni se guardan."}</p>
    {step === "done" && confirmation ? <motion.section className="order-confirmation" initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }}><p>Referencia exclusivamente demostrativa · {confirmation.id}</p><h2>Un pequeño deseo, <i>una selección muy tuya.</i></h2><Summary lines={confirmation.lines} subtotal={confirmation.subtotalCents} /><p>Tu carrito se ha conservado. Puedes seguir perfeccionando tu selección.</p><Link href="/catalogo" prefetch={false} className="order-primary">Seguir explorando</Link></motion.section> : <div className="order-composition"><section className="order-form-area">
    {step === "details" ? <form noValidate autoComplete="off" onSubmit={event => void form.handleSubmit(() => change("review"))(event)}><fieldset><legend><span>01</span> Información de contacto</legend>{fields.slice(0,2).map(field => <label key={field.key} htmlFor={`order-${field.key}`}>{field.label}<input id={`order-${field.key}`} type={field.type} {...form.register(field.key)} aria-invalid={!!form.formState.errors[field.key]} aria-describedby={`error-${field.key}`} /><small id={`error-${field.key}`} role="status">{form.formState.errors[field.key]?.message}</small></label>)}</fieldset><fieldset><legend><span>02</span> Información de entrega</legend><label htmlFor="order-department">Departamento<select id="order-department" {...form.register("department", { onChange: () => form.setValue("municipality", "") })} aria-describedby="error-department" aria-invalid={!!form.formState.errors.department}><option value="">Seleccionar</option>{Object.keys(demoLocations).map(v => <option key={v}>{v}</option>)}</select><small id="error-department">{form.formState.errors.department?.message}</small></label><label htmlFor="order-municipality">Municipio<select id="order-municipality" {...form.register("municipality")} aria-describedby="error-municipality" aria-invalid={!!form.formState.errors.municipality}><option value="">Seleccionar</option>{demoLocations[department]?.map(v => <option key={v}>{v}</option>)}</select><small id="error-municipality">{form.formState.errors.municipality?.message}</small></label>{fields.slice(2).map(field => <label htmlFor={`order-${field.key}`} key={field.key}>{field.label}<input id={`order-${field.key}`} {...form.register(field.key)} aria-describedby={`error-${field.key}`} aria-invalid={!!form.formState.errors[field.key]} /><small id={`error-${field.key}`}>{form.formState.errors[field.key]?.message}</small></label>)}</fieldset><button className="order-primary" type="submit">Revisar mi solicitud <span>↗</span></button></form> : <section className="order-review"><h2>Los detalles de tu pedido</h2><dl>{Object.entries(form.getValues()).map(([key,value]) => <div key={key}><dt>{({ name: "Nombre", email: "Correo electrónico", department: "Departamento", municipality: "Municipio", address: "Dirección", notes: "Indicaciones" })[key]}</dt><dd>{value || "Sin indicaciones"}</dd></div>)}</dl><button className="order-text-button" onClick={() => change("details")}>← Editar datos</button><p>Confirma solo esta simulación local. No se enviará una solicitud a FORCÉ.</p><button className="order-primary" disabled={busy} onClick={confirm}>{busy ? "Preparando simulación…" : "Confirmar simulación"}</button><p role="alert">{error}</p></section>}
    </section><aside className="order-summary"><details open><summary>Mi selección · {formatMoney(cartSubtotal(items))}</summary><Summary lines={lines} subtotal={cartSubtotal(items)} /><div className="order-edit"><h2>Perfecciona tu selección</h2>{lines.map(line => <div key={line.variantId}><label htmlFor={`quantity-${line.variantId}`}>{line.name} · {line.color} · Talla {line.size}</label><input id={`quantity-${line.variantId}`} type="number" min={1} max={99} value={line.quantity} onChange={e => setQuantity(line.variantId, Number(e.target.value))} /><button aria-label={`Eliminar ${line.name}`} onClick={() => { remove(line.variantId); change("details"); }}>Eliminar</button></div>)}</div></details><p className="order-note">Envíos a todo El Salvador. Transferencia bancaria y efectivo observados. Costos, plazos y condiciones pendientes de confirmar.</p></aside></div>}
  </div>;
}




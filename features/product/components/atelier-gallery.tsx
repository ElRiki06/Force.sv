"use client";
import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import type { ProductColor } from "@/types/product";

export function AtelierGallery({ color, name }: { color: ProductColor; name: string }) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState<number[]>([]);
  const [displayed, setDisplayed] = useState(0);
  const requested = useRef(0);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else if (dialog.current?.open) { dialog.current.close(); opener.current?.focus(); }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  function go(next: number) {
    const value = (next + color.photos.length) % color.photos.length;
    requested.current = value;
    if (loaded.includes(value)) setDisplayed(value);
    setIndex(value); setZoom(false);
    rail.current?.scrollTo({ left: value * rail.current.clientWidth, behavior: open || reduced ? "instant" : "smooth" });
  }
  return <section className="atelier-gallery" aria-label={`Fotografías de ${name}`}>
    <div className="atelier-rail" ref={rail} onScroll={event => {
      const element = event.currentTarget;
      if (!open) setIndex(Math.round(element.scrollLeft / element.clientWidth));
    }}>
      {color.photos.map((photo, i) => <button key={photo.src} className="atelier-slide" aria-label={`Ampliar fotografía ${i + 1} de ${name}`} onClick={event => { opener.current = event.currentTarget; requested.current = i; setDisplayed(i); setIndex(i); setOpen(true); }}>
        <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1000px) 52vw, 100vw" loading={i === 0 ? "eager" : "lazy"} />
        <span className="atelier-enlarge" aria-hidden="true">↗</span>
      </button>)}
    </div>
    <div className="atelier-gallery-caption"><i>Un retrato de tu próximo paso</i><span aria-live="polite">{index + 1} / {color.photos.length}</span></div>
    <div className="atelier-thumbnails" role="group" aria-label="Fotografías del producto">
      {color.photos.map((photo, i) => <button key={photo.src} aria-label={`Fotografía ${i + 1}`} aria-pressed={index === i} onClick={() => go(i)}><Image src={photo.src} alt="" fill sizes="64px" /></button>)}
    </div>
    <dialog className="atelier-viewer" ref={dialog} aria-label={`Visor de ${name}`} onCancel={event => { event.preventDefault(); setOpen(false); }} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }} onKeyDown={event => {
      if (event.key === "ArrowRight") go(index + 1);
      if (event.key === "ArrowLeft") go(index - 1);
    }}>
      <div className="atelier-viewer-toolbar"><span>{index + 1} / {color.photos.length}</span><button onClick={() => setZoom(!zoom)} aria-pressed={zoom}>{zoom ? "Reducir" : "Ampliar"}</button><button autoFocus onClick={() => setOpen(false)} aria-label="Cerrar visor">Cerrar ×</button></div>
      <div className={`atelier-zoom-area ${zoom ? "is-zoomed" : ""}`}><div className="atelier-zoom-photo">{color.photos.map((photo, i) => <Image key={photo.src} src={photo.src} alt={i === displayed ? photo.alt : ""} aria-hidden={i !== displayed} fill sizes="90vw" loading={open ? "eager" : "lazy"} style={{ opacity: i === displayed ? 1 : 0, transition: reduced ? "none" : "opacity 180ms ease" }} onLoad={() => { setLoaded(current => current.includes(i) ? current : [...current, i]); if (requested.current === i) setDisplayed(i); }} />)}</div></div>
      <div className="atelier-viewer-navigation"><button onClick={() => go(index - 1)}>← Anterior</button><button onClick={() => go(index + 1)}>Siguiente →</button></div>
    </dialog>
  </section>;
}




"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { ProductPhoto } from "@/types/product";
import "./product-portrait.css";

export function ProductVisual({
  photo,
  sizes,
}: {
  photo: ProductPhoto;
  sizes: string;
}) {
  const [loaded, setLoaded] = useState<string | null>(null);
  const reduced = useReducedMotion();
  return (
    <div className="product-visual">
      <AnimatePresence initial={false}>
        <motion.div
          className="portrait-photo"
          key={photo.src}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.32 }}
        >
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes={sizes}
            loading="lazy"
            onLoad={() => setLoaded(photo.src)}
          />
        </motion.div>
      </AnimatePresence>
      {loaded !== photo.src ? (
        <span className="portrait-loading" aria-hidden="true">
          <svg width="28" height="8" viewBox="0 0 28 8" fill="currentColor"><circle cx="4" cy="4" r="2"/><circle cx="14" cy="4" r="2"/><circle cx="24" cy="4" r="2"/></svg>
        </span>
      ) : null}
    </div>
  );
}

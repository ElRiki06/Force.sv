"use client";

import type { ImageLoaderProps } from "next/image";

// Select prebuilt WebP files; static hosting needs no image optimization server.
export default function editorialImageLoader({
  src,
  width,
}: ImageLoaderProps): string {
  if (
    src.startsWith("/assets/categories/") ||
    src.startsWith("/assets/products/")
  ) {
    return src.replace(
      /-1200\.webp$/,
      `-${width <= 480 ? 480 : width <= 800 ? 800 : 1200}.webp`,
    );
  }
  if (src.startsWith("/assets/editorial/alice-")) {
    const name = src.startsWith("/assets/editorial/alice-clean-")
      ? "alice-clean"
      : "alice";
    return `/assets/editorial/${name}-${width <= 640 ? 640 : width <= 960 ? 960 : 1440}.webp`;
  }
  if (src.startsWith("/assets/editorial/ibizas-")) {
    return `/assets/editorial/ibizas-${width <= 320 ? 320 : 640}.webp`;
  }
  return src;
}

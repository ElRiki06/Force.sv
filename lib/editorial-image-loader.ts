"use client";

import type { ImageLoaderProps } from "next/image";

// Select prebuilt WebP files; static hosting needs no image optimization server.
export default function editorialImageLoader({
  src,
  width,
}: ImageLoaderProps): string {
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

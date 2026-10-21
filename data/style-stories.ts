import type { CategorySlug, StyleStory } from "@/types/style-story";

export const styleStories: Record<
  CategorySlug,
  Omit<StyleStory, "slug" | "name" | "href">
> = {
  "sandalias-planas": {
    composition: "light",
    phrase: "La belleza de ir a tu ritmo.",
    description: "Días sin prisa. Pasos que se sienten tuyos.",
    photo: {
      src: "/assets/categories/ameli-1200.webp",
      alt: "Sandalias planas Amelí doradas, de tiras entrelazadas, en uso junto a una silla de madera.",
    },
  },
  "plataformas-y-cunas": {
    composition: "architecture",
    phrase: "Otra forma de mirar el mundo.",
    description: "Un poco de altura. Toda tu personalidad.",
    photo: {
      src: "/assets/categories/blossom-1200.webp",
      alt: "Plataformas Blossom doradas en uso, en una composición con sofá y una pared de líneas diagonales.",
    },
    detail: {
      src: "/assets/categories/macarena-1200.webp",
      alt: "Detalle de plataformas Macarena con hebillas y suela de textura tejida.",
    },
  },
  tacones: {
    composition: "refined",
    phrase: "Hay pasos que lo dicen todo.",
    description: "Para ese momento. Y todos los demás.",
    photo: {
      src: "/assets/categories/alice-1200.webp",
      alt: "Tacones Alice dorados con hebillas, bajo un pantalón crema frente a una pared cálida.",
    },
  },
};

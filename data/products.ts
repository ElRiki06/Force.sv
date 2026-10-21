import { categories } from "./categories";
import { sizes } from "./sizes";
import type { Product, ProductColor } from "@/types/product";

const photo = (file: string, alt: string) => ({
  src: `/assets/products/${file}-1200.webp`,
  alt,
});
const seeds = [
  {
    id: "martina",
    name: "Martina",
    categorySlug: "sandalias-planas",
    priceCents: 3200,
    description:
      "Un gesto dorado para los días que no necesitan un motivo. Martina deja que las líneas suaves y su hebilla protagonista hablen por ti.",
    colors: [
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          photo(
            "martina-gold",
            "Sandalia Martina dorada, sostenida frente a una prenda de tono tierra.",
          ),
        ],
      },
      {
        id: "brown",
        name: "Café",
        hex: "#965d35",
        photos: [
          photo(
            "martina-brown",
            "Sandalias Martina color café con hebillas, sobre fondo claro.",
          ),
        ],
      },
      {
        id: "black",
        name: "Negro",
        hex: "#35312e",
        photos: [
          photo(
            "martina-black",
            "Sandalias Martina negras con hebillas ovaladas.",
          ),
        ],
      },
    ],
  },
  {
    id: "macarena",
    name: "Macarena",
    categorySlug: "plataformas-y-cunas",
    priceCents: 4800,
    description:
      "Un poco de altura, un aire despreocupado. Las proporciones de Macarena encuentran su lugar entre tardes luminosas y planes que se alargan.",
    colors: [
      {
        id: "rose",
        name: "Rosa",
        hex: "#c8a79c",
        photos: [
          photo(
            "macarena-main",
            "Plataformas Macarena rosa con dos hebillas, en uso junto a una silla.",
          ),
          photo(
            "macarena-detail",
            "Otra vista de las plataformas Macarena rosa y su suela de textura tejida.",
          ),
        ],
      },
    ],
  },
  {
    id: "ameli",
    name: "Amelí",
    categorySlug: "sandalias-planas",
    priceCents: 2900,
    description:
      "La delicadeza también tiene personalidad. Amelí dibuja un pequeño lazo de color para acompañar tu forma de descubrir el día.",
    colors: [
      {
        id: "blue",
        name: "Celeste",
        hex: "#a6c9d6",
        photos: [
          photo(
            "ameli-blue",
            "Sandalias planas Amelí celestes de tiras entrelazadas.",
          ),
          photo(
            "ameli-detail",
            "Detalle frontal de las sandalias Amelí celestes.",
          ),
        ],
      },
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          photo(
            "ameli-gold",
            "Sandalias Amelí doradas en uso junto a una silla.",
          ),
        ],
      },
    ],
  },
  {
    id: "selene",
    name: "Selene",
    categorySlug: "plataformas-y-cunas",
    priceCents: 4200,
    description:
      "Luz, líneas sencillas y una silueta con presencia. Selene invita a cambiar de perspectiva sin perder tu esencia.",
    colors: [
      {
        id: "white",
        name: "Blanco",
        hex: "#f1ece4",
        photos: [
          photo(
            "selene-white",
            "Sandalias Selene blancas con plataforma, en un patio soleado.",
          ),
        ],
      },
      {
        id: "brown",
        name: "Café",
        hex: "#986548",
        photos: [
          photo(
            "selene-brown",
            "Sandalias Selene color café con plataforma en un patio.",
          ),
        ],
      },
    ],
  },
] satisfies {
  id: string;
  name: string;
  categorySlug: Product["categorySlug"];
  priceCents: number;
  description: string;
  colors: ProductColor[];
}[];

// Prices, descriptions and variant availability are authored demonstration data.
// Names and photographs come from the supplied FORCÉ assets; size guide is supplied.
export const products: readonly Product[] = seeds.map((seed) => ({
  ...seed,
  slug: seed.id,
  currency: "USD",
  commercialStatus: "demo",
  categoryName: categories.find(
    (category) => category.slug === seed.categorySlug,
  )!.name,
  variants: seed.colors.flatMap((color) =>
    sizes.map((size) => ({
      id: `${seed.id}-${color.id}-${size.value}`,
      colorId: color.id,
      size: size.value,
      available: !(
        seed.id === "martina" &&
        color.id === "black" &&
        size.value === "8"
      ),
    })),
  ),
}));

import { categories } from "./categories";
import { sizes } from "./sizes";
import { productAttributes } from "./product-attributes";
import type { Product } from "@/types/product";
// Names, colors and source files are taken from the supplied photographs.
// Prices, descriptions, editorial attributes and availability are demonstration data.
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
          {
            src: "/assets/products/martina-gold-1200.webp",
            alt: "Sandalia Martina dorada con hebilla ovalada.",
            sourceFile: "Estilo martina.jpg",
          },
        ],
      },
      {
        id: "brown",
        name: "Café",
        hex: "#965d35",
        photos: [
          {
            src: "/assets/products/martina-brown-1200.webp",
            alt: "Sandalias Martina café vistas de frente.",
            sourceFile: "Estilo martina 1.jpg",
          },
          {
            src: "/assets/products/martina-brown-detail-1200.webp",
            alt: "Otra vista de las sandalias Martina café y sus hebillas.",
            sourceFile: "Estilo martina 2.jpg",
          },
        ],
      },
      {
        id: "black",
        name: "Negro",
        hex: "#35312e",
        photos: [
          {
            src: "/assets/products/martina-black-1200.webp",
            alt: "Sandalias Martina negras con hebillas ovaladas.",
            sourceFile: "Estilo martina 3.jpg",
          },
          {
            src: "/assets/products/martina-black-detail-1200.webp",
            alt: "Vista alternativa de las sandalias Martina negras.",
            sourceFile: "Estilo martina 4.jpg",
          },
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
          {
            src: "/assets/products/macarena-main-1200.webp",
            alt: "Plataformas Macarena rosa con dos hebillas, en uso junto a una silla.",
            sourceFile: "Plataformas Macarena.jpg",
          },
          {
            src: "/assets/products/macarena-detail-1200.webp",
            alt: "Otra vista de las plataformas Macarena y su suela de textura tejida.",
            sourceFile: "Plataformas Macarena 2.jpg",
          },
          {
            src: "/assets/products/macarena-side-1200.webp",
            alt: "Vista lateral de las plataformas Macarena con hebillas.",
            sourceFile: "Plataformas Macarena 1.jpg",
          },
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
          {
            src: "/assets/products/ameli-blue-1200.webp",
            alt: "Sandalias planas Amelí celestes de tiras entrelazadas.",
            sourceFile: "flats estilo Amelí 2.jpg",
          },
          {
            src: "/assets/products/ameli-detail-1200.webp",
            alt: "Detalle frontal de las sandalias Amelí celestes.",
            sourceFile: "flats estilo Amelí 3.jpg",
          },
          {
            src: "/assets/products/ameli-palette-1200.webp",
            alt: "Comparación de los colores celeste y dorado de Amelí.",
            sourceFile: "flats estilo Amelí.jpg",
          },
        ],
      },
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          {
            src: "/assets/products/ameli-gold-1200.webp",
            alt: "Sandalias Amelí doradas en uso; un par celeste aparece al fondo.",
            sourceFile: "flats estilo Amelí 1.jpg",
          },
          {
            src: "/assets/products/ameli-gold-detail-1200.webp",
            alt: "Detalle de las sandalias Amelí doradas en uso.",
            sourceFile: "flats estilo Amelí 4.jpg",
          },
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
          {
            src: "/assets/products/selene-white-1200.webp",
            alt: "Sandalias Selene blancas con plataforma en un patio soleado.",
            sourceFile: "estilo selene 1.jpg",
          },
        ],
      },
      {
        id: "brown",
        name: "Café",
        hex: "#965d35",
        photos: [
          {
            src: "/assets/products/selene-brown-1200.webp",
            alt: "Sandalias Selene café con plataforma en un patio.",
            sourceFile: "estilo selene 2.jpg",
          },
        ],
      },
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          {
            src: "/assets/products/selene-gold-1200.webp",
            alt: "Sandalias Selene doradas con plataforma junto a macetas.",
            sourceFile: "estilo selene.jpg",
          },
        ],
      },
    ],
  },
  {
    id: "alice",
    name: "Alice",
    categorySlug: "tacones",
    priceCents: 5200,
    description:
      "Un paso con presencia. Alice combina tiras luminosas y un tacón ancho para dar carácter a los planes que quieres recordar.",
    colors: [
      {
        id: "beige",
        name: "Beige",
        hex: "#d7c29c",
        photos: [
          {
            src: "/assets/products/alice-main-1200.webp",
            alt: "Tacones Alice beige con tiras y plataforma de textura trenzada.",
            sourceFile: "Estilo Alice.jpg",
          },
          {
            src: "/assets/products/alice-detail-1200.webp",
            alt: "Vista lateral del tacón ancho y las tiras de Alice beige.",
            sourceFile: "Estilo Alice 1.jpg",
          },
        ],
      },
    ],
  },
  {
    id: "halie",
    name: "Halie",
    categorySlug: "sandalias-planas",
    priceCents: 3800,
    description:
      "Tiras que abrazan y un destello que acompaña. Halie lleva la delicadeza de los días especiales a una silueta ligera.",
    colors: [
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          {
            src: "/assets/products/halie-main-1200.webp",
            alt: "Sandalias planas Halie de tiras metálicas que rodean el tobillo.",
            sourceFile: "Estilo Halie.jpg",
          },
        ],
      },
    ],
  },
  {
    id: "ocean",
    name: "Ocean",
    categorySlug: "plataformas-y-cunas",
    priceCents: 4600,
    description:
      "Con el horizonte como inspiración, Ocean reúne tiras sencillas y una cuña con textura para caminar entre planes luminosos.",
    colors: [
      {
        id: "brown",
        name: "Café",
        hex: "#965d35",
        photos: [
          {
            src: "/assets/products/ocean-main-1200.webp",
            alt: "Cuñas Ocean café con pulsera en el tobillo, fotografiadas junto al agua.",
            sourceFile: "estilo ocean.jpg",
          },
        ],
      },
    ],
  },
  {
    id: "teresa",
    name: "Teresa",
    categorySlug: "plataformas-y-cunas",
    priceCents: 5400,
    description:
      "Altura con un brillo delicado. Teresa dibuja líneas cruzadas sobre una cuña protagonista, pensada para una entrada con personalidad.",
    colors: [
      {
        id: "silver",
        name: "Plateado",
        hex: "#bab9b4",
        photos: [
          {
            src: "/assets/products/teresa-main-1200.webp",
            alt: "Cuñas Teresa de tiras plateadas y reflejos tornasolados, en uso sobre escalones.",
            sourceFile: "Estilo Teresa.jpg",
          },
          {
            src: "/assets/products/teresa-detail-1200.webp",
            alt: "Otra vista de las cuñas Teresa y sus tiras cruzadas.",
            sourceFile: "Estilo teresa 1.jpg",
          },
        ],
      },
    ],
  },
  {
    id: "ibizas",
    name: "Ibizas",
    categorySlug: "plataformas-y-cunas",
    priceCents: 4900,
    description:
      "Hebillas con carácter y una plataforma que marca el ritmo. Ibizas encuentra su lugar entre escapadas, tardes abiertas y nuevas historias.",
    colors: [
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          {
            src: "/assets/products/ibizas-main-1200.webp",
            alt: "Plataformas Ibizas doradas con dos hebillas junto a un bolso tejido.",
            sourceFile: "Ibizas.jpg",
          },
          {
            src: "/assets/products/ibizas-gold-detail-1200.webp",
            alt: "Detalle de las hebillas y las tiras doradas de Ibizas.",
            sourceFile: "Ibizas 1.jpg",
          },
        ],
      },
      {
        id: "silver",
        name: "Plateado",
        hex: "#bab9b4",
        photos: [
          {
            src: "/assets/products/ibizas-silver-1200.webp",
            alt: "Plataformas Ibizas plateadas en uso con pantalón de mezclilla.",
            sourceFile: "Ibizas 2.jpg",
          },
        ],
      },
    ],
  },
  {
    id: "blossom",
    name: "Blossom",
    categorySlug: "plataformas-y-cunas",
    priceCents: 4500,
    description:
      "Un destello suave, una forma de florecer. Blossom equilibra tiras cruzadas y una plataforma con textura para acompañar tus propios caminos.",
    colors: [
      {
        id: "gold",
        name: "Dorado",
        hex: "#bda276",
        photos: [
          {
            src: "/assets/products/blossom-main-1200.webp",
            alt: "Plataformas Blossom doradas con tiras cruzadas y pulsera al tobillo.",
            sourceFile: "Plataformas estilo Blossom.jpg",
          },
          {
            src: "/assets/products/blossom-outfit-1200.webp",
            alt: "Vista de conjunto de las plataformas Blossom con un vestido estampado.",
            sourceFile: "Plataformas estilo Blossom 1.jpg",
          },
        ],
      },
    ],
  },
] satisfies Omit<
  Product,
  "slug" | "currency" | "commercialStatus" | "categoryName" | "variants"
>[];
export const products: readonly Product[] = seeds.map((seed) => ({
  ...seed,
  attributes: productAttributes[seed.id],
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

import type { Product } from "@/types/product";
// Editorial demonstration tags, not verified manufacturer specifications.
export const productAttributes: Record<
  string,
  NonNullable<Product["attributes"]>
> = {
  alice: {
    source: "demo",
    occasion: ["Eventos", "Elegante"],
    height: ["Alto"],
    detail: ["Tiras"],
    finish: ["Texturizado"],
  },
  halie: {
    source: "demo",
    occasion: ["Eventos", "Elegante"],
    height: ["Plano"],
    detail: ["Tiras"],
    finish: ["Liso"],
  },
  ocean: {
    source: "demo",
    occasion: ["Vacaciones", "Casual"],
    height: ["Medio"],
    detail: ["Tiras"],
    finish: ["Texturizado"],
  },
  teresa: {
    source: "demo",
    occasion: ["Eventos", "Elegante"],
    height: ["Alto"],
    detail: ["Tiras"],
    finish: ["Texturizado"],
  },
  ibizas: {
    source: "demo",
    occasion: ["Vacaciones", "Casual"],
    height: ["Medio"],
    detail: ["Hebillas", "Tiras"],
    finish: ["Texturizado"],
  },
  blossom: {
    source: "demo",
    occasion: ["Vacaciones", "Elegante"],
    height: ["Medio"],
    detail: ["Tiras"],
    finish: ["Texturizado"],
  },
  martina: {
    source: "demo",
    occasion: ["Diario", "Casual"],
    height: ["Plano"],
    detail: ["Hebillas", "Tiras"],
    finish: ["Liso"],
  },
  macarena: {
    source: "demo",
    occasion: ["Vacaciones", "Casual"],
    height: ["Alto"],
    detail: ["Hebillas", "Tiras"],
    finish: ["Texturizado"],
  },
  ameli: {
    source: "demo",
    occasion: ["Diario", "Elegante"],
    height: ["Plano"],
    detail: ["Tiras", "Entrelazados"],
    finish: ["Liso"],
  },
  selene: {
    source: "demo",
    occasion: ["Vacaciones", "Eventos"],
    height: ["Medio"],
    detail: ["Tiras"],
    finish: ["Liso"],
  },
};

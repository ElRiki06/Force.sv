import type { Metadata } from "next";
import { OrderExperience } from "@/features/order/order-experience";
export const metadata: Metadata = { title: "Tu pedido, a tu manera" };
export default function OrderPage() { return <main id="contenido"><OrderExperience /></main>; }

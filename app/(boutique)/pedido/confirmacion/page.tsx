import { Suspense } from "react";
import { OrdersPage } from "@/features/customer/account";
export default function Page(){return <Suspense fallback={<main id="contenido">Preparando tu espacio…</main>}><OrdersPage confirmation/></Suspense>;}

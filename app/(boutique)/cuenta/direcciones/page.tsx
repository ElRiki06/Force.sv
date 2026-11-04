import { Suspense } from "react";
import { AddressesPage } from "@/features/customer/account";
export default function Page(){return <Suspense fallback={<main id="contenido">Preparando tu espacio…</main>}><AddressesPage/></Suspense>;}

import { Suspense } from "react";
import { AccountPage } from "@/features/customer/account";
export default function Page(){return <Suspense fallback={<main id="contenido">Preparando tu espacio…</main>}><AccountPage/></Suspense>;}

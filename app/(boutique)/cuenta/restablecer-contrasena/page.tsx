import { Suspense } from "react";
import { AuthPage } from "@/features/customer/auth-pages";
export default function Page(){return <Suspense fallback={<main id="contenido">Preparando tu cuenta…</main>}><AuthPage mode="restablecer-contrasena"/></Suspense>;}

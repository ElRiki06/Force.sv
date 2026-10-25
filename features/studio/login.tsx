"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useStudioAuth } from "./auth-provider";
import {
  SoulLine,
  StudioButton,
  StudioField,
  StudioNotice,
  StudioReveal,
} from "./ui";

const loginSchema = z.object({
  email: z
    .email("Escribe un correo válido.")
    .max(254, "El correo es demasiado largo."),
  password: z
    .string()
    .min(1, "Escribe tu contraseña.")
    .max(1024, "La contraseña es demasiado larga."),
});
type LoginValues = z.infer<typeof loginSchema>;

export function StudioLogin() {
  const { state, signIn } = useStudioAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });
  const configured = state.status !== "unconfigured";
  return (
    <main id="contenido" className="studio-login">
      <aside
        className="studio-login-story"
        aria-label="Bienvenida a FORCÉ Studio"
      >
        <Link href="/" className="studio-logo" aria-label="Volver a FORCÉ">
          <Image
            src="/assets/brand/force-logo.webp"
            alt="FORCÉ"
            width={350}
            height={172}
            priority
            unoptimized
          />
        </Link>
        <div className="studio-story-copy">
          <span className="studio-eyebrow">El universo privado de FORCÉ</span>
          <p>
            El espacio
            <br />
            detrás de
            <br />
            <em>cada paso.</em>
          </p>
          <span className="studio-story-caption">
            Cuidar los detalles también es parte del camino.
          </span>
        </div>
        <SoulLine />
        <span className="studio-story-signature">Pasos del alma</span>
      </aside>
      <StudioReveal className="studio-login-side">
        <div className="studio-login-top">
          <span>
            FORCÉ <i>Studio</i>
          </span>
          <span className="studio-lock" aria-label="Espacio privado">
            ↗ Acceso privado
          </span>
        </div>
        <div className="studio-login-form">
          <span className="studio-eyebrow">Bienvenida a tu espacio</span>
          <h1>
            Todo empieza
            <br />
            con un <em>detalle.</em>
          </h1>
          <p>Entra al Studio para acompañar los próximos pasos de FORCÉ.</p>
          {state.status === "expired" && (
            <StudioNotice role="alert">
              Tu sesión venció. Inicia sesión de nuevo para continuar.
            </StudioNotice>
          )}
          {!configured && (
            <StudioNotice>
              El acceso está pendiente de configuración. Contacta a la persona
              responsable del Studio.
            </StudioNotice>
          )}
          <form
            noValidate
            onSubmit={handleSubmit(async ({ email, password }) => {
              setError(null);
              const message = await signIn(email.trim(), password);
              resetField("password");
              setError(message);
            })}
          >
            <StudioField
              id="studio-email"
              label="Correo electrónico"
              type="email"
              autoComplete="username"
              spellCheck={false}
              {...register("email")}
              error={errors.email?.message}
            />
            <div className="studio-password">
              <StudioField
                id="studio-password"
                label="Contraseña"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                {...register("password")}
                error={errors.password?.message}
              />
              <button
                className="studio-password-toggle"
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>
            {error && <StudioNotice role="alert">{error}</StudioNotice>}
            <StudioButton disabled={isSubmitting || !configured} type="submit">
              {isSubmitting ? "Abriendo tu espacio…" : "Entrar al Studio"}
              <span aria-hidden="true">↗</span>
            </StudioButton>
          </form>
          <p className="studio-login-footnote">
            Un espacio reservado para el equipo de FORCÉ.
            <br />
            ¿Necesitas acceso? Contacta a la administradora de la marca.
          </p>
        </div>
        <div className="studio-login-bottom">
          <Link href="/">← Volver a la boutique</Link>
          <span>Hecho con intención.</span>
        </div>
      </StudioReveal>
    </main>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStudioAuth } from "./auth-provider";
import { StudioLogin } from "./login";
import { StudioDataProvider } from "./data-context";
import {
  SoulLine,
  StudioButton,
  StudioNotice,
  StudioReveal,
  StudioSkeleton,
} from "./ui";

export function StudioGate({ children }: { children: React.ReactNode }) {
  const { state, signOut, retry } = useStudioAuth();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (state.status === "denied" || state.status === "unavailable")
      heading.current?.focus();
  }, [state.status]);
  if (state.status === "restoring" || state.status === "checking")
    return (
      <main id="contenido" className="studio-gate">
        <StudioSkeleton />
      </main>
    );
  if (state.status === "denied" || state.status === "unavailable")
    return (
      <main id="contenido" className="studio-gate">
        <StudioReveal className="studio-gate-card">
          <span className="studio-eyebrow">FORCÉ Studio · Espacio privado</span>
          <h1 ref={heading} tabIndex={-1}>
            {state.status === "denied" ? (
              <>
                Este espacio
                <br />
                es <em>reservado.</em>
              </>
            ) : (
              <>
                Retomemos
                <br />
                <em>la conexión.</em>
              </>
            )}
          </h1>
          <StudioNotice role="alert">
            {state.status === "denied"
              ? "Tu sesión es válida, pero esta cuenta no tiene autorización administrativa. Solicita acceso a la administradora de FORCÉ."
              : "No pudimos verificar tu acceso con el servicio. Revisa tu conexión y vuelve a intentar. Tu información permanece protegida."}
          </StudioNotice>
          <div className="studio-gate-actions">
            {state.status === "unavailable" && (
              <StudioButton onClick={retry}>Volver a intentar</StudioButton>
            )}
            <StudioButton onClick={() => void signOut()}>
              Cerrar sesión
            </StudioButton>
            <Link href="/">Volver a la boutique ↗</Link>
          </div>
          <SoulLine />
        </StudioReveal>
      </main>
    );
  if (state.status !== "authorized") return <StudioLogin />;
  return (
    <StudioDataProvider key={state.identity.user_id}>
      <StudioShell>{children}</StudioShell>
    </StudioDataProvider>
  );
}

const links = [
  { href: "/admin/dashboard", label: "Vista general", number: "01" },
  { href: "/admin/pedidos", label: "Pedidos", number: "02" },
];
function StudioNav({ pathname }: { pathname: string }) {
  return (
    <nav className="studio-navigation" aria-label="Navegación del Studio">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={
            pathname.replace(/\/$/, "") === link.href ? "page" : undefined
          }
        >
          <span aria-hidden="true">{link.number}</span>
          {link.label}
          <span aria-hidden="true">↗</span>
        </Link>
      ))}
    </nav>
  );
}
function StudioShell({ children }: { children: React.ReactNode }) {
  const { state, signOut } = useStudioAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const account = useRef<HTMLDivElement>(null);
  const accountButton = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLElement>(null);
  useEffect(() => {
    content.current?.focus();
  }, [pathname]);
  useEffect(() => {
    if (!accountOpen) return;
    const outside = (event: PointerEvent) => {
      if (!account.current?.contains(event.target as Node))
        setAccountOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
        accountButton.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [accountOpen]);
  if (state.status !== "authorized") return null;
  return (
    <div className="studio-shell">
      <aside className="studio-sidebar" aria-label="Navegación y marca">
        <Link className="studio-sidebar-brand" href="/admin/dashboard">
          <span className="studio-brand-medallion">
            <Image
              src="/assets/brand/force-logo.webp"
              alt="FORCÉ"
              width={350}
              height={172}
              unoptimized
            />
          </span>
          <span>
            Studio<i>El espacio detrás de cada paso</i>
          </span>
        </Link>
        <span className="studio-eyebrow studio-nav-label">
          Tu espacio de trabajo
        </span>
        <StudioNav pathname={pathname} />
        <div className="studio-sidebar-note">
          <SoulLine />
          <p>
            Los pequeños detalles
            <br />
            hacen grandes <em>caminos.</em>
          </p>
          <Link href="/">Visitar la boutique ↗</Link>
        </div>
        <span className="studio-sidebar-foot">FORCÉ · Pasos del alma</span>
      </aside>
      <div className="studio-workspace">
        <header className="studio-topbar">
          <Link href="/admin/dashboard" className="studio-mobile-brand">
            FORCÉ <i>Studio</i>
          </Link>
          <span className="studio-topbar-caption">
            El espacio detrás de cada paso
          </span>
          <div
            ref={account}
            className="studio-account"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setAccountOpen(false);
            }}
          >
            <button
              ref={accountButton}
              className="studio-account-button"
              aria-expanded={accountOpen}
              aria-controls="studio-account-panel"
              onClick={() => setAccountOpen(!accountOpen)}
            >
              <span className="studio-avatar" aria-hidden="true">
                F
              </span>
              <span>Mi cuenta</span>
              <span aria-hidden="true">⌄</span>
            </button>
            {accountOpen && (
              <div className="studio-account-panel" id="studio-account-panel">
                <span className="studio-eyebrow">
                  Administración autorizada
                </span>
                <p>{state.email}</p>
                <StudioButton
                  disabled={loggingOut}
                  onClick={async () => {
                    setLoggingOut(true);
                    await signOut();
                    router.replace("/admin");
                  }}
                >
                  Cerrar sesión
                </StudioButton>
              </div>
            )}
          </div>
        </header>
        <main
          ref={content}
          tabIndex={-1}
          id="contenido"
          className="studio-content"
        >
          {children}
        </main>
        <footer className="studio-workspace-footer">
          <span>FORCÉ Studio</span>
          <span>Con intención, en cada detalle.</span>
        </footer>
      </div>
      <div className="studio-mobile-nav">
        <StudioNav pathname={pathname} />
      </div>
    </div>
  );
}
export function StudioEntry() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/dashboard");
  }, [router]);
  return <StudioSkeleton />;
}

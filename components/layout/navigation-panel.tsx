import Link from "next/link";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { navigationLinks } from "@/lib/navigation";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth/session";
import { safeReturn } from "@/features/customer/contracts";

export function NavigationPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useSession();
  return (
    <AnimatedPanel
      id="force-menu"
      open={open}
      onClose={onClose}
      title="Explora FORCÉ"
      placement="menu"
    >
      <nav className="menu-links" aria-label="Explora la boutique">
        {navigationLinks.map(({ label, href }) => (
          <Link
            key={href}
            href={href}
            prefetch={false}
            onClick={onClose}
            aria-current={
              pathname.replace(/\/$/, "") === href.replace(/\/$/, "")
                ? "page"
                : undefined
            }
          >
            <span>{label}</span>
            <span className="menu-link-dot" aria-hidden="true" />
          </Link>
        ))}
      </nav>
      <Link className="customer-menu-link" href={auth.session ? "/cuenta/" : `/cuenta/ingresar/?next=${encodeURIComponent(safeReturn(pathname))}`} onClick={onClose}
        onNavigate={event => {
          if (auth.session) return;
          event.preventDefault();
          const origin = safeReturn(`${window.location.pathname}${window.location.search}${window.location.hash}`);
          router.push(`/cuenta/ingresar/?next=${encodeURIComponent(origin)}`);
        }}>
        {auth.status === "restoring" ? "Mi cuenta" : auth.session ? "Mi cuenta FORCÉ" : "Ingresar / Crear mi cuenta"}
      </Link>
      <p className="panel-signature">A tu ritmo. A tu manera.</p>
    </AnimatedPanel>
  );
}

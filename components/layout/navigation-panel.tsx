import Link from "next/link";
import { AnimatedPanel } from "@/components/ui/animated-panel";
import { navigationLinks } from "@/lib/navigation";
import { usePathname } from "next/navigation";

export function NavigationPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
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
      <p className="panel-signature">A tu ritmo. A tu manera.</p>
    </AnimatedPanel>
  );
}

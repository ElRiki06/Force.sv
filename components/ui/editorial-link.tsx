import Link from "next/link";
import type { ReactNode } from "react";

export function EditorialLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="editorial-link group inline-flex items-center justify-between gap-8"
    >
      <span>{children}</span>
      <span className="cta-arrow" aria-hidden="true">
        <svg viewBox="0 0 32 20" fill="none">
          <path d="M1 10h28M21 2l8 8-8 8" />
        </svg>
      </span>
    </Link>
  );
}

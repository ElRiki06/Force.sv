import type { Metadata } from "next";
import { StudioAuthProvider } from "@/features/studio/auth-provider";
import { StudioGate } from "@/features/studio/shell";
import "@/features/studio/studio.css";
import "@/features/studio/operations.css";
import "@/features/studio/atelier.css";

export const metadata: Metadata = {
  title: "Studio — Espacio privado",
  robots: { index: false, follow: false },
};
export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="force-studio">
      <StudioAuthProvider>
        <StudioGate>{children}</StudioGate>
      </StudioAuthProvider>
    </div>
  );
}

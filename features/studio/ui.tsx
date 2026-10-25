"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ButtonHTMLAttributes, InputHTMLAttributes } from "react";

export function StudioButton({
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={`studio-button ${className}`} {...props} />;
}
export function StudioField({
  label,
  error,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
}) {
  return (
    <div className="studio-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <span id={`${id}-error`} className="studio-field-error">
          {error}
        </span>
      )}
    </div>
  );
}
export function StudioNotice({
  children,
  role = "status",
}: {
  children: React.ReactNode;
  role?: "alert" | "status";
}) {
  return (
    <div className="studio-notice" role={role}>
      {children}
    </div>
  );
}
export function StudioBadge({ children }: { children: React.ReactNode }) {
  return <span className="studio-badge">{children}</span>;
}
export function StudioSkeleton() {
  return (
    <div className="studio-loading" role="status" aria-live="polite">
      <span className="studio-eyebrow">FORCÉ Studio</span>
      <div className="studio-skeleton" aria-hidden="true" />
      <p>Preparando tu espacio…</p>
    </div>
  );
}
export function StudioReveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduced ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0 : 0.35 }}
    >
      {children}
    </motion.div>
  );
}
export function SoulLine({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`studio-soul-line ${className}`}
      viewBox="0 0 500 340"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M-30 270C145 338 318 82 197 81C56 80 161 310 335 212C452 147 479 50 533 18"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}

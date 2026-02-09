'use client';

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-[var(--color-base-shadowInkSoft)]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative z-10 w-full max-w-lg",
          "mx-[var(--space-base-lg)]",
          "rounded-[var(--radius-base-xl)]",
          "border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)]",
          "bg-[var(--color-semantic-surface)]",
          "shadow-[var(--shadow-semantic-cardSoft)]",
          "p-[var(--space-base-lg)]",
          className,
        )}
      >
        {title && (
          <h2 className="mb-[var(--space-base-md)] text-lg font-heading text-[var(--color-semantic-text)]">
            {title}
          </h2>
        )}
        <div className="font-body text-sm text-[var(--color-semantic-text)]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}


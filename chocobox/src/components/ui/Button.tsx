'use client';

import * as React from "react";
import { cn } from "@/lib/cn";

type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-semantic-brand)] text-[var(--color-base-cream)] hover:bg-[var(--color-semantic-brandStrong)]",
  secondary:
    "bg-[var(--color-semantic-surfaceAlt)] text-[var(--color-semantic-text)] hover:bg-[var(--color-semantic-surface)]",
  ghost:
    "bg-[color:transparent] text-[var(--color-semantic-text)] hover:bg-[var(--color-semantic-surfaceAlt)]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center gap-2",
          "px-[var(--space-base-lg)] py-[var(--space-base-sm)]",
          "rounded-[var(--radius-base-pill)]",
          "border-[var(--border-base-thick)] border-[color:var(--color-semantic-outline)]",
          "shadow-[var(--shadow-semantic-card)] active:shadow-[var(--shadow-semantic-cardSoft)]",
          "transition-transform transition-shadow duration-150 active:translate-y-[2px]",
          "font-heading text-sm",
          variantClasses[variant],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";


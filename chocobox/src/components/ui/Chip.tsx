import * as React from "react";
import { cn } from "@/lib/cn";

export type ChipProps = React.HTMLAttributes<HTMLSpanElement>;

export function Chip({ className, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center",
        "px-[var(--space-base-sm)] py-[var(--space-base-xs)]",
        "rounded-[var(--radius-base-pill)]",
        "border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)]",
        "bg-[var(--color-semantic-surfaceAlt)]",
        "text-[var(--color-semantic-textMuted)] text-xs font-body",
        className,
      )}
      {...props}
    />
  );
}


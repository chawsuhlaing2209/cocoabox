import * as React from "react";
import { cn } from "@/lib/cn";

export type CardProps = React.HTMLAttributes<HTMLDivElement>;

export function Card({ className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "bg-[var(--color-semantic-surface)]",
        "rounded-[var(--radius-base-xl)]",
        "border-[var(--border-base-thick)] border-[color:var(--color-semantic-outline)]",
        "shadow-[var(--shadow-semantic-card)]",
        "p-[var(--space-base-lg)]",
        className,
      )}
      {...props}
    />
  );
}


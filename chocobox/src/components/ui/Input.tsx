import * as React from "react";
import { cn } from "@/lib/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "w-full",
          "rounded-[var(--radius-base-md)]",
          "border-[var(--border-base-thin)] border-[color:var(--color-semantic-outline)]",
          "bg-[var(--color-semantic-surface)]",
          "px-[var(--space-base-md)] py-[var(--space-base-sm)]",
          "text-[var(--color-semantic-text)] placeholder:text-[var(--color-semantic-textMuted)]",
          "outline-none",
          "focus:shadow-[var(--shadow-semantic-focus)] focus:border-[color:var(--color-semantic-brand)]",
          "transition-shadow transition-border duration-150",
          "font-body text-sm",
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";


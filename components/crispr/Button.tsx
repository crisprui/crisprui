"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "./utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a subtle spinner, disables interaction, and marks aria-busy. */
  pending?: boolean;
  /** Optional text displayed while `pending` is true. */
  pendingLabel?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-[var(--cr-accent)] text-[var(--cr-accent-on)] shadow-[var(--cr-shadow-sm)] hover:bg-[var(--cr-accent-hover)]",
  secondary:
    "border border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text)] hover:border-[var(--cr-border-strong)] hover:bg-[var(--cr-hover)]",
  outline:
    "border border-[var(--cr-border-strong)] bg-transparent text-[var(--cr-text)] hover:bg-[var(--cr-hover)]",
  ghost:
    "border border-transparent bg-transparent text-[var(--cr-text-2)] hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)]",
  danger:
    "border border-transparent bg-[var(--cr-danger)] text-white shadow-[var(--cr-shadow-sm)] hover:brightness-95",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-7 gap-1.5 px-2.5 text-xs",
  md: "h-8 gap-1.5 px-3 text-[13px]",
  lg: "h-9 gap-2 px-4 text-sm",
  icon: "size-8 shrink-0 p-0",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    pending = false,
    pendingLabel,
    disabled,
    type = "button",
    className,
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      data-pending={pending ? "" : undefined}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[var(--cr-radius-md)] font-medium whitespace-nowrap transition-colors duration-[var(--cr-duration-fast)] select-none focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--cr-surface)] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...rest}
    >
      {pending ? <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
});

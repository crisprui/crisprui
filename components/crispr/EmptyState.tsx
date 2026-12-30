import type { ReactNode } from "react";
import { cn } from "./utils";

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  size?: "sm" | "md";
  titleAs?: "p" | "h1" | "h2" | "h3";
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  size = "md",
  titleAs: Title = "p",
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-[var(--cr-radius-lg)] border border-dashed border-[var(--cr-border-strong)] bg-[var(--cr-surface-2)]/40 text-center",
        size === "sm" ? "px-4 py-6" : "px-6 py-10",
        className,
      )}
    >
      {icon ? (
        <div
          aria-hidden="true"
          className={cn(
            "mb-3 flex items-center justify-center rounded-[var(--cr-radius-lg)] border border-[var(--cr-border)] bg-[var(--cr-surface)] text-[var(--cr-text-2)] shadow-[var(--cr-shadow-sm)]",
            size === "sm" ? "size-9" : "size-11",
          )}
        >
          {icon}
        </div>
      ) : null}
      <Title
        className={cn(
          "m-0 font-semibold tracking-[-0.01em] text-[var(--cr-text)]",
          size === "sm" ? "text-[13px]" : "text-sm",
        )}
      >
        {title}
      </Title>
      {description ? (
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--cr-text-2)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4 flex items-center gap-2">{action}</div> : null}
    </div>
  );
}

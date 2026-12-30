"use client";

import { useState, type ReactNode } from "react";
import {
  CircleAlert,
  CircleCheck,
  Info,
  Sparkles,
  TriangleAlert,
  X,
} from "lucide-react";
import { cn } from "./utils";

export type BannerAlertTone = "info" | "success" | "warning" | "danger" | "accent";

export interface BannerAlertProps {
  tone?: BannerAlertTone;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  dismissible?: boolean;
  onDismiss?: () => void;
  compact?: boolean;
  children?: ReactNode;
  className?: string;
}

const TONE_META: Record<
  BannerAlertTone,
  {
    container: string;
    stripe: string;
    icon: string;
    Icon: typeof Info;
    role: "alert" | "status";
  }
> = {
  info: {
    container: "border-[var(--cr-info)]/30 bg-[var(--cr-info-bg)]/80",
    stripe: "bg-[var(--cr-info)]",
    icon: "text-[var(--cr-info)]",
    Icon: Info,
    role: "status",
  },
  success: {
    container: "border-[var(--cr-success)]/30 bg-[var(--cr-success-bg)]/80",
    stripe: "bg-[var(--cr-success)]",
    icon: "text-[var(--cr-success)]",
    Icon: CircleCheck,
    role: "status",
  },
  warning: {
    container: "border-[var(--cr-warning)]/35 bg-[var(--cr-warning-bg)]/80",
    stripe: "bg-[var(--cr-warning)]",
    icon: "text-[var(--cr-warning)]",
    Icon: TriangleAlert,
    role: "alert",
  },
  danger: {
    container: "border-[var(--cr-danger)]/35 bg-[var(--cr-danger-bg)]/85",
    stripe: "bg-[var(--cr-danger)]",
    icon: "text-[var(--cr-danger)]",
    Icon: CircleAlert,
    role: "alert",
  },
  accent: {
    container: "border-[var(--cr-accent)]/30 bg-[var(--cr-accent-soft)]/70",
    stripe: "bg-[var(--cr-accent)]",
    icon: "text-[var(--cr-accent)]",
    Icon: Sparkles,
    role: "status",
  },
};

/**
 * Hairline contextual alert banner supporting info, success, warning, danger,
 * and accent tones with accessible icon semantics, inline action, and dismiss.
 */
export function BannerAlert({
  tone = "info",
  title,
  description,
  icon,
  action,
  dismissible = false,
  onDismiss,
  compact = false,
  children,
  className,
}: BannerAlertProps) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  const meta = TONE_META[tone];
  const DefaultIcon = meta.Icon;

  const handleDismiss = () => {
    setDismissed(true);
    onDismiss?.();
  };

  return (
    <div
      role={meta.role}
      className={cn(
        "relative flex items-start justify-between gap-3 overflow-hidden rounded-[var(--cr-radius-md)] border text-[var(--cr-text)]",
        meta.container,
        compact ? "px-3 py-2 pl-3.5 text-[11px]" : "px-3.5 py-2.5 pl-4 text-xs",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 left-0 w-[3px]", meta.stripe)}
      />

      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <span className={cn("mt-0.5 shrink-0", meta.icon)} aria-hidden="true">
          {icon ?? <DefaultIcon className={compact ? "size-3.5" : "size-4"} />}
        </span>

        <div className="min-w-0 flex-1">
          {title ? (
            <p className="m-0 font-semibold leading-snug text-[var(--cr-text)]">
              {title}
            </p>
          ) : null}
          {description ? (
            <p
              className={cn(
                "m-0 leading-relaxed text-[var(--cr-text-2)]",
                title && "mt-0.5",
              )}
            >
              {description}
            </p>
          ) : null}
          {children ? (
            <div className={title || description ? "mt-1.5" : undefined}>
              {children}
            </div>
          ) : null}
        </div>
      </div>

      {action || dismissible ? (
        <div className="flex shrink-0 items-center gap-1.5">
          {action}
          {dismissible ? (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss alert"
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[var(--cr-radius-sm)] text-[var(--cr-text-3)] transition-colors hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./utils";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";
export type BadgeSize = "sm" | "md";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  size?: BadgeSize;
  /** Optional leading status indicator dot. */
  dot?: boolean;
  children: ReactNode;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    "border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text-2)]",
  accent:
    "border-[var(--cr-accent)]/25 bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]",
  success:
    "border-[var(--cr-success)]/25 bg-[var(--cr-success-bg)] text-[var(--cr-success)]",
  warning:
    "border-[var(--cr-warning)]/25 bg-[var(--cr-warning-bg)] text-[var(--cr-warning)]",
  danger:
    "border-[var(--cr-danger)]/25 bg-[var(--cr-danger-bg)] text-[var(--cr-danger)]",
  info:
    "border-[var(--cr-info)]/25 bg-[var(--cr-info-bg)] text-[var(--cr-info)]",
};

const dotClasses: Record<BadgeTone, string> = {
  neutral: "bg-[var(--cr-text-3)]",
  accent: "bg-[var(--cr-accent)]",
  success: "bg-[var(--cr-success)]",
  warning: "bg-[var(--cr-warning)]",
  danger: "bg-[var(--cr-danger)]",
  info: "bg-[var(--cr-info)]",
};

const sizeClasses: Record<BadgeSize, string> = {
  sm: "px-1.5 py-0.5 text-[11px] leading-tight gap-1",
  md: "px-2 py-0.5 text-xs leading-tight gap-1.5",
};

export function Badge({
  tone = "neutral",
  size = "md",
  dot = false,
  className,
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-[var(--cr-radius-full)] border font-medium whitespace-nowrap",
        toneClasses[tone],
        sizeClasses[size],
        className,
      )}
      {...rest}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", dotClasses[tone])}
        />
      ) : null}
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, BadgeTone> = {
  ok: "success",
  active: "success",
  approved: "success",
  completed: "success",
  verified: "success",
  paid: "success",
  signed: "success",
  healthy: "success",
  running: "accent",
  streaming: "accent",
  due: "warning",
  pending: "warning",
  review: "warning",
  gated: "warning",
  waiting: "warning",
  paused: "warning",
  draft: "neutral",
  idle: "neutral",
  queued: "info",
  scheduled: "info",
  overdue: "danger",
  failed: "danger",
  rejected: "danger",
  halted: "danger",
  blocked: "danger",
  critical: "danger",
  error: "danger",
};

/** Converts snake_case or kebab-case operational statuses into sentence case. */
export function statusLabel(status: string): string {
  const words = status.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!words) return words;
  return words[0]!.toLocaleUpperCase() + words.slice(1);
}

export interface StatusPillProps {
  status: string;
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
  className?: string;
}

export function StatusPill({
  status,
  tone,
  size = "sm",
  dot = true,
  className,
}: StatusPillProps) {
  const resolvedTone = tone ?? STATUS_TONE[status.toLowerCase()] ?? "neutral";
  return (
    <Badge tone={resolvedTone} size={size} dot={dot} className={className}>
      {statusLabel(status)}
    </Badge>
  );
}

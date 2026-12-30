import { Eye, MessageSquareText, ShieldAlert, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./utils";

export type AutonomyLevel = "observe" | "advise" | "gate" | "auto";

export interface AutonomyBadgeProps {
  level: AutonomyLevel;
  size?: "sm" | "md";
  /** Show the concise policy description inline beside the badge. */
  showDescription?: boolean;
  labelOverride?: string;
  className?: string;
}

interface LevelMeta {
  label: string;
  description: string;
  icon: ReactNode;
  classes: string;
  dot: string;
}

const LEVEL_META: Record<AutonomyLevel, LevelMeta> = {
  observe: {
    label: "Observe",
    description: "Read-only telemetry. No recommendations or state mutations.",
    icon: <Eye className="size-3 shrink-0" aria-hidden="true" />,
    classes:
      "border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text-2)]",
    dot: "bg-[var(--cr-text-3)]",
  },
  advise: {
    label: "Advise",
    description: "Drafts recommendations and plans for human execution.",
    icon: <MessageSquareText className="size-3 shrink-0" aria-hidden="true" />,
    classes:
      "border-[var(--cr-info)]/25 bg-[var(--cr-info-bg)] text-[var(--cr-info)]",
    dot: "bg-[var(--cr-info)]",
  },
  gate: {
    label: "Gate",
    description: "Stages mutations behind mandatory human approval before commit.",
    icon: <ShieldAlert className="size-3 shrink-0" aria-hidden="true" />,
    classes:
      "border-[var(--cr-warning)]/25 bg-[var(--cr-warning-bg)] text-[var(--cr-warning)]",
    dot: "bg-[var(--cr-warning)]",
  },
  auto: {
    label: "Auto",
    description: "Executes autonomously within scoped policy and budget guardrails.",
    icon: <Zap className="size-3 shrink-0" aria-hidden="true" />,
    classes:
      "border-[var(--cr-accent)]/30 bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]",
    dot: "bg-[var(--cr-accent)]",
  },
};

export function AutonomyBadge({
  level,
  size = "md",
  showDescription = false,
  labelOverride,
  className,
}: AutonomyBadgeProps) {
  const meta = LEVEL_META[level];
  const label = labelOverride ?? meta.label;

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        tabIndex={0}
        title={`${label}: ${meta.description}`}
        aria-label={`Autonomy level ${label}. ${meta.description}`}
        className={cn(
          "group relative inline-flex shrink-0 cursor-help items-center rounded-[var(--cr-radius-full)] border font-medium whitespace-nowrap focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none",
          size === "sm" ? "gap-1 px-1.5 py-0.5 text-[11px]" : "gap-1.5 px-2 py-0.5 text-xs",
          meta.classes,
        )}
      >
        <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", meta.dot)} />
        {meta.icon}
        <span>{label}</span>
        <span
          role="tooltip"
          className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 hidden w-56 -translate-x-1/2 rounded-[var(--cr-radius-md)] border border-white/10 bg-[#0f172a] px-2.5 py-1.5 text-left text-[11px] leading-snug font-normal whitespace-normal text-slate-100 shadow-[var(--cr-shadow-md)] group-hover:block group-focus-visible:block"
        >
          <strong className="block font-semibold text-white">{label} mode</strong>
          <span className="text-slate-300">{meta.description}</span>
        </span>
      </span>
      {showDescription ? (
        <span className="text-xs text-[var(--cr-text-2)]">{meta.description}</span>
      ) : null}
    </span>
  );
}

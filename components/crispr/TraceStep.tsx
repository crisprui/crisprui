"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  CircleAlert,
  CircleCheck,
  Clock,
  Copy,
  Cpu,
  Loader2,
  SkipForward,
  TriangleAlert,
} from "lucide-react";
import { cn } from "./utils";

export type TraceStepStatus =
  | "pending"
  | "running"
  | "success"
  | "warning"
  | "error"
  | "skipped";

export interface TraceStepProps {
  title: string;
  /** Short category tag such as "tool", "reason", "policy", or "output". */
  kind?: string;
  status: TraceStepStatus;
  durationMs?: number;
  tokens?: number;
  timestamp?: string;
  summary?: string;
  /** Structured payload or raw text rendered inside the expandable panel. */
  payload?: unknown;
  /** Hide the vertical connector below this step node. */
  isLast?: boolean;
  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  children?: ReactNode;
  className?: string;
}

const STATUS_META: Record<
  TraceStepStatus,
  {
    node: string;
    icon: typeof CircleCheck;
    spin?: boolean;
    label: string;
  }
> = {
  pending: {
    node: "border-[var(--cr-border-strong)] bg-[var(--cr-surface)] text-[var(--cr-text-3)]",
    icon: Circle,
    label: "Pending",
  },
  running: {
    node: "border-[var(--cr-accent)] bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]",
    icon: Loader2,
    spin: true,
    label: "Running",
  },
  success: {
    node: "border-[var(--cr-success)]/45 bg-[var(--cr-success-bg)] text-[var(--cr-success)]",
    icon: CircleCheck,
    label: "Succeeded",
  },
  warning: {
    node: "border-[var(--cr-warning)]/45 bg-[var(--cr-warning-bg)] text-[var(--cr-warning)]",
    icon: TriangleAlert,
    label: "Warning",
  },
  error: {
    node: "border-[var(--cr-danger)]/45 bg-[var(--cr-danger-bg)] text-[var(--cr-danger)]",
    icon: CircleAlert,
    label: "Failed",
  },
  skipped: {
    node: "border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text-3)]",
    icon: SkipForward,
    label: "Skipped",
  },
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

function serializePayload(payload: unknown): string {
  if (typeof payload === "string") return payload;
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
}

/**
 * Single timeline node for agent execution traces with status icon, vertical
 * connector, tabular duration/token telemetry, and expandable payload block.
 */
export function TraceStep({
  title,
  kind,
  status,
  durationMs,
  tokens,
  timestamp,
  summary,
  payload,
  isLast = false,
  defaultExpanded = false,
  expanded: controlledExpanded,
  onExpandedChange,
  children,
  className,
}: TraceStepProps) {
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const isExpanded = controlledExpanded ?? uncontrolledExpanded;
  const hasPayload = payload !== undefined || children !== undefined;
  const formattedPayload = payload !== undefined ? serializePayload(payload) : null;
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  const toggle = () => {
    if (!hasPayload) return;
    const next = !isExpanded;
    if (controlledExpanded === undefined) {
      setUncontrolledExpanded(next);
    }
    onExpandedChange?.(next);
  };

  const handleCopyPayload = async () => {
    if (!formattedPayload) return;
    try {
      await navigator.clipboard?.writeText(formattedPayload);
    } catch {
      // Ignore clipboard permission errors in restricted contexts.
    }
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className={cn("relative flex gap-3", !isLast && "pb-3", className)}>
      {/* Status icon rail + vertical connector */}
      <div className="relative flex w-6 shrink-0 flex-col items-center">
        <span
          role="img"
          aria-label={meta.label}
          className={cn(
            "relative z-10 inline-flex size-6 shrink-0 items-center justify-center rounded-full border",
            meta.node,
          )}
        >
          <Icon
            className={cn("size-3.5", meta.spin && "motion-safe:animate-spin")}
            aria-hidden="true"
          />
        </span>
        {!isLast ? (
          <span
            aria-hidden="true"
            className="mt-1 w-px flex-1 bg-[var(--cr-border)]"
          />
        ) : null}
      </div>

      {/* Step card */}
      <div className="min-w-0 flex-1 rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface)] transition-colors hover:border-[var(--cr-border-strong)]">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <button
            type="button"
            disabled={!hasPayload}
            aria-expanded={hasPayload ? isExpanded : undefined}
            onClick={toggle}
            className={cn(
              "flex min-w-0 flex-1 items-center gap-2 rounded-[var(--cr-radius-sm)] text-left focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none",
              hasPayload ? "cursor-pointer" : "cursor-default",
            )}
          >
            {hasPayload ? (
              isExpanded ? (
                <ChevronDown className="size-3.5 shrink-0 text-[var(--cr-text-3)]" aria-hidden="true" />
              ) : (
                <ChevronRight className="size-3.5 shrink-0 text-[var(--cr-text-3)]" aria-hidden="true" />
              )
            ) : null}
            <span className="truncate text-xs font-medium text-[var(--cr-text)]">
              {title}
            </span>
            {kind ? (
              <span className="cr-mono shrink-0 rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface-2)] px-1.5 py-0.5 text-[10px] leading-none text-[var(--cr-text-2)] uppercase">
                {kind}
              </span>
            ) : null}
          </button>

          <div className="cr-mono flex shrink-0 items-center gap-2.5 text-[10px] text-[var(--cr-text-3)]">
            {timestamp ? <span>{timestamp}</span> : null}
            {durationMs !== undefined ? (
              <span className="inline-flex items-center gap-1 text-[var(--cr-text-2)]">
                <Clock className="size-2.5" aria-hidden="true" />
                {formatDuration(durationMs)}
              </span>
            ) : null}
            {tokens !== undefined ? (
              <span className="inline-flex items-center gap-1 text-[var(--cr-text-2)]">
                <Cpu className="size-2.5" aria-hidden="true" />
                {tokens.toLocaleString()} tok
              </span>
            ) : null}
          </div>
        </div>

        {summary ? (
          <p className="m-0 border-t border-[var(--cr-border)]/60 px-3 py-1.5 text-[11px] text-[var(--cr-text-2)]">
            {summary}
          </p>
        ) : null}

        {isExpanded && hasPayload ? (
          <div className="border-t border-[var(--cr-border)] bg-[var(--cr-bg)]/80 px-3 py-2">
            {formattedPayload !== null ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  aria-label={copied ? "Payload copied" : "Copy step payload"}
                  className="absolute top-1.5 right-1.5 inline-flex h-5 cursor-pointer items-center gap-1 rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-1.5 text-[10px] font-medium text-[var(--cr-text-2)] hover:border-[var(--cr-accent)]/50 hover:text-[var(--cr-accent)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
                >
                  {copied ? (
                    <>
                      <Check className="size-2.5 text-[var(--cr-success)]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-2.5" aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <pre className="cr-mono m-0 max-h-60 overflow-auto rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] p-2.5 pr-16 text-[11px] leading-relaxed text-[var(--cr-text)]">
                  {formattedPayload}
                </pre>
              </div>
            ) : null}
            {children ? <div className={formattedPayload !== null ? "mt-2" : undefined}>{children}</div> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Loader2,
  Terminal,
  XCircle,
} from "lucide-react";
import { cn } from "./utils";

export type ToolCallStatus = "pending" | "running" | "success" | "error";

export interface ToolCallCardProps {
  toolName: string;
  status: ToolCallStatus;
  args?: unknown;
  result?: unknown;
  error?: string;
  /** Static duration in milliseconds. */
  durationMs?: number;
  /** Epoch timestamp (ms) used to tick a live elapsed counter while running. */
  startedAt?: number;
  defaultExpanded?: boolean;
  serverLabel?: string;
  className?: string;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${Math.max(0, Math.round(ms))}ms`;
  return `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)}s`;
}

function safeStringify(value: unknown): string {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

const statusMeta: Record<
  ToolCallStatus,
  { label: string; badgeClass: string; borderClass: string }
> = {
  pending: {
    label: "Pending",
    badgeClass:
      "border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text-2)]",
    borderClass: "border-[var(--cr-border)]",
  },
  running: {
    label: "Running",
    badgeClass:
      "border-[var(--cr-accent)]/30 bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]",
    borderClass: "border-[var(--cr-accent)]/40",
  },
  success: {
    label: "Success",
    badgeClass:
      "border-[var(--cr-success)]/25 bg-[var(--cr-success-bg)] text-[var(--cr-success)]",
    borderClass: "border-[var(--cr-border)]",
  },
  error: {
    label: "Error",
    badgeClass:
      "border-[var(--cr-danger)]/30 bg-[var(--cr-danger-bg)] text-[var(--cr-danger)]",
    borderClass: "border-[var(--cr-danger)]/40",
  },
};

function JsonBlock({ label, value, tone = "neutral" }: { label: string; value: unknown; tone?: "neutral" | "danger" }) {
  const [copied, setCopied] = useState(false);
  const text = safeStringify(value);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard may be blocked in restricted contexts.
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold tracking-[0.04em] text-[var(--cr-text-3)] uppercase">
          {label}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${label}`}
          className="inline-flex cursor-pointer items-center gap-1 rounded-[var(--cr-radius-sm)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--cr-text-3)] hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)]"
        >
          {copied ? <Check className="size-3 text-[var(--cr-success)]" /> : <Copy className="size-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre
        className={cn(
          "cr-mono m-0 max-h-56 overflow-auto rounded-[var(--cr-radius-md)] border p-2.5 text-[11px] leading-relaxed",
          tone === "danger"
            ? "border-[var(--cr-danger)]/25 bg-[var(--cr-danger-bg)]/70 text-[var(--cr-danger)]"
            : "border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text)]",
        )}
      >
        {text}
      </pre>
    </div>
  );
}

export function ToolCallCard({
  toolName,
  status,
  args,
  result,
  error,
  durationMs,
  startedAt,
  defaultExpanded = false,
  serverLabel,
  className,
}: ToolCallCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [elapsed, setElapsed] = useState<number>(() =>
    durationMs ?? (startedAt ? Math.max(0, Date.now() - startedAt) : 0),
  );

  useEffect(() => {
    if (durationMs !== undefined) {
      setElapsed(durationMs);
      return;
    }
    if (status !== "running" || !startedAt) return;
    const tick = () => setElapsed(Math.max(0, Date.now() - startedAt));
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [durationMs, startedAt, status]);

  const meta = statusMeta[status];
  const hasPayload = args !== undefined || result !== undefined || error !== undefined;
  const showElapsed = durationMs !== undefined || (status === "running" && startedAt !== undefined);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-[var(--cr-radius-lg)] border bg-[var(--cr-surface)] shadow-[var(--cr-shadow-sm)] transition-colors duration-[var(--cr-duration-fast)]",
        meta.borderClass,
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={expanded}
        disabled={!hasPayload}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-[var(--cr-duration-fast)] hover:bg-[var(--cr-hover)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none focus-visible:ring-inset disabled:cursor-default disabled:hover:bg-transparent"
      >
        <div className="flex min-w-0 items-center gap-2">
          {hasPayload ? (
            expanded ? (
              <ChevronDown className="size-3.5 shrink-0 text-[var(--cr-text-3)]" />
            ) : (
              <ChevronRight className="size-3.5 shrink-0 text-[var(--cr-text-3)]" />
            )
          ) : null}
          <Terminal className="size-3.5 shrink-0 text-[var(--cr-text-2)]" aria-hidden="true" />
          <span className="cr-mono truncate text-xs font-medium text-[var(--cr-text)]">
            {toolName}
          </span>
          {serverLabel ? (
            <span className="hidden shrink-0 rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface-2)] px-1.5 py-0.5 text-[10px] text-[var(--cr-text-3)] sm:inline">
              {serverLabel}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {showElapsed ? (
            <span className="cr-mono text-[11px] text-[var(--cr-text-3)]">
              {formatDuration(elapsed)}
            </span>
          ) : null}
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-[var(--cr-radius-full)] border px-1.5 py-0.5 text-[10px] font-medium",
              meta.badgeClass,
            )}
          >
            {status === "pending" ? <Clock className="size-2.5" aria-hidden="true" /> : null}
            {status === "running" ? (
              <Loader2 className="size-2.5 animate-spin" aria-hidden="true" />
            ) : null}
            {status === "success" ? (
              <CheckCircle2 className="size-2.5" aria-hidden="true" />
            ) : null}
            {status === "error" ? <XCircle className="size-2.5" aria-hidden="true" /> : null}
            <span>{meta.label}</span>
          </span>
        </div>
      </button>

      {expanded && hasPayload ? (
        <div className="flex flex-col gap-3 border-t border-[var(--cr-border)] bg-[var(--cr-bg)]/50 p-3">
          {args !== undefined ? <JsonBlock label="Arguments" value={args} /> : null}
          {error !== undefined ? (
            <JsonBlock label="Error" value={error} tone="danger" />
          ) : null}
          {result !== undefined ? <JsonBlock label="Result" value={result} /> : null}
        </div>
      ) : null}
    </div>
  );
}

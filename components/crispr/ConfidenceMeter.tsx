"use client";

import { FileCheck2 } from "lucide-react";
import { cn } from "./utils";

export interface ConfidenceMeterProps {
  /** Certainty percentage between 0 and 100. */
  value: number;
  label?: string;
  /** Optional citation pill text (e.g. "4 sources"). */
  sourceLabel?: string;
  sourceCount?: number;
  onSourceClick?: () => void;
  /** Thresholds controlling semantic bar color. */
  thresholds?: {
    high?: number;
    medium?: number;
  };
  compact?: boolean;
  className?: string;
}

export function ConfidenceMeter({
  value,
  label = "Confidence",
  sourceLabel,
  sourceCount,
  onSourceClick,
  thresholds,
  compact = false,
  className,
}: ConfidenceMeterProps) {
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  const highAt = thresholds?.high ?? 80;
  const mediumAt = thresholds?.medium ?? 50;

  const tone =
    pct >= highAt
      ? {
          bar: "bg-[var(--cr-success)]",
          text: "text-[var(--cr-success)]",
        }
      : pct >= mediumAt
        ? {
            bar: "bg-[var(--cr-warning)]",
            text: "text-[var(--cr-warning)]",
          }
        : {
            bar: "bg-[var(--cr-danger)]",
            text: "text-[var(--cr-danger)]",
          };

  const citationText =
    sourceLabel ??
    (sourceCount !== undefined
      ? `${sourceCount} ${sourceCount === 1 ? "source" : "sources"}`
      : null);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2.5",
        compact ? "text-[11px]" : "text-xs",
        className,
      )}
    >
      {label ? (
        <span className="shrink-0 font-medium text-[var(--cr-text-2)]">{label}</span>
      ) : null}

      <div className="flex items-center gap-2">
        <div
          role="meter"
          aria-label={label}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className={cn(
            "overflow-hidden rounded-full border border-[var(--cr-border)] bg-[var(--cr-surface-2)]",
            compact ? "h-1.5 w-16" : "h-2 w-24",
          )}
        >
          <div
            className={cn("h-full rounded-full transition-all duration-300", tone.bar)}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className={cn("cr-mono shrink-0 font-semibold", tone.text)}>{pct}%</span>
      </div>

      {citationText ? (
        onSourceClick ? (
          <button
            type="button"
            onClick={onSourceClick}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[var(--cr-radius-full)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--cr-text-2)] transition-colors duration-[var(--cr-duration-fast)] hover:border-[var(--cr-accent)]/40 hover:text-[var(--cr-accent)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
          >
            <FileCheck2 className="size-3 shrink-0" aria-hidden="true" />
            <span>{citationText}</span>
          </button>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-[var(--cr-radius-full)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--cr-text-2)]">
            <FileCheck2 className="size-3 shrink-0" aria-hidden="true" />
            <span>{citationText}</span>
          </span>
        )
      ) : null}
    </div>
  );
}

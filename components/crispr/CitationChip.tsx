"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CircleCheck, ExternalLink, FileText, X } from "lucide-react";
import { cn } from "./utils";

export interface CitationChipProps {
  /** Compact citation index rendered inside brackets (e.g. [1]). */
  index?: number | string;
  /** Short provenance label (e.g. "MSA-2026 §4.2"). */
  label: string;
  /** Optional document title shown in the popover header. */
  sourceTitle?: string;
  /** Source excerpt displayed inside the click-to-toggle popover. */
  excerpt?: string;
  /** Optional extraction/match confidence score (0-100). */
  confidence?: number;
  verified?: boolean;
  /** Secondary metadata line (e.g. "Page 14 · Rev 3"). */
  meta?: string;
  href?: string;
  align?: "left" | "right";
  defaultOpen?: boolean;
  onOpenSource?: () => void;
  className?: string;
}

/**
 * Clickable inline provenance pill (`[1] MSA-2026 §4.2`) that toggles a
 * hairline source excerpt and confidence popover.
 */
export function CitationChip({
  index = 1,
  label,
  sourceTitle,
  excerpt,
  confidence,
  verified = false,
  meta,
  href,
  align = "left",
  defaultOpen = false,
  onOpenSource,
  className,
}: CitationChipProps) {
  const [open, setOpen] = useState(defaultOpen);
  const rootRef = useRef<HTMLSpanElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const pct =
    confidence !== undefined
      ? Math.min(100, Math.max(0, Math.round(confidence)))
      : null;

  const confidenceTone =
    pct === null
      ? null
      : pct >= 80
        ? {
            bar: "bg-[var(--cr-success)]",
            text: "text-[var(--cr-success)]",
          }
        : pct >= 50
          ? {
              bar: "bg-[var(--cr-warning)]",
              text: "text-[var(--cr-warning)]",
            }
          : {
              bar: "bg-[var(--cr-danger)]",
              text: "text-[var(--cr-danger)]",
            };

  return (
    <span ref={rootRef} className={cn("relative inline-flex align-middle", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex cursor-pointer items-center gap-1 rounded-[var(--cr-radius-full)] border px-1.5 py-0.5 text-[11px] leading-tight font-medium transition-colors duration-[var(--cr-duration-fast)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none",
          open
            ? "border-[var(--cr-accent)] bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]"
            : "border-[var(--cr-border)] bg-[var(--cr-surface)] text-[var(--cr-text-2)] hover:border-[var(--cr-accent)]/50 hover:text-[var(--cr-accent)]",
        )}
      >
        <span className="cr-mono text-[10px] font-semibold text-[var(--cr-accent)]">
          [{index}]
        </span>
        <span className="max-w-[180px] truncate">{label}</span>
        {verified ? (
          <CircleCheck
            className="size-3 shrink-0 text-[var(--cr-success)]"
            aria-hidden="true"
          />
        ) : null}
      </button>

      {open ? (
        <div
          id={popoverId}
          role="dialog"
          aria-label={`Citation ${index}: ${label}`}
          className={cn(
            "absolute top-full z-40 mt-1.5 w-72 rounded-[var(--cr-radius-lg)] border border-[var(--cr-border-strong)] bg-[var(--cr-surface)] p-3 text-left text-xs text-[var(--cr-text)] shadow-[var(--cr-shadow-lg)]",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-1.5">
              <FileText
                className="mt-0.5 size-3.5 shrink-0 text-[var(--cr-accent)]"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="m-0 truncate font-semibold text-[var(--cr-text)]">
                  {sourceTitle ?? label}
                </p>
                <p className="cr-mono m-0 mt-0.5 truncate text-[10px] text-[var(--cr-text-3)]">
                  [{index}] {label}
                  {meta ? ` · ${meta}` : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close citation popover"
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[var(--cr-radius-sm)] text-[var(--cr-text-3)] hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          </div>

          {excerpt ? (
            <blockquote className="m-0 mt-2 rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-bg)] px-2.5 py-2 text-[11px] leading-relaxed text-[var(--cr-text-2)]">
              {excerpt}
            </blockquote>
          ) : null}

          {pct !== null && confidenceTone ? (
            <div className="mt-2.5 flex items-center gap-2">
              <span className="shrink-0 text-[10px] font-medium text-[var(--cr-text-3)]">
                Confidence
              </span>
              <div
                role="meter"
                aria-label="Citation confidence"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 flex-1 overflow-hidden rounded-full border border-[var(--cr-border)] bg-[var(--cr-surface-2)]"
              >
                <div
                  className={cn("h-full rounded-full", confidenceTone.bar)}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className={cn("cr-mono shrink-0 text-[10px] font-semibold", confidenceTone.text)}>
                {pct}%
              </span>
            </div>
          ) : null}

          {(href || onOpenSource) ? (
            <div className="mt-2.5 flex items-center justify-end border-t border-[var(--cr-border)]/70 pt-2">
              {href ? (
                <a
                  href={href}
                  onClick={onOpenSource}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--cr-accent)] hover:text-[var(--cr-accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
                >
                  <span>Open source</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={onOpenSource}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[var(--cr-accent)] hover:text-[var(--cr-accent-hover)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
                >
                  <span>Open source</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </span>
  );
}

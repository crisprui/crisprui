"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { cn } from "./utils";

export type InlineDiffLayout = "inline" | "stacked";

export interface InlineDiffProps {
  /** Field or attribute name mutated by the operation. */
  field?: string;
  before: string;
  after: string;
  layout?: InlineDiffLayout;
  mono?: boolean;
  copyable?: boolean;
  /** Custom clipboard text; defaults to a concise before/after mutation line. */
  copyValue?: string;
  changeLabel?: string;
  className?: string;
}

/**
 * Compact single-line or stacked before/after field mutation diff strip with
 * semantic token-colored chips and optional clipboard copy control.
 */
export function InlineDiff({
  field,
  before,
  after,
  layout = "inline",
  mono = true,
  copyable = true,
  copyValue,
  changeLabel,
  className,
}: InlineDiffProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    const text =
      copyValue ?? `${field ? `${field}: ` : ""}${before} -> ${after}`;
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Ignore clipboard permission errors in restricted contexts.
    }
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  };

  const valueClass = cn(
    "inline-flex min-w-0 max-w-full items-center rounded-[var(--cr-radius-sm)] border px-1.5 py-0.5 text-[11px] leading-tight",
    mono && "cr-mono",
  );

  return (
    <div
      className={cn(
        "rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2.5 py-1.5 text-xs text-[var(--cr-text)]",
        layout === "inline"
          ? "flex flex-wrap items-center justify-between gap-2"
          : "flex flex-col gap-1.5",
        className,
      )}
    >
      <div
        className={cn(
          "min-w-0 flex-1",
          layout === "inline"
            ? "flex flex-wrap items-center gap-1.5"
            : "flex flex-col gap-1.5",
        )}
      >
        {(field || changeLabel) && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              {field ? (
                <span className="cr-mono shrink-0 text-[11px] font-medium text-[var(--cr-text-2)]">
                  {field}
                </span>
              ) : null}
              {changeLabel ? (
                <span className="shrink-0 rounded-[var(--cr-radius-full)] border border-[var(--cr-accent)]/25 bg-[var(--cr-accent-soft)] px-1.5 py-0.5 text-[10px] leading-none font-medium text-[var(--cr-accent)]">
                  {changeLabel}
                </span>
              ) : null}
            </div>
            {layout === "stacked" && copyable ? (
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? "Diff copied" : "Copy field diff"}
                className="inline-flex h-5 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface-2)]/70 px-1.5 text-[10px] font-medium text-[var(--cr-text-2)] transition-colors hover:border-[var(--cr-accent)]/50 hover:text-[var(--cr-accent)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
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
            ) : null}
          </div>
        )}

        <div
          className={cn(
            "min-w-0",
            layout === "inline"
              ? "flex flex-wrap items-center gap-1.5"
              : "flex flex-col gap-1",
          )}
        >
          <span
            className={cn(
              valueClass,
              "border-[var(--cr-danger)]/25 bg-[var(--cr-danger-bg)] text-[var(--cr-danger)] line-through decoration-[var(--cr-danger)]/60",
            )}
          >
            <span className="mr-1 select-none font-semibold no-underline" aria-hidden="true">
              -
            </span>
            <span className="truncate">{before}</span>
          </span>

          {layout === "inline" ? (
            <ArrowRight
              className="size-3 shrink-0 text-[var(--cr-text-3)]"
              aria-hidden="true"
            />
          ) : null}

          <span
            className={cn(
              valueClass,
              "border-[var(--cr-success)]/25 bg-[var(--cr-success-bg)] text-[var(--cr-success)]",
            )}
          >
            <span className="mr-1 select-none font-semibold" aria-hidden="true">
              +
            </span>
            <span className="truncate">{after}</span>
          </span>
        </div>
      </div>

      {layout === "inline" && copyable ? (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Diff copied" : "Copy field diff"}
          className="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface-2)]/70 px-1.5 text-[10px] font-medium text-[var(--cr-text-2)] transition-colors hover:border-[var(--cr-accent)]/50 hover:text-[var(--cr-accent)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
        >
          {copied ? (
            <>
              <Check className="size-3 text-[var(--cr-success)]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      ) : null}
    </div>
  );
}

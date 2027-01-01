"use client";

import { useEffect, useRef, useState } from "react";
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Loader2,
  XCircle,
} from "lucide-react";
import { cn } from "./utils";

export type ReasoningStatus = "streaming" | "complete" | "error";

export interface ReasoningStep {
  id: string;
  label: string;
  detail?: string;
  status?: "pending" | "active" | "done" | "error";
  durationMs?: number;
}

export interface ReasoningAccordionProps {
  title?: string;
  summary?: string;
  status: ReasoningStatus;
  steps?: readonly ReasoningStep[];
  durationMs?: number;
  defaultExpanded?: boolean;
  /** Automatically collapses when `status` changes to `"complete"`. Defaults to true. */
  autoCollapse?: boolean;
  className?: string;
}

export function ReasoningAccordion({
  title = "Reasoning trace",
  summary,
  status,
  steps = [],
  durationMs,
  defaultExpanded,
  autoCollapse = true,
  className,
}: ReasoningAccordionProps) {
  const [expanded, setExpanded] = useState<boolean>(
    defaultExpanded ?? status === "streaming",
  );
  const prevStatusRef = useRef<ReasoningStatus>(status);

  useEffect(() => {
    const prev = prevStatusRef.current;
    prevStatusRef.current = status;
    if (autoCollapse && prev === "streaming" && status === "complete") {
      setExpanded(false);
    } else if (prev !== "streaming" && status === "streaming") {
      setExpanded(true);
    }
  }, [autoCollapse, status]);

  const statusLabel =
    status === "streaming"
      ? "Thinking..."
      : status === "error"
        ? "Halted"
        : durationMs !== undefined
          ? `Thought for ${(durationMs / 1000).toFixed(1)}s`
          : "Complete";

  return (
    <section
      className={cn(
        "overflow-hidden rounded-[var(--cr-radius-lg)] border bg-[var(--cr-surface)] transition-colors duration-[var(--cr-duration-fast)]",
        status === "streaming"
          ? "border-[var(--cr-accent)]/40"
          : status === "error"
            ? "border-[var(--cr-danger)]/35"
            : "border-[var(--cr-border)]",
        className,
      )}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left transition-colors duration-[var(--cr-duration-fast)] hover:bg-[var(--cr-hover)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none focus-visible:ring-inset"
      >
        <div className="flex min-w-0 items-center gap-2">
          {expanded ? (
            <ChevronDown className="size-3.5 shrink-0 text-[var(--cr-text-3)]" />
          ) : (
            <ChevronRight className="size-3.5 shrink-0 text-[var(--cr-text-3)]" />
          )}
          <span className="relative flex size-4 shrink-0 items-center justify-center">
            <Brain
              className={cn(
                "size-3.5",
                status === "streaming"
                  ? "text-[var(--cr-accent)]"
                  : status === "error"
                    ? "text-[var(--cr-danger)]"
                    : "text-[var(--cr-text-2)]",
              )}
              aria-hidden="true"
            />
            {status === "streaming" ? (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 size-1.5 animate-ping rounded-full bg-[var(--cr-accent)]"
              />
            ) : null}
          </span>
          <span className="truncate text-xs font-medium text-[var(--cr-text)]">
            {title}
          </span>
          <span
            className={cn(
              "cr-mono shrink-0 text-[11px]",
              status === "streaming"
                ? "text-[var(--cr-accent)]"
                : status === "error"
                  ? "text-[var(--cr-danger)]"
                  : "text-[var(--cr-text-3)]",
            )}
          >
            {statusLabel}
          </span>
        </div>

        {steps.length > 0 ? (
          <span className="cr-mono shrink-0 text-[10px] text-[var(--cr-text-3)]">
            {steps.filter((s) => s.status === "done").length}/{steps.length} steps
          </span>
        ) : null}
      </button>

      {expanded ? (
        <div className="border-t border-[var(--cr-border)] bg-[var(--cr-surface-2)]/40 px-3 py-2.5">
          {summary ? (
            <p className="mb-2 text-xs leading-relaxed text-[var(--cr-text-2)]">
              {summary}
            </p>
          ) : null}
          {steps.length > 0 ? (
            <ol className="m-0 flex list-none flex-col gap-2">
              {steps.map((step) => {
                const stepState = step.status ?? (status === "complete" ? "done" : "pending");
                return (
                  <li key={step.id} className="flex items-start gap-2 text-xs">
                    <span className="mt-0.5 shrink-0">
                      {stepState === "active" ? (
                        <Loader2
                          className="size-3.5 animate-spin text-[var(--cr-accent)]"
                          aria-hidden="true"
                        />
                      ) : stepState === "done" ? (
                        <CheckCircle2
                          className="size-3.5 text-[var(--cr-success)]"
                          aria-hidden="true"
                        />
                      ) : stepState === "error" ? (
                        <XCircle
                          className="size-3.5 text-[var(--cr-danger)]"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="size-3.5 text-[var(--cr-text-3)]"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium text-[var(--cr-text)]">
                          {step.label}
                        </span>
                        {step.durationMs !== undefined ? (
                          <span className="cr-mono shrink-0 text-[10px] text-[var(--cr-text-3)]">
                            {step.durationMs}ms
                          </span>
                        ) : null}
                      </div>
                      {step.detail ? (
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--cr-text-2)]">
                          {step.detail}
                        </p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

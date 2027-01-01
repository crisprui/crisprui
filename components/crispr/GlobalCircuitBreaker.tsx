"use client";

import { useState } from "react";
import { OctagonX, Play, ShieldAlert } from "lucide-react";
import { Button } from "./Button";
import { cn } from "./utils";

/**
 * Controlled kill-switch UI rail. Wire `onHalt` and `onResume` to your host
 * application's backend agent orchestrator API — this component does not
 * terminate processes directly on its own.
 */
export interface GlobalCircuitBreakerProps {
  halted: boolean;
  activeRuns: number;
  queuedJobs: number;
  scopeLabel?: string;
  haltedBy?: string;
  haltedAt?: string;
  /** Require a two-step arm/confirm click before halting. Defaults to true. */
  requireConfirm?: boolean;
  pending?: boolean;
  onHalt: () => void;
  onResume: () => void;
  className?: string;
}

export function GlobalCircuitBreaker({
  halted,
  activeRuns,
  queuedJobs,
  scopeLabel = "All autonomous agents",
  haltedBy,
  haltedAt,
  requireConfirm = true,
  pending = false,
  onHalt,
  onResume,
  className,
}: GlobalCircuitBreakerProps) {
  const [armed, setArmed] = useState(false);

  const handleHaltClick = () => {
    if (requireConfirm && !armed) {
      setArmed(true);
      return;
    }
    setArmed(false);
    onHalt();
  };

  return (
    <section
      role="region"
      aria-label="Global circuit breaker"
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-[var(--cr-radius-lg)] border px-3.5 py-2.5 transition-colors duration-[var(--cr-duration-fast)]",
        halted
          ? "border-[var(--cr-danger)]/45 bg-[var(--cr-danger-bg)]"
          : armed
            ? "border-[var(--cr-warning)]/45 bg-[var(--cr-warning-bg)]"
            : "border-[var(--cr-border)] bg-[var(--cr-surface)] shadow-[var(--cr-shadow-sm)]",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-[var(--cr-radius-md)] border",
            halted
              ? "border-[var(--cr-danger)]/35 bg-[var(--cr-danger)] text-white"
              : armed
                ? "border-[var(--cr-warning)]/40 bg-[var(--cr-warning)]/15 text-[var(--cr-warning)]"
                : "border-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text-2)]",
          )}
        >
          {halted ? <OctagonX className="size-4" /> : <ShieldAlert className="size-4" />}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--cr-text)]">
              {halted
                ? "Execution Halted"
                : armed
                  ? "Confirm Emergency Halt"
                  : "Circuit Breaker Armed"}
            </span>
            <span className="text-[11px] text-[var(--cr-text-2)]">{scopeLabel}</span>
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--cr-text-2)]">
            <span className="inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  halted
                    ? "bg-[var(--cr-danger)]"
                    : activeRuns > 0
                      ? "bg-[var(--cr-accent)]"
                      : "bg-[var(--cr-success)]",
                )}
              />
              <span className="cr-mono font-medium text-[var(--cr-text)]">{activeRuns}</span>{" "}
              active {activeRuns === 1 ? "run" : "runs"}
            </span>
            <span>
              <span className="cr-mono font-medium text-[var(--cr-text)]">{queuedJobs}</span>{" "}
              queued {queuedJobs === 1 ? "job" : "jobs"}
            </span>
            {halted && (haltedBy || haltedAt) ? (
              <span className="cr-mono text-[10px] text-[var(--cr-danger)]">
                Halted{haltedBy ? ` by ${haltedBy}` : ""}
                {haltedAt ? ` at ${haltedAt}` : ""}
              </span>
            ) : (
              <span className="text-[10px] text-[var(--cr-text-3)]">
                Controlled rail · delegates to host backend controller
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {halted ? (
          <Button
            variant="outline"
            size="sm"
            pending={pending}
            onClick={() => {
              setArmed(false);
              onResume();
            }}
            className="border-[var(--cr-success)]/40 bg-[var(--cr-surface)] text-[var(--cr-success)] hover:bg-[var(--cr-success-bg)]"
          >
            <Play className="size-3.5" aria-hidden="true" />
            Resume Execution
          </Button>
        ) : armed ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => setArmed(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              pending={pending}
              onClick={handleHaltClick}
            >
              <OctagonX className="size-3.5" aria-hidden="true" />
              Confirm Halt ({activeRuns + queuedJobs})
            </Button>
          </>
        ) : (
          <Button
            variant="outline"
            size="sm"
            pending={pending}
            onClick={handleHaltClick}
            className="border-[var(--cr-danger)]/35 text-[var(--cr-danger)] hover:bg-[var(--cr-danger-bg)]"
          >
            <OctagonX className="size-3.5" aria-hidden="true" />
            {requireConfirm ? "Trip Kill Switch" : "Halt All Now"}
          </Button>
        )}
      </div>
    </section>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { Bot, Check, ChevronDown, ChevronRight, Copy, ShieldCheck, User } from "lucide-react";
import { Badge, type BadgeTone } from "./Badge";
import { cn } from "./utils";

export type AuditRiskTier = "low" | "medium" | "high" | "critical";

export interface AuditLedgerRowProps {
  timestamp: string;
  action: string;
  resource?: string;
  initiator: {
    name: string;
    role?: string;
  };
  agent?: {
    name: string;
    runId?: string;
  };
  approver?: {
    name: string;
    decision?: "approved" | "edited" | "rejected" | "auto";
  };
  traceId: string;
  hash?: string;
  riskTier: AuditRiskTier;
  details?: ReactNode;
  className?: string;
}

const riskTone: Record<AuditRiskTier, BadgeTone> = {
  low: "neutral",
  medium: "warning",
  high: "danger",
  critical: "danger",
};

const decisionLabel: Record<string, { label: string; tone: BadgeTone }> = {
  approved: { label: "Approved", tone: "success" },
  edited: { label: "Edited", tone: "accent" },
  rejected: { label: "Rejected", tone: "danger" },
  auto: { label: "Policy", tone: "info" },
};

export function AuditLedgerRow({
  timestamp,
  action,
  resource,
  initiator,
  agent,
  approver,
  traceId,
  hash,
  riskTier,
  details,
  className,
}: AuditLedgerRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const shortHash = hash && hash.length > 14 ? `${hash.slice(0, 7)}…${hash.slice(-5)}` : hash;

  const copyTrace = async () => {
    try {
      await navigator.clipboard.writeText(hash ?? traceId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  };

  return (
    <article
      className={cn(
        "border-b border-[var(--cr-border)] bg-[var(--cr-surface)] text-xs transition-colors duration-[var(--cr-duration-fast)] last:border-b-0 hover:bg-[var(--cr-hover)]",
        className,
      )}
    >
      <div className="grid grid-cols-1 items-center gap-2 px-3 py-2.5 lg:grid-cols-[136px_minmax(180px,1.4fr)_minmax(130px,0.9fr)_minmax(130px,0.9fr)_minmax(125px,0.9fr)_auto]">
        <div className="flex items-center gap-1.5">
          {details ? (
            <button
              type="button"
              aria-expanded={expanded}
              aria-label="Toggle audit event details"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-[var(--cr-radius-sm)] text-[var(--cr-text-3)] hover:bg-[var(--cr-surface-2)] hover:text-[var(--cr-text)]"
            >
              {expanded ? (
                <ChevronDown className="size-3.5" />
              ) : (
                <ChevronRight className="size-3.5" />
              )}
            </button>
          ) : null}
          <span className="cr-mono text-[11px] whitespace-nowrap text-[var(--cr-text-3)]">
            {timestamp}
          </span>
        </div>

        <div className="min-w-0">
          <div className="truncate font-medium text-[var(--cr-text)]">{action}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--cr-text-3)]">
            {resource ? <span className="cr-mono truncate">{resource}</span> : null}
            <button
              type="button"
              onClick={copyTrace}
              title={`Copy ${hash ? "hash" : "trace ID"}`}
              className="cr-mono inline-flex cursor-pointer items-center gap-1 rounded-[var(--cr-radius-sm)] bg-[var(--cr-surface-2)] px-1.5 py-0.5 text-[10px] text-[var(--cr-text-2)] hover:text-[var(--cr-accent)]"
            >
              <span>{shortHash ?? traceId}</span>
              {copied ? (
                <Check className="size-2.5 text-[var(--cr-success)]" />
              ) : (
                <Copy className="size-2.5 opacity-60" />
              )}
            </button>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-1.5">
          <User className="size-3.5 shrink-0 text-[var(--cr-text-3)]" aria-hidden="true" />
          <div className="min-w-0">
            <span className="block truncate text-[11px] font-medium text-[var(--cr-text)]">
              {initiator.name}
            </span>
            <span className="block truncate text-[10px] text-[var(--cr-text-3)]">
              {initiator.role ?? "Human initiator"}
            </span>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-1.5">
          <Bot className="size-3.5 shrink-0 text-[var(--cr-accent)]" aria-hidden="true" />
          <div className="min-w-0">
            {agent ? (
              <>
                <span className="block truncate text-[11px] font-medium text-[var(--cr-text)]">
                  {agent.name}
                </span>
                <span className="cr-mono block truncate text-[10px] text-[var(--cr-text-3)]">
                  {agent.runId ?? "Delegated agent"}
                </span>
              </>
            ) : (
              <span className="text-[11px] text-[var(--cr-text-3)]">Direct human</span>
            )}
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-1.5">
          <ShieldCheck
            className="size-3.5 shrink-0 text-[var(--cr-success)]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            {approver ? (
              <div className="flex flex-wrap items-center gap-1">
                <span className="truncate text-[11px] font-medium text-[var(--cr-text)]">
                  {approver.name}
                </span>
                {approver.decision && decisionLabel[approver.decision] ? (
                  <Badge tone={decisionLabel[approver.decision]!.tone} size="sm">
                    {decisionLabel[approver.decision]!.label}
                  </Badge>
                ) : null}
              </div>
            ) : (
              <span className="text-[11px] text-[var(--cr-text-3)]">Pending / N/A</span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end">
          <Badge tone={riskTone[riskTier]} size="sm" dot className="capitalize">
            {riskTier}
          </Badge>
        </div>
      </div>

      {expanded && details ? (
        <div className="border-t border-[var(--cr-border)]/70 bg-[var(--cr-surface-2)]/40 px-4 py-2.5 text-[11px] text-[var(--cr-text-2)]">
          {details}
        </div>
      ) : null}
    </article>
  );
}

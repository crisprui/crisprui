"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  Edit3,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge, type BadgeTone } from "./Badge";
import { Button } from "./Button";
import { cn } from "./utils";

export type RiskTier = "low" | "medium" | "high" | "critical";

export interface DiffField {
  key: string;
  label: string;
  before: string;
  after: string;
  editable?: boolean;
  /** Optional hint displayed beneath the field label. */
  hint?: string;
}

export interface ApprovalDecisionPayload {
  values: Record<string, string>;
  editedKeys: string[];
  reason: string;
}

export interface ApprovalDiffGateProps {
  title: string;
  agentName: string;
  actionId?: string;
  description?: string;
  riskTier: RiskTier;
  fields: readonly DiffField[];
  requireReason?: boolean;
  requireReasonOnReject?: boolean;
  pending?: boolean;
  onApprove: (payload: ApprovalDecisionPayload) => void;
  onEditAndApprove?: (payload: ApprovalDecisionPayload) => void;
  onReject: (payload: ApprovalDecisionPayload) => void;
  className?: string;
}

const riskMeta: Record<RiskTier, { label: string; tone: BadgeTone; accentBar: string }> = {
  low: {
    label: "Low risk",
    tone: "info",
    accentBar: "bg-[var(--cr-info)]",
  },
  medium: {
    label: "Medium risk",
    tone: "warning",
    accentBar: "bg-[var(--cr-warning)]",
  },
  high: {
    label: "High risk",
    tone: "danger",
    accentBar: "bg-[var(--cr-danger)]",
  },
  critical: {
    label: "Critical risk",
    tone: "danger",
    accentBar: "bg-[var(--cr-danger)]",
  },
};

export function ApprovalDiffGate({
  title,
  agentName,
  actionId,
  description,
  riskTier,
  fields,
  requireReason = false,
  requireReasonOnReject = true,
  pending = false,
  onApprove,
  onEditAndApprove,
  onReject,
  className,
}: ApprovalDiffGateProps) {
  const initialValues = useMemo(
    () => Object.fromEntries(fields.map((field) => [field.key, field.after])),
    [fields],
  );
  const [draftValues, setDraftValues] = useState<Record<string, string>>(initialValues);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const editedKeys = useMemo(
    () => fields.filter((field) => draftValues[field.key] !== field.after).map((f) => f.key),
    [draftValues, fields],
  );
  const hasEdits = editedKeys.length > 0;
  const risk = riskMeta[riskTier];

  const payload = (): ApprovalDecisionPayload => ({
    values: { ...draftValues },
    editedKeys,
    reason: reason.trim(),
  });

  const handlePrimaryApprove = () => {
    if (requireReason && !reason.trim()) {
      setValidationError("An approval justification is required for this risk tier.");
      return;
    }
    setValidationError(null);
    if (hasEdits && onEditAndApprove) {
      onEditAndApprove(payload());
    } else {
      onApprove(payload());
    }
  };

  const handleReject = () => {
    if ((requireReason || requireReasonOnReject) && !reason.trim()) {
      setValidationError("Please provide a reason before rejecting this staged mutation.");
      return;
    }
    setValidationError(null);
    onReject(payload());
  };

  return (
    <section
      aria-label={`Approval gate: ${title}`}
      className={cn(
        "relative overflow-hidden rounded-[var(--cr-radius-lg)] border border-[var(--cr-border-strong)] bg-[var(--cr-surface)] shadow-[var(--cr-shadow-md)]",
        className,
      )}
    >
      <div aria-hidden="true" className={cn("h-0.5 w-full", risk.accentBar)} />

      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--cr-border)] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck
              className="size-4 shrink-0 text-[var(--cr-accent)]"
              aria-hidden="true"
            />
            <h3 className="m-0 text-sm font-semibold tracking-[-0.01em] text-[var(--cr-text)]">
              {title}
            </h3>
            <Badge tone={risk.tone} size="sm" dot>
              {risk.label}
            </Badge>
            {hasEdits ? (
              <Badge tone="accent" size="sm">
                {editedKeys.length} edited
              </Badge>
            ) : null}
          </div>
          {description ? (
            <p className="mt-1 text-xs leading-relaxed text-[var(--cr-text-2)]">
              {description}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5 text-[11px] text-[var(--cr-text-3)]">
          <span>
            Staged by <strong className="font-medium text-[var(--cr-text)]">{agentName}</strong>
          </span>
          {actionId ? <span className="cr-mono">{actionId}</span> : null}
        </div>
      </header>

      <div className="overflow-x-auto">
        <div className="grid min-w-[540px] grid-cols-[minmax(130px,22%)_minmax(0,1fr)_minmax(0,1fr)] border-b border-[var(--cr-border)] bg-[var(--cr-surface-2)]/70 px-4 py-1.5 text-[10px] font-semibold tracking-[0.04em] text-[var(--cr-text-3)] uppercase">
          <span>Field</span>
          <span>Before (Current)</span>
          <span>After (Proposed)</span>
        </div>
        <div className="divide-y divide-[var(--cr-border)]/80">
          {fields.map((field) => {
            const currentProposed = draftValues[field.key] ?? field.after;
            const isChanged = currentProposed !== field.before;
            const isEdited = currentProposed !== field.after;
            const isEditing = editingKey === field.key;
            const editable = field.editable !== false;

            return (
              <div
                key={field.key}
                className="grid min-w-[540px] grid-cols-[minmax(130px,22%)_minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 px-4 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <span className="block truncate font-medium text-[var(--cr-text)]">
                    {field.label}
                  </span>
                  {field.hint ? (
                    <span className="block text-[10px] text-[var(--cr-text-3)]">
                      {field.hint}
                    </span>
                  ) : null}
                </div>

                <div
                  className={cn(
                    "cr-mono min-w-0 rounded-[var(--cr-radius-sm)] border px-2 py-1 text-[11px] break-words",
                    isChanged
                      ? "border-[var(--cr-danger)]/20 bg-[var(--cr-danger-bg)]/70 text-[var(--cr-danger)] line-through decoration-[var(--cr-danger)]/60"
                      : "border-[var(--cr-border)] bg-[var(--cr-surface-2)]/50 text-[var(--cr-text-2)]",
                  )}
                >
                  {field.before || "—"}
                </div>

                <div className="flex min-w-0 items-start gap-1.5">
                  {isEditing ? (
                    <div className="flex min-w-0 flex-1 items-center gap-1">
                      <input
                        type="text"
                        autoFocus
                        aria-label={`Edit proposed value for ${field.label}`}
                        value={currentProposed}
                        onChange={(event) =>
                          setDraftValues((prev) => ({
                            ...prev,
                            [field.key]: event.target.value,
                          }))
                        }
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === "Escape") {
                            event.preventDefault();
                            setEditingKey(null);
                          }
                        }}
                        className="cr-mono min-w-0 flex-1 rounded-[var(--cr-radius-sm)] border border-[var(--cr-accent)] bg-[var(--cr-surface)] px-2 py-1 text-[11px] text-[var(--cr-text)] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Done editing"
                        onClick={() => setEditingKey(null)}
                        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-[var(--cr-radius-sm)] bg-[var(--cr-accent)] text-[var(--cr-accent-on)]"
                      >
                        <Check className="size-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div
                        className={cn(
                          "cr-mono min-w-0 flex-1 rounded-[var(--cr-radius-sm)] border px-2 py-1 text-[11px] break-words",
                          isEdited
                            ? "border-[var(--cr-accent)]/35 bg-[var(--cr-accent-soft)] text-[var(--cr-text)]"
                            : isChanged
                              ? "border-[var(--cr-success)]/25 bg-[var(--cr-success-bg)]/80 text-[var(--cr-success)]"
                              : "border-[var(--cr-border)] bg-[var(--cr-surface-2)]/50 text-[var(--cr-text-2)]",
                        )}
                      >
                        {currentProposed || "—"}
                      </div>
                      {editable ? (
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            aria-label={`Edit ${field.label}`}
                            title={`Edit ${field.label}`}
                            onClick={() => setEditingKey(field.key)}
                            className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[var(--cr-radius-sm)] text-[var(--cr-text-3)] hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)]"
                          >
                            <Edit3 className="size-3" />
                          </button>
                          {isEdited ? (
                            <button
                              type="button"
                              aria-label={`Reset ${field.label}`}
                              title="Reset to agent proposal"
                              onClick={() =>
                                setDraftValues((prev) => ({
                                  ...prev,
                                  [field.key]: field.after,
                                }))
                              }
                              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-[var(--cr-radius-sm)] text-[var(--cr-text-3)] hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)]"
                            >
                              <RotateCcw className="size-3" />
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <footer className="flex flex-col gap-3 border-t border-[var(--cr-border)] bg-[var(--cr-surface-2)]/40 px-4 py-3">
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-medium text-[var(--cr-text-2)]">
            Decision rationale
            {requireReason ? (
              <span className="ml-1 text-[var(--cr-danger)]">*</span>
            ) : (
              <span className="ml-1 text-[var(--cr-text-3)]">
                ({requireReasonOnReject ? "required to reject" : "optional"})
              </span>
            )}
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="Record policy verification, edit notes, or rejection reason..."
            className="w-full resize-y rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2.5 py-1.5 text-xs text-[var(--cr-text)] placeholder:text-[var(--cr-text-3)] focus:border-[var(--cr-accent)] focus:outline-none"
          />
          {validationError ? (
            <p role="alert" className="flex items-center gap-1 text-[11px] text-[var(--cr-danger)]">
              <AlertTriangle className="size-3 shrink-0" />
              {validationError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--cr-text-3)]">
            {hasEdits
              ? "Human edits will be recorded separately from the agent proposal."
              : "Approving commits the exact proposed mutation to the ledger."}
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={handleReject}
              className="border-[var(--cr-danger)]/35 text-[var(--cr-danger)] hover:bg-[var(--cr-danger-bg)]"
            >
              <X className="size-3.5" aria-hidden="true" />
              Reject
            </Button>
            <Button
              variant="primary"
              size="sm"
              pending={pending}
              onClick={handlePrimaryApprove}
            >
              <Check className="size-3.5" aria-hidden="true" />
              {hasEdits ? "Edit & Approve" : "Approve"}
            </Button>
          </div>
        </div>
      </footer>
    </section>
  );
}

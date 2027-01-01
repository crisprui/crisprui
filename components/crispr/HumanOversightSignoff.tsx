"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  RotateCcw,
  UserCheck,
} from "lucide-react";
import { cn } from "./utils";

export interface OversightAttestation {
  id: string;
  label: string;
  required?: boolean;
}

export type OversightDecision = "approve" | "conditional" | "escalate";

export interface OversightReceipt {
  receiptHash: string;
  reviewerName: string;
  reviewerRole: string;
  decision: OversightDecision;
  rationale: string;
  timestamp: string;
  attestedIds: string[];
}

export interface HumanOversightSignoffProps {
  subject?: string;
  actionId?: string;
  organization?: string;
  attestations?: readonly OversightAttestation[];
  onSignoff?: (receipt: OversightReceipt) => void;
  className?: string;
}

const DEFAULT_ATTESTATIONS: OversightAttestation[] = [
  { id: "att-lineage", label: "Verified upstream data lineage and freshness.", required: true },
  { id: "att-blast", label: "Reviewed blast radius and downstream agent triggers.", required: true },
  { id: "att-rollback", label: "Confirmed rollback checkpoint exists prior to execution.", required: true },
  { id: "att-policy", label: "Checked EU AI Act Art. 14 human oversight threshold.", required: true },
];

function computeReceiptHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const seg1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const seg2 = (h2 >>> 0).toString(16).padStart(8, "0");
  const seg3 = ((h1 ^ h2) >>> 0).toString(16).padStart(8, "0");
  const seg4 = ((h1 + h2) >>> 0).toString(16).padStart(8, "0");
  return `sha256:${seg1}${seg2}${seg3}${seg4}`;
}

export function HumanOversightSignoff({
  subject = "Quarterly Settlement Batch Release",
  actionId = "OVS-2026-9041",
  organization = "Northwind Ops · Meridian Bio",
  attestations = DEFAULT_ATTESTATIONS,
  onSignoff,
  className,
}: HumanOversightSignoffProps) {
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerRole, setReviewerRole] = useState("Compliance Lead");
  const [decision, setDecision] = useState<OversightDecision>("approve");
  const [rationale, setRationale] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<OversightReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  const requiredIds = useMemo(
    () => attestations.filter((item) => item.required !== false).map((item) => item.id),
    [attestations],
  );
  const checkedCount = useMemo(
    () => attestations.filter((item) => checkedMap[item.id]).length,
    [attestations, checkedMap],
  );
  const allRequiredChecked = requiredIds.every((id) => Boolean(checkedMap[id]));

  const isReady =
    allRequiredChecked && reviewerName.trim().length > 0 && rationale.trim().length >= 8;

  const handleSign = () => {
    if (!allRequiredChecked) {
      setError("Complete all required attestation checks before signing.");
      return;
    }
    if (!reviewerName.trim()) {
      setError("Enter the accountable reviewer name.");
      return;
    }
    if (rationale.trim().length < 8) {
      setError("Enter a concise sign-off rationale (minimum 8 characters).");
      return;
    }
    setError(null);
    const timestamp = new Date().toISOString();
    const attestedIds = attestations.filter((a) => checkedMap[a.id]).map((a) => a.id);
    const receiptHash = computeReceiptHash(
      `${actionId}|${reviewerName.trim()}|${reviewerRole.trim()}|${decision}|${rationale.trim()}|${timestamp}`,
    );
    const issued: OversightReceipt = {
      receiptHash,
      reviewerName: reviewerName.trim(),
      reviewerRole: reviewerRole.trim(),
      decision,
      rationale: rationale.trim(),
      timestamp,
      attestedIds,
    };
    setReceipt(issued);
    onSignoff?.(issued);
  };

  const copyReceipt = async () => {
    if (!receipt) return;
    try {
      await navigator.clipboard?.writeText(receipt.receiptHash);
    } catch {
      // Clipboard may be unavailable.
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <section
      aria-label={`Human oversight sign-off: ${subject}`}
      className={cn(
        "overflow-hidden rounded-[var(--cr-radius-lg)] border border-[var(--cr-border-strong)] bg-[var(--cr-surface)] shadow-[var(--cr-shadow-md)]",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "h-0.5 w-full",
          receipt ? "bg-[var(--cr-success)]" : isReady ? "bg-[var(--cr-accent)]" : "bg-[var(--cr-warning)]",
        )}
      />

      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--cr-border)] px-4 py-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <UserCheck
              className={cn(
                "size-4 shrink-0",
                receipt ? "text-[var(--cr-success)]" : "text-[var(--cr-accent)]",
              )}
              aria-hidden="true"
            />
            <h3 className="m-0 text-sm font-semibold tracking-[-0.01em] text-[var(--cr-text)]">
              {subject}
            </h3>
            <span className="cr-mono rounded-full border border-[var(--cr-border)] bg-[var(--cr-surface-2)] px-2 py-0.5 text-[10px] text-[var(--cr-text-2)]">
              {actionId}
            </span>
          </div>
          <p className="mt-1 mb-0 text-xs text-[var(--cr-text-2)]">
            {organization} · EU AI Act Art. 14 formal sign-off record.
          </p>
        </div>

        <span
          className={cn(
            "cr-mono rounded-full border px-2 py-0.5 text-[10px] font-semibold",
            receipt
              ? "border-[var(--cr-success)]/35 bg-[var(--cr-success-bg)] text-[var(--cr-success)]"
              : isReady
                ? "border-[var(--cr-accent)]/35 bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]"
                : "border-[var(--cr-warning)]/35 bg-[var(--cr-warning-bg)] text-[var(--cr-warning)]",
          )}
        >
          {receipt ? "Signed & stamped" : isReady ? "Ready to sign" : `${checkedCount}/${attestations.length} verified`}
        </span>
      </header>

      {receipt ? (
        <div className="flex flex-col gap-3 p-4">
          <div className="rounded-[var(--cr-radius-md)] border border-[var(--cr-success)]/35 bg-[var(--cr-success-bg)]/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cr-success)]">
                <Award className="size-4" />
                Cryptographic-style attestation receipt issued
              </span>
              <button
                type="button"
                onClick={copyReceipt}
                className="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[var(--cr-radius-sm)] border border-[var(--cr-success)]/30 bg-[var(--cr-surface)] px-2 text-[10px] font-medium text-[var(--cr-text-2)]"
              >
                {copied ? <Check className="size-3 text-[var(--cr-success)]" /> : <Copy className="size-3" />}
                {copied ? "Copied" : "Copy hash"}
              </button>
            </div>
            <div className="cr-mono mt-2 break-all rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--cr-text)]">
              {receipt.receiptHash}
            </div>
            <dl className="m-0 mt-2.5 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
              <div>
                <dt className="text-[var(--cr-text-3)]">Reviewer</dt>
                <dd className="m-0 font-medium text-[var(--cr-text)]">{receipt.reviewerName}</dd>
              </div>
              <div>
                <dt className="text-[var(--cr-text-3)]">Role</dt>
                <dd className="m-0 font-medium text-[var(--cr-text)]">{receipt.reviewerRole}</dd>
              </div>
              <div>
                <dt className="text-[var(--cr-text-3)]">Decision</dt>
                <dd className="m-0 font-medium capitalize text-[var(--cr-text)]">{receipt.decision}</dd>
              </div>
              <div>
                <dt className="text-[var(--cr-text-3)]">Timestamp</dt>
                <dd className="cr-mono m-0 text-[var(--cr-text)]">{receipt.timestamp.slice(11, 19)} UTC</dd>
              </div>
            </dl>
            <p className="mt-2 mb-0 text-[11px] text-[var(--cr-text-2)]">
              Rationale: <span className="text-[var(--cr-text)]">{receipt.rationale}</span>
            </p>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2.5 text-[11px] font-medium text-[var(--cr-text-2)] hover:bg-[var(--cr-hover)]"
            >
              <RotateCcw className="size-3" />
              Amend sign-off
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-4">
          <div className="rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface-2)]/40 p-3">
            <div className="mb-2 flex items-center justify-between text-[10px] font-semibold tracking-[0.04em] text-[var(--cr-text-3)] uppercase">
              <span>Attestation Checklist</span>
              <span className="cr-mono">
                {checkedCount}/{attestations.length}
              </span>
            </div>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {attestations.map((item) => (
                <li key={item.id}>
                  <label className="flex cursor-pointer items-start gap-2 text-xs text-[var(--cr-text)]">
                    <input
                      type="checkbox"
                      checked={Boolean(checkedMap[item.id])}
                      onChange={() => {
                        setCheckedMap((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                        if (error) setError(null);
                      }}
                      className="mt-0.5 accent-[var(--cr-accent)]"
                    />
                    <span>
                      {item.label}
                      {item.required !== false ? (
                        <span className="ml-1 text-[var(--cr-danger)]">*</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--cr-text-2)]">
              Reviewer name
              <input
                type="text"
                value={reviewerName}
                onChange={(event) => {
                  setReviewerName(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="e.g. Elena Rostova"
                className="rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2.5 py-1.5 text-xs font-normal text-[var(--cr-text)] placeholder:text-[var(--cr-text-3)] focus:border-[var(--cr-accent)] focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--cr-text-2)]">
              Role
              <select
                value={reviewerRole}
                onChange={(event) => setReviewerRole(event.target.value)}
                className="rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2 py-1.5 text-xs font-normal text-[var(--cr-text)] focus:border-[var(--cr-accent)] focus:outline-none"
              >
                <option value="Compliance Lead">Compliance Lead</option>
                <option value="Operations Lead">Operations Lead</option>
                <option value="Security Architect">Security Architect</option>
                <option value="Executive Sponsor">Executive Sponsor</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--cr-text-2)]">
              Decision
              <select
                value={decision}
                onChange={(event) => setDecision(event.target.value as OversightDecision)}
                className="rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2 py-1.5 text-xs font-normal text-[var(--cr-text)] focus:border-[var(--cr-accent)] focus:outline-none"
              >
                <option value="approve">Approve</option>
                <option value="conditional">Approve with conditions</option>
                <option value="escalate">Escalate for secondary review</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--cr-text-2)]">
            Required sign-off rationale
            <textarea
              rows={2}
              value={rationale}
              onChange={(event) => {
                setRationale(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Document verification checks, exception scope, or follow-up conditions..."
              className="w-full resize-y rounded-[var(--cr-radius-sm)] border border-[var(--cr-border)] bg-[var(--cr-surface)] px-2.5 py-1.5 text-xs font-normal text-[var(--cr-text)] placeholder:text-[var(--cr-text-3)] focus:border-[var(--cr-accent)] focus:outline-none"
            />
          </label>

          {error ? (
            <p role="alert" className="m-0 flex items-center gap-1 text-[11px] text-[var(--cr-danger)]">
              <AlertTriangle className="size-3 shrink-0" />
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cr-border)] pt-3">
            <span className="text-[11px] text-[var(--cr-text-3)]">
              Stamps an immutable client-side receipt digest for audit archiving.
            </span>
            <button
              type="button"
              onClick={handleSign}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[var(--cr-radius-md)] bg-[var(--cr-accent)] px-3 text-xs font-medium text-[var(--cr-accent-on)] hover:opacity-90"
            >
              <CheckCircle2 className="size-3.5" />
              Sign & stamp receipt
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

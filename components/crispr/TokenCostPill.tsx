import { Coins } from "lucide-react";
import { cn } from "./utils";

export interface TokenCostPillProps {
  /** Total tokens consumed (or input + output if provided). */
  tokens?: number;
  inputTokens?: number;
  outputTokens?: number;
  /** Cost in USD. */
  costUsd: number;
  /** Optional budget ceiling in USD to render a utilization micro-bar. */
  budgetUsd?: number;
  live?: boolean;
  className?: string;
}

function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(2)}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(count >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(count));
}

function formatUsd(amount: number): string {
  if (amount === 0) return "$0.00";
  if (amount < 0.001) return "<$0.001";
  if (amount < 1) return `$${amount.toFixed(4)}`;
  return `$${amount.toFixed(2)}`;
}

export function TokenCostPill({
  tokens,
  inputTokens,
  outputTokens,
  costUsd,
  budgetUsd,
  live = false,
  className,
}: TokenCostPillProps) {
  const totalTokens = tokens ?? (inputTokens ?? 0) + (outputTokens ?? 0);
  const ratio =
    budgetUsd && budgetUsd > 0 ? Math.min(100, Math.max(0, (costUsd / budgetUsd) * 100)) : null;

  const toneBar =
    ratio === null
      ? ""
      : ratio >= 90
        ? "bg-[var(--cr-danger)]"
        : ratio >= 75
          ? "bg-[var(--cr-warning)]"
          : "bg-[var(--cr-accent)]";

  const toneBorder =
    ratio !== null && ratio >= 90
      ? "border-[var(--cr-danger)]/35 bg-[var(--cr-danger-bg)]/60"
      : ratio !== null && ratio >= 75
        ? "border-[var(--cr-warning)]/35 bg-[var(--cr-warning-bg)]/60"
        : "border-[var(--cr-border)] bg-[var(--cr-surface)]";

  const title =
    inputTokens !== undefined || outputTokens !== undefined
      ? `Input: ${inputTokens ?? 0} tok · Output: ${outputTokens ?? 0} tok · Cost: ${formatUsd(costUsd)}${budgetUsd ? ` of ${formatUsd(budgetUsd)}` : ""}`
      : `${totalTokens} tokens · ${formatUsd(costUsd)}${budgetUsd ? ` of ${formatUsd(budgetUsd)}` : ""}`;

  return (
    <span
      title={title}
      className={cn(
        "cr-mono inline-flex shrink-0 items-center gap-2 rounded-[var(--cr-radius-full)] border px-2.5 py-1 text-[11px] whitespace-nowrap text-[var(--cr-text)] shadow-[var(--cr-shadow-sm)]",
        toneBorder,
        className,
      )}
    >
      <span className="inline-flex items-center gap-1 text-[var(--cr-text-2)]">
        {live ? (
          <span
            aria-hidden="true"
            className="size-1.5 animate-pulse rounded-full bg-[var(--cr-accent)]"
          />
        ) : (
          <Coins className="size-3 shrink-0 text-[var(--cr-text-3)]" aria-hidden="true" />
        )}
        <span>{formatTokens(totalTokens)} tok</span>
      </span>

      <span aria-hidden="true" className="h-3 w-px bg-[var(--cr-border-strong)]" />

      <span className="font-medium text-[var(--cr-text)]">{formatUsd(costUsd)}</span>

      {ratio !== null ? (
        <span className="flex items-center gap-1.5">
          <span
            role="progressbar"
            aria-label="Budget utilization"
            aria-valuenow={Math.round(ratio)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-10 overflow-hidden rounded-full bg-[var(--cr-surface-2)]"
          >
            <span
              className={cn("block h-full rounded-full transition-all duration-300", toneBar)}
              style={{ width: `${ratio}%` }}
            />
          </span>
          <span className="text-[10px] text-[var(--cr-text-3)]">{Math.round(ratio)}%</span>
        </span>
      ) : null}
    </span>
  );
}

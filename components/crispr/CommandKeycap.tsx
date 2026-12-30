import { Fragment, type ReactNode } from "react";
import { cn } from "./utils";

export type CommandKeycapSize = "xs" | "sm" | "md";
export type CommandKeycapVariant = "default" | "subtle" | "inverse";

export interface CommandKeycapProps {
  /** Chord keys (e.g. `["⌘", "K"]` or `"Alt+1"`). */
  keys: readonly string[] | string;
  /** Optional glyph rendered between keys (e.g. "+"). */
  separator?: ReactNode;
  size?: CommandKeycapSize;
  variant?: CommandKeycapVariant;
  /** Accessible description for screen readers. */
  label?: string;
  className?: string;
}

const SIZE_CLASSES: Record<CommandKeycapSize, string> = {
  xs: "min-w-4 h-4 px-1 text-[10px]",
  sm: "min-w-5 h-5 px-1.5 text-[10px]",
  md: "min-w-6 h-6 px-2 text-[11px]",
};

const VARIANT_CLASSES: Record<CommandKeycapVariant, string> = {
  default:
    "border-[var(--cr-border-strong)] border-b-[var(--cr-border-strong)] bg-[var(--cr-surface)] text-[var(--cr-text-2)] shadow-[var(--cr-shadow-sm)]",
  subtle:
    "border-[var(--cr-border)] border-b-[var(--cr-border)] bg-[var(--cr-surface-2)] text-[var(--cr-text-2)]",
  inverse:
    "border-white/20 border-b-white/30 bg-white/10 text-[var(--cr-rail-fg)]",
};

function normalizeKeys(keys: readonly string[] | string): string[] {
  if (typeof keys !== "string") return [...keys];
  if (keys.trim() === "+") return ["+"];
  return keys
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Monospace keyboard shortcut chord pill with crisp hairline raised keycap
 * styling across light, dark, and high-contrast rail surfaces.
 */
export function CommandKeycap({
  keys,
  separator = null,
  size = "sm",
  variant = "default",
  label,
  className,
}: CommandKeycapProps) {
  const parts = normalizeKeys(keys);
  if (parts.length === 0) return null;

  return (
    <span
      aria-label={label}
      className={cn("inline-flex shrink-0 items-center gap-0.5 align-middle", className)}
    >
      {parts.map((key, index) => (
        <Fragment key={`${key}-${index}`}>
          {index > 0 && separator !== null ? (
            <span
              aria-hidden="true"
              className="px-0.5 text-[10px] text-[var(--cr-text-3)]"
            >
              {separator}
            </span>
          ) : null}
          <kbd
            className={cn(
              "cr-mono inline-flex shrink-0 items-center justify-center rounded-[var(--cr-radius-sm)] border border-b-2 leading-none font-medium select-none",
              SIZE_CLASSES[size],
              VARIANT_CLASSES[variant],
            )}
          >
            {key}
          </kbd>
        </Fragment>
      ))}
    </span>
  );
}

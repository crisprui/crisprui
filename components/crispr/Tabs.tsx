"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "./utils";

export interface TabItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
  disabled?: boolean;
  content?: ReactNode;
}

export interface TabsProps {
  items: readonly TabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  variant?: "line" | "pill";
  size?: "sm" | "md";
  fullWidth?: boolean;
  ariaLabel?: string;
  className?: string;
  listClassName?: string;
  panelClassName?: string;
  /** Optional custom content renderer instead of `item.content`. */
  children?: (activeValue: string) => ReactNode;
}

export function Tabs({
  items,
  value,
  defaultValue,
  onValueChange,
  variant = "line",
  size = "md",
  fullWidth = false,
  ariaLabel = "Tabs",
  className,
  listClassName,
  panelClassName,
  children,
}: TabsProps) {
  const prefix = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const firstEnabled = items.find((item) => !item.disabled)?.value ?? items[0]?.value ?? "";
  const [internal, setInternal] = useState(defaultValue ?? firstEnabled);
  const isControlled = value !== undefined;
  const active = isControlled ? value : internal;

  const setActive = (next: string) => {
    if (!isControlled) setInternal(next);
    onValueChange?.(next);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const enabledIndices = items
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx >= 0);
    if (enabledIndices.length === 0) return;

    const pos = enabledIndices.indexOf(currentIndex);
    let targetIndex: number | null = null;

    if (event.key === "ArrowRight") {
      targetIndex = enabledIndices[(pos + 1) % enabledIndices.length]!;
    } else if (event.key === "ArrowLeft") {
      targetIndex = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length]!;
    } else if (event.key === "Home") {
      targetIndex = enabledIndices[0]!;
    } else if (event.key === "End") {
      targetIndex = enabledIndices[enabledIndices.length - 1]!;
    }

    if (targetIndex === null) return;
    event.preventDefault();
    const targetItem = items[targetIndex]!;
    setActive(targetItem.value);
    listRef.current
      ?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [targetIndex]?.focus();
  };

  const activeItem = items.find((item) => item.value === active);
  const panelContent = children ? children(active) : activeItem?.content;

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          "flex min-w-0 items-center overflow-x-auto [scrollbar-width:none]",
          variant === "line" && "gap-1 border-b border-[var(--cr-border)]",
          variant === "pill" &&
            "gap-0.5 rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface-2)] p-0.5",
          listClassName,
        )}
      >
        {items.map((item, index) => {
          const isSelected = item.value === active;
          return (
            <button
              key={item.value}
              id={`${prefix}-tab-${item.value}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${prefix}-panel-${item.value}`}
              tabIndex={isSelected ? 0 : -1}
              disabled={item.disabled}
              onClick={() => setActive(item.value)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap transition-colors duration-[var(--cr-duration-fast)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45",
                fullWidth && "flex-1",
                size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-[13px]",
                variant === "line" && [
                  "-mb-px border-b-2",
                  isSelected
                    ? "border-[var(--cr-accent)] text-[var(--cr-text)]"
                    : "border-transparent text-[var(--cr-text-2)] hover:text-[var(--cr-text)]",
                ],
                variant === "pill" && [
                  "rounded-[var(--cr-radius-sm)]",
                  isSelected
                    ? "bg-[var(--cr-surface)] text-[var(--cr-text)] shadow-[var(--cr-shadow-sm)]"
                    : "text-[var(--cr-text-2)] hover:text-[var(--cr-text)]",
                ],
              )}
            >
              {item.icon ? <span className="shrink-0 opacity-80">{item.icon}</span> : null}
              <span>{item.label}</span>
              {item.count !== undefined ? (
                <span
                  className={cn(
                    "cr-mono inline-flex min-w-4 items-center justify-center rounded-[var(--cr-radius-full)] px-1 text-[10px] leading-4",
                    isSelected
                      ? "bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]"
                      : "bg-[var(--cr-hover)] text-[var(--cr-text-3)]",
                  )}
                >
                  {item.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {panelContent !== undefined ? (
        <div
          id={`${prefix}-panel-${active}`}
          role="tabpanel"
          aria-labelledby={`${prefix}-tab-${active}`}
          className={cn("min-w-0 pt-3", panelClassName)}
        >
          {panelContent}
        </div>
      ) : null}
    </div>
  );
}

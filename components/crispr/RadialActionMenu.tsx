"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Compass, X } from "lucide-react";
import { cn } from "./utils";

export type RadialActionTone = "default" | "accent" | "danger";

export interface RadialActionOption {
  id: string;
  label: string;
  icon?: ReactNode;
  tone?: RadialActionTone;
  shortcut?: string;
  disabled?: boolean;
  onSelect: () => void;
}

export interface RadialActionMenuProps {
  open: boolean;
  anchor: { x: number; y: number } | null;
  options: readonly RadialActionOption[];
  onClose: () => void;
  centerLabel?: string;
  radius?: number;
  className?: string;
}

const DEFAULT_RADIUS = 120;
const EDGE_PADDING = 72;

function firstEnabledIndex(options: readonly RadialActionOption[]): number {
  const idx = options.findIndex((option) => !option.disabled);
  return idx >= 0 ? idx : 0;
}

function stepEnabledIndex(
  options: readonly RadialActionOption[],
  from: number,
  direction: 1 | -1,
): number {
  if (options.length === 0) return 0;
  for (let offset = 1; offset <= options.length; offset += 1) {
    const candidate = (from + direction * offset + options.length) % options.length;
    if (!options[candidate]?.disabled) return candidate;
  }
  return from;
}

/**
 * Orbital radial quick-action menu positioned at a pointer or element anchor.
 * Clamps strictly inside viewport bounds and supports arrow, shortcut, Enter/Space,
 * Escape, Tab, and backdrop dismiss interactions.
 */
export function RadialActionMenu({
  open,
  anchor,
  options,
  onClose,
  centerLabel,
  radius = DEFAULT_RADIUS,
  className,
}: RadialActionMenuProps) {
  const [activeIndex, setActiveIndex] = useState(() => firstEnabledIndex(options));
  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 720,
  }));

  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const visible = open && anchor !== null && options.length > 0;

  const dismiss = useCallback((restoreFocus: boolean) => {
    const prev = returnFocusRef.current;
    returnFocusRef.current = null;
    onCloseRef.current();
    if (restoreFocus && prev && prev.isConnected) {
      requestAnimationFrame(() => prev.focus({ preventScroll: true }));
    }
  }, []);

  const optionsRef = useRef(options);
  optionsRef.current = options;

  const anchorX = anchor?.x ?? null;
  const anchorY = anchor?.y ?? null;

  useEffect(() => {
    if (!visible) return;
    if (document.activeElement instanceof HTMLElement) {
      returnFocusRef.current = document.activeElement;
    }
    setActiveIndex(firstEnabledIndex(optionsRef.current));
    setViewport({ width: window.innerWidth, height: window.innerHeight });

    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      dismiss(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [visible, anchorX, anchorY, dismiss]);

  useEffect(() => {
    if (!visible) return;
    const node = itemRefs.current[activeIndex];
    if (node) node.focus({ preventScroll: true });
    else menuRef.current?.focus({ preventScroll: true });
  }, [visible, activeIndex, anchorX, anchorY]);

  const effectiveRadius = useMemo(() => {
    const maxFit = Math.max(76, Math.floor((Math.min(viewport.width, viewport.height) - EDGE_PADDING * 2) / 2));
    return Math.min(radius, maxFit);
  }, [radius, viewport.width, viewport.height]);

  const center = useMemo(() => {
    if (!anchor) return { x: 0, y: 0 };
    const padX = effectiveRadius + EDGE_PADDING;
    const padY = effectiveRadius + EDGE_PADDING;
    const x =
      viewport.width <= padX * 2
        ? viewport.width / 2
        : Math.min(Math.max(anchor.x, padX), viewport.width - padX);
    const y =
      viewport.height <= padY * 2
        ? viewport.height / 2
        : Math.min(Math.max(anchor.y, padY), viewport.height - padY);
    return { x, y };
  }, [anchor, effectiveRadius, viewport.width, viewport.height]);

  const positions = useMemo(
    () =>
      options.map((option, index) => {
        const angle = ((-90 + (360 / options.length) * index) * Math.PI) / 180;
        return {
          option,
          x: Math.cos(angle) * effectiveRadius,
          y: Math.sin(angle) * effectiveRadius,
        };
      }),
    [options, effectiveRadius],
  );

  const selectOption = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;
      dismiss(true);
      option.onSelect();
    },
    [options, dismiss],
  );

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => stepEnabledIndex(options, prev, 1));
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => stepEnabledIndex(options, prev, -1));
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectOption(activeIndex);
      return;
    }
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      dismiss(true);
      return;
    }
    if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key.length === 1) {
      const key = event.key.toLowerCase();
      const customIdx = options.findIndex(
        (opt) => !opt.disabled && opt.shortcut?.trim().toLowerCase() === key,
      );
      if (customIdx >= 0) {
        event.preventDefault();
        selectOption(customIdx);
        return;
      }
      if (/^[1-9]$/.test(key)) {
        const numericIdx = Number(key) - 1;
        if (numericIdx < options.length && !options[numericIdx]?.disabled) {
          event.preventDefault();
          selectOption(numericIdx);
        }
      }
    }
  };

  if (!visible || !anchor) return null;

  const activePos = positions[activeIndex];
  const ringDiameter = effectiveRadius * 2;
  const svgSize = ringDiameter + 24;
  const svgCenter = svgSize / 2;

  return (
    <div className={cn("fixed inset-0 z-50 select-none", className)}>
      {/* Backdrop scrim */}
      <div
        aria-hidden="true"
        onClick={() => dismiss(false)}
        className="absolute inset-0 bg-[var(--cr-bg)]/55 backdrop-blur-[2px] transition-opacity duration-[var(--cr-duration-fast)]"
      />

      {/* Orbital container anchored at clamped viewport center */}
      <div
        ref={menuRef}
        role="menu"
        tabIndex={-1}
        aria-label={centerLabel ?? "Quick actions"}
        onKeyDown={handleKeyDown}
        onKeyUp={(event) => {
          if (event.key === " ") event.preventDefault();
        }}
        style={{
          left: center.x,
          top: center.y,
        }}
        className="fixed -translate-x-1/2 -translate-y-1/2 focus:outline-none"
      >
        {/* Hairline orbit ring and active spoke */}
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
        >
          <circle
            cx={svgCenter}
            cy={svgCenter}
            r={effectiveRadius}
            fill="none"
            stroke="var(--cr-border-strong)"
            strokeWidth="1"
            strokeDasharray="3 4"
            opacity="0.75"
          />
          <circle
            cx={svgCenter}
            cy={svgCenter}
            r={Math.max(40, effectiveRadius * 0.42)}
            fill="var(--cr-surface)"
            fillOpacity="0.45"
            stroke="var(--cr-border)"
            strokeWidth="1"
          />
          {activePos && !activePos.option.disabled ? (
            <line
              x1={svgCenter}
              y1={svgCenter}
              x2={svgCenter + activePos.x}
              y2={svgCenter + activePos.y}
              stroke="var(--cr-accent)"
              strokeWidth="1.5"
              strokeOpacity="0.7"
            />
          ) : null}
        </svg>

        {/* Center hub */}
        <button
          type="button"
          aria-label="Close radial action menu"
          title="Close (Esc)"
          onClick={() => dismiss(true)}
          className="relative z-10 flex size-[76px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full border border-[var(--cr-border-strong)] bg-[var(--cr-surface)] px-2 text-center shadow-[var(--cr-shadow-lg)] transition-colors duration-[var(--cr-duration-fast)] hover:border-[var(--cr-accent)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none"
        >
          {centerLabel ? (
            <>
              <span className="max-w-full truncate text-[10px] font-semibold tracking-[0.02em] text-[var(--cr-text)]">
                {centerLabel}
              </span>
              <X className="size-3 text-[var(--cr-text-3)]" aria-hidden="true" />
            </>
          ) : (
            <Compass className="size-5 text-[var(--cr-accent)]" aria-hidden="true" />
          )}
        </button>

        {/* Orbital action nodes */}
        {positions.map(({ option, x, y }, index) => {
          const isActive = index === activeIndex && !option.disabled;
          const tone = option.tone ?? "default";
          const shortcutHint = option.shortcut ?? (index < 9 ? String(index + 1) : undefined);

          return (
            <button
              key={option.id}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={option.disabled}
              aria-current={isActive ? "true" : undefined}
              onClick={() => selectOption(index)}
              onMouseEnter={() => {
                if (!option.disabled) setActiveIndex(index);
              }}
              style={{
                transform: `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px))`,
              }}
              className={cn(
                "absolute top-1/2 left-1/2 z-20 flex min-w-[84px] max-w-[132px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[var(--cr-radius-lg)] border px-2.5 py-2 text-center shadow-[var(--cr-shadow-md)] transition-[background-color,border-color,color,box-shadow] duration-[var(--cr-duration-fast)] focus:outline-none disabled:pointer-events-none disabled:opacity-40",
                tone === "default" &&
                  "border-[var(--cr-border-strong)] bg-[var(--cr-surface)] text-[var(--cr-text)]",
                tone === "accent" &&
                  "border-[var(--cr-accent)]/40 bg-[var(--cr-accent-soft)] text-[var(--cr-accent)]",
                tone === "danger" &&
                  "border-[var(--cr-danger)]/40 bg-[var(--cr-danger-bg)] text-[var(--cr-danger)]",
                isActive &&
                  tone !== "danger" &&
                  "border-[var(--cr-accent)] bg-[var(--cr-surface)] text-[var(--cr-accent)] ring-2 ring-[var(--cr-accent)]/50 shadow-[var(--cr-shadow-lg)]",
                isActive &&
                  tone === "danger" &&
                  "border-[var(--cr-danger)] ring-2 ring-[var(--cr-danger)]/45 shadow-[var(--cr-shadow-lg)]",
              )}
            >
              {option.icon ? (
                <span className="flex size-5 items-center justify-center [&>svg]:size-4">
                  {option.icon}
                </span>
              ) : null}
              <span className="w-full truncate text-[11px] font-medium leading-tight">
                {option.label}
              </span>
              {shortcutHint ? (
                <kbd
                  aria-hidden="true"
                  className="cr-mono absolute -top-1.5 -right-1.5 flex min-w-[16px] items-center justify-center rounded-[var(--cr-radius-sm)] border border-[var(--cr-border-strong)] bg-[var(--cr-surface-2)] px-1 text-[9px] font-medium text-[var(--cr-text-2)]"
                >
                  {shortcutHint}
                </kbd>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

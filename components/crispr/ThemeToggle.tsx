"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "./utils";

export type CrispTheme = "light" | "dark";

export interface ThemeToggleProps {
  theme?: CrispTheme;
  defaultTheme?: CrispTheme;
  onThemeChange?: (theme: CrispTheme) => void;
  storageKey?: string;
  variant?: "icon" | "button";
  size?: "sm" | "md";
  className?: string;
}

export function ThemeToggle({
  theme,
  defaultTheme = "light",
  onThemeChange,
  storageKey = "crispr-ui-theme",
  variant = "icon",
  size = "md",
  className,
}: ThemeToggleProps) {
  const [internalTheme, setInternalTheme] = useState<CrispTheme>(defaultTheme);
  const isControlled = theme !== undefined;
  const activeTheme = isControlled ? theme : internalTheme;

  useEffect(() => {
    if (isControlled) {
      document.documentElement.dataset.theme = theme;
      return;
    }

    let resolved: CrispTheme =
      document.documentElement.dataset.theme === "dark"
        ? "dark"
        : document.documentElement.dataset.theme === "light"
          ? "light"
          : defaultTheme;

    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored === "light" || stored === "dark") resolved = stored;
    } catch {
      // Storage may be unavailable in sandboxed or private contexts.
    }

    document.documentElement.dataset.theme = resolved;
    setInternalTheme(resolved);

    const observer = new MutationObserver(() => {
      const attr = document.documentElement.dataset.theme;
      if (attr === "light" || attr === "dark") {
        setInternalTheme(attr);
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, [defaultTheme, isControlled, storageKey, theme]);

  const isDark = activeTheme === "dark";

  const toggle = () => {
    const next: CrispTheme = isDark ? "light" : "dark";
    if (!isControlled) {
      setInternalTheme(next);
      document.documentElement.dataset.theme = next;
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // Ignore storage write errors.
      }
    }
    onThemeChange?.(next);
  };

  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={isDark}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[var(--cr-radius-md)] border border-[var(--cr-border)] bg-[var(--cr-surface)] text-[var(--cr-text-2)] transition-colors duration-[var(--cr-duration-fast)] hover:border-[var(--cr-border-strong)] hover:bg-[var(--cr-hover)] hover:text-[var(--cr-text)] focus-visible:ring-2 focus-visible:ring-[var(--cr-accent)] focus-visible:outline-none",
        variant === "icon" && (size === "sm" ? "size-7" : "size-8"),
        variant === "button" &&
          (size === "sm" ? "h-7 gap-1.5 px-2.5 text-xs font-medium" : "h-8 gap-1.5 px-3 text-[13px] font-medium"),
        className,
      )}
    >
      {isDark ? (
        <Sun className="size-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Moon className="size-3.5 shrink-0" aria-hidden="true" />
      )}
      {variant === "button" ? <span>{isDark ? "Light" : "Dark"}</span> : null}
    </button>
  );
}

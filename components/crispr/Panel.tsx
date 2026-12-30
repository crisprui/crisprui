import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "./utils";

export interface PanelProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function Panel({ className, children, ...rest }: PanelProps) {
  return (
    <section
      className={cn(
        "flex flex-col overflow-hidden rounded-[var(--cr-radius-lg)] border border-[var(--cr-border)] bg-[var(--cr-surface)] text-[var(--cr-text)] shadow-[var(--cr-shadow-sm)]",
        className,
      )}
      {...rest}
    >
      {children}
    </section>
  );
}

export interface PanelHeaderProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  titleAs?: "h1" | "h2" | "h3" | "h4";
  children?: ReactNode;
}

export function PanelHeader({
  title,
  description,
  actions,
  titleAs: Title = "h3",
  className,
  children,
  ...rest
}: PanelHeaderProps) {
  return (
    <header
      className={cn(
        "flex items-start justify-between gap-3 border-b border-[var(--cr-border)] bg-[var(--cr-surface)] px-4 py-3",
        className,
      )}
      {...rest}
    >
      {children ? (
        children
      ) : (
        <>
          <div className="min-w-0 flex-1">
            {title ? (
              <Title className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[var(--cr-text)]">
                {title}
              </Title>
            ) : null}
            {description ? (
              <p className="mt-0.5 text-xs text-[var(--cr-text-2)]">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-1.5">{actions}</div> : null}
        </>
      )}
    </header>
  );
}

export interface PanelBodyProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  children: ReactNode;
}

export function PanelBody({
  padded = true,
  className,
  children,
  ...rest
}: PanelBodyProps) {
  return (
    <div
      className={cn("min-w-0 flex-1", padded && "p-4", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface PanelFooterProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function PanelFooter({ className, children, ...rest }: PanelFooterProps) {
  return (
    <footer
      className={cn(
        "flex items-center justify-between gap-2 border-t border-[var(--cr-border)] bg-[var(--cr-surface-2)]/60 px-4 py-2.5 text-xs text-[var(--cr-text-2)]",
        className,
      )}
      {...rest}
    >
      {children}
    </footer>
  );
}

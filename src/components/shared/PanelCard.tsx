import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PanelCardProps {
  id?: string;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  header?: ReactNode;
  footer?: ReactNode;
  footerStrip?: boolean;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * Unified v2 surface card with crisp 1px border, zero drop shadow, and optional
 * Reference 3 style #F8F9FB footer strip for inner structural texture.
 */
export function PanelCard({
  id,
  ariaLabelledBy,
  ariaLabel,
  header,
  footer,
  footerStrip = false,
  children,
  className,
  bodyClassName,
}: PanelCardProps) {
  return (
    <section
      id={id}
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      className={cn(
        "s04-card flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {header && (
        <div className="shrink-0 px-5 pt-5 pb-0 sm:px-6 sm:pt-6">{header}</div>
      )}

      <div className={cn("min-w-0 flex-1 px-5 py-5 sm:px-6", bodyClassName)}>
        {children}
      </div>

      {footer && (
        <div
          className={cn(
            "shrink-0 border-t border-border-subtle",
            footerStrip
              ? "bg-surface-subtle"
              : "px-5 py-3.5 sm:px-6"
          )}
        >
          {footer}
        </div>
      )}
    </section>
  );
}

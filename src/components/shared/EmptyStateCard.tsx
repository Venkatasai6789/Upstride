import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateCardProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  action?: ReactNode;
  variant?: "card" | "inset";
  className?: string;
}

/**
 * Honest, calm empty-state panel (Design System §20).
 * Explains missing or unpublished records cleanly without displaying fake zeros.
 */
export function EmptyStateCard({
  title,
  description,
  icon: Icon = Inbox,
  action,
  variant = "card",
  className,
}: EmptyStateCardProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        variant === "card"
          ? "rounded-[12px] border border-border bg-surface px-6 py-10"
          : "rounded-[10px] border border-border bg-surface-subtle px-5 py-8",
        className
      )}
    >
      <div className="mb-3 flex size-10 items-center justify-center rounded-[10px] border border-border bg-surface text-icon">
        <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-text-primary">{title}</h3>
      <p className="mt-1 max-w-md text-[13px] leading-5 text-text-supporting">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

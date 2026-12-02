import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "purple"
  | "neutral";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-success-bg text-success border-success-border",
  warning: "bg-warning-bg text-warning border-warning-border",
  danger: "bg-danger-bg text-danger border-danger-border",
  info: "bg-info-bg text-info border-info-border",
  purple: "bg-purple-bg text-purple border-purple-border",
  neutral: "bg-surface-track text-text-secondary border-border",
};

const DOT_CLASSES: Record<StatusTone, string> = {
  success: "bg-success-viz",
  warning: "bg-warning-viz",
  danger: "bg-danger-viz",
  info: "bg-info-viz",
  purple: "bg-brand-500",
  neutral: "bg-text-supporting",
};

export interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  icon?: LucideIcon;
  showDot?: boolean;
  className?: string;
}

/**
 * Refined editorial low-chroma status pill aligned with S04 v3 palette.
 * Always pairs semantic tint + accessible AA text (never colour alone).
 */
export function StatusBadge({
  tone,
  label,
  icon: Icon,
  showDot = false,
  className,
}: StatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium leading-4 tracking-[-0.005em]",
        TONE_CLASSES[tone],
        className
      )}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASSES[tone])}
        />
      )}
      {Icon && (
        <Icon className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      <span>{label}</span>
    </Badge>
  );
}

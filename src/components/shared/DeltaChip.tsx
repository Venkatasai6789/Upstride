import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type DeltaTone = "positive" | "negative" | "brand" | "neutral";

export interface DeltaChipProps {
  label: string;
  tone?: DeltaTone;
  direction?: "up" | "down" | "flat" | "none";
  className?: string;
}

const TONE_STYLES: Record<DeltaTone, string> = {
  positive: "bg-success-bg text-success border border-success-border/70",
  negative: "bg-danger-bg text-danger border border-danger-border/70",
  brand: "bg-brand-050 text-brand-700 border border-brand-200/80",
  neutral: "bg-surface-track text-text-secondary border border-border",
};

/**
 * Compact delta / standing chip paired with KPI values and chart stat rail.
 * Always includes text alongside arrow direction (WCAG 2.2 AA).
 */
export function DeltaChip({
  label,
  tone = "positive",
  direction = "none",
  className,
}: DeltaChipProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-0.5 rounded-full px-2 text-[11px] leading-4 font-semibold tabular-nums whitespace-nowrap",
        TONE_STYLES[tone],
        className
      )}
    >
      {direction === "up" && (
        <ArrowUpRight className="size-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      )}
      {direction === "down" && (
        <ArrowDownRight className="size-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      )}
      {direction === "flat" && (
        <Minus className="size-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
}

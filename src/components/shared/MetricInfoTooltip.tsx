import { Info } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface MetricInfoTooltipProps {
  label: string;
  definition: string;
  periodLabel?: string;
  className?: string;
  side?: "top" | "right" | "bottom" | "left";
}

/**
 * Accessible Radix tooltip trigger explaining metric formulas, data sources,
 * and calculation periods without hiding primary instructions.
 */
export function MetricInfoTooltip({
  label,
  definition,
  periodLabel,
  className,
  side = "top",
}: MetricInfoTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`About ${label}`}
          className={cn(
            "inline-flex size-5 shrink-0 items-center justify-center rounded-[6px] text-icon transition-colors duration-150 hover:bg-surface-muted hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
            className
          )}
        >
          <Info className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent
        side={side}
        className="max-w-[270px] flex-col items-start gap-1 rounded-[10px] border border-border bg-surface p-3 text-left text-text-primary s04-popover-elevation [&>svg]:bg-surface [&>svg]:fill-surface"
      >
        <p className="text-xs font-semibold text-text-primary">{label}</p>
        <p className="text-xs leading-[18px] font-normal text-text-secondary">
          {definition}
        </p>
        {periodLabel && (
          <p className="pt-0.5 text-[11px] font-medium text-text-supporting tabular-nums">
            Scope: {periodLabel}
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

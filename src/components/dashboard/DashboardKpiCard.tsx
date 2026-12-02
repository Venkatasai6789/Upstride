import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { DeltaChip, type DeltaChipProps } from "@/components/shared/DeltaChip";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { cn } from "@/lib/utils";

export interface DashboardKpiCardProps {
  label: string;
  /** Formatted numeric value (e.g. "87.5%", "6 / 12", "#5") or null when unavailable. */
  value: string | null;
  /** Honest non-zero label shown when value is null (e.g. "Not available yet"). */
  emptyValueLabel: string;
  contextText: string;
  delta?: DeltaChipProps | null;
  microChart?: ReactNode;
  tooltipDefinition: string;
  tooltipPeriodLabel: string;
  href: string;
  className?: string;
}

/**
 * Reference 3 KPI Card anatomy:
 * - Clear label + info tooltip
 * - 36px bold tabular numeral paired with context text + DeltaChip
 * - Axis-free micro-chart pinned to the right baseline (omitted cleanly on empty states)
 * - Subtle #F8F9FB 44px footer strip linking via "See details ->"
 */
export function DashboardKpiCard({
  label,
  value,
  emptyValueLabel,
  contextText,
  delta,
  microChart,
  tooltipDefinition,
  tooltipPeriodLabel,
  href,
  className,
}: DashboardKpiCardProps) {
  const isEmpty = value === null;

  return (
    <article
      className={cn(
        "s04-card-interactive flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Card Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
        <div className="flex items-center gap-1.5">
          <h2 className="truncate text-[13px] leading-5 font-medium text-text-secondary">
            {label}
          </h2>
          <MetricInfoTooltip
            label={label}
            definition={tooltipDefinition}
            periodLabel={tooltipPeriodLabel}
          />
        </div>

        <div className="mt-3 flex min-w-0 flex-1 items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex min-h-[40px] items-baseline">
              {isEmpty ? (
                <p className="text-[18px] leading-6 font-semibold tracking-[-0.01em] text-text-secondary">
                  {emptyValueLabel}
                </p>
              ) : (
                <p className="type-kpi whitespace-nowrap">{value}</p>
              )}
            </div>

            <div className="mt-2 flex min-h-[22px] flex-wrap items-center gap-x-1.5 gap-y-1">
              <span className="truncate text-xs leading-[18px] text-text-supporting tabular-nums">
                {contextText}
              </span>
              {!isEmpty && delta && <DeltaChip {...delta} />}
            </div>
          </div>

          {!isEmpty && microChart && (
            <div className="shrink-0 self-center pt-1">{microChart}</div>
          )}
        </div>
      </div>

      {/* Clean Pure-White Hairline Footer Row (Calibrated to Reference) */}
      <Link
        to={href}
        aria-label={`See details for ${label}`}
        className="group flex h-[44px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
      >
        <span>See details</span>
        <ChevronRight
          className="size-4 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </article>
  );
}

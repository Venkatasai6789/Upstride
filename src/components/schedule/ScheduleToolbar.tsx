import { RotateCcw } from "lucide-react";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { Button } from "@/components/ui/button";
import type {
  ScheduleDeliveryFilter,
  SchedulePageSummary,
} from "@/lib/schedule";

export interface ScheduleToolbarProps {
  summary: SchedulePageSummary;
  filteredCount: number;
  deliveryFilter: ScheduleDeliveryFilter;
  onDeliveryChange: (next: ScheduleDeliveryFilter) => void;
  onResetFilters: () => void;
}

const DELIVERY_OPTIONS: readonly {
  value: ScheduleDeliveryFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Offline" },
] as const;

/**
 * S04 Schedule Filter Strip positioned cleanly above the timetable card:
 * - Preserves All / Online / Offline SegmentedControl and Reset action.
 */
export function ScheduleToolbar({
  summary,
  filteredCount,
  deliveryFilter,
  onDeliveryChange,
  onResetFilters,
}: ScheduleToolbarProps) {
  const hasActiveFilters = deliveryFilter !== "all";

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Left: Section Heading */}
      <div className="min-w-0">
        <h2 className="text-[20px] leading-[28px] font-semibold tracking-[-0.02em] text-ink">
          Class Timetable
        </h2>
      </div>

      {/* Right: Delivery Mode Filter */}
      {summary.totalCount > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            value={deliveryFilter}
            onValueChange={onDeliveryChange}
            options={DELIVERY_OPTIONS}
            ariaLabel="Filter classes by delivery mode"
            size="sm"
          />

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9 gap-1.5 px-2.5 text-[13px] text-text-secondary hover:text-ink"
            >
              <RotateCcw
                className="size-3.5"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span>Reset</span>
            </Button>
          )}
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        Showing {filteredCount} of {summary.totalCount} scheduled sessions
      </p>
    </div>
  );
}

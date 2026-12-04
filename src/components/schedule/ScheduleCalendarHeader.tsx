import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ScheduleViewMode } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export interface ScheduleCalendarHeaderProps {
  asOfDateIso: string;
  headingTitle: string;
  subtitleLine: string;
  viewMode: ScheduleViewMode;
  isOnTodayPeriod: boolean;
  onNavigatePeriod: (direction: -1 | 1) => void;
  onJumpToday: () => void;
  onViewModeChange: (next: ScheduleViewMode) => void;
}

const VIEW_MODE_OPTIONS: readonly {
  value: ScheduleViewMode;
  label: string;
}[] = [
  { value: "week", label: "Week view" },
  { value: "month", label: "Month view" },
  { value: "agenda", label: "Agenda view" },
] as const;

/**
 * Clean timetable header matching the redesigned Schedule layout:
 * - Left: Bold date range title
 * - Right: Joined `[ ← | Today | → ]` stepper + `[ Week view ⌄ ]` dropdown
 */
export function ScheduleCalendarHeader({
  headingTitle,
  viewMode,
  isOnTodayPeriod,
  onNavigatePeriod,
  onJumpToday,
  onViewModeChange,
}: ScheduleCalendarHeaderProps) {
  const periodUnit = viewMode === "month" ? "month" : "week";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-surface px-5 py-4.5 sm:px-6">
      <h3 className="min-w-0 truncate text-[18px] leading-6 font-bold tracking-[-0.015em] text-ink">
        {headingTitle}
      </h3>

      <div className="flex flex-wrap items-center gap-2.5">
        {viewMode !== "agenda" && (
          <div
            role="group"
            aria-label={`Navigate ${periodUnit}s`}
            className="inline-flex h-[38px] items-center divide-x divide-border overflow-hidden rounded-[10px] border border-border bg-surface"
          >
            <button
              type="button"
              onClick={() => onNavigatePeriod(-1)}
              aria-label={`Previous ${periodUnit}`}
              className="inline-flex h-full items-center justify-center px-3 text-text-supporting transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-600"
            >
              <ArrowLeft className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onJumpToday}
              aria-pressed={isOnTodayPeriod}
              className={cn(
                "inline-flex h-full items-center justify-center px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-600",
                isOnTodayPeriod
                  ? "bg-surface-subtle text-ink"
                  : "text-ink hover:bg-surface-subtle"
              )}
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => onNavigatePeriod(1)}
              aria-label={`Next ${periodUnit}`}
              className="inline-flex h-full items-center justify-center px-3 text-text-supporting transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-brand-600"
            >
              <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        )}

        <Select
          value={viewMode}
          onValueChange={(value) => onViewModeChange(value as ScheduleViewMode)}
        >
          <SelectTrigger
            aria-label="Select schedule view"
            className="h-[38px] min-w-[140px] rounded-[10px] border-border bg-surface px-3.5 text-[13px] font-semibold text-ink hover:bg-surface-subtle"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectGroup>
              {VIEW_MODE_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="text-[13px] font-medium"
                >
                  {opt.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

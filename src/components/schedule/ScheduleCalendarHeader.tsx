import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTileParts } from "@/lib/formatters";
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
 * Reference-calibrated top header inside the Schedule calendar card:
 * - Left: Square mini calendar badge (`DEC / 01` matching `JAN / 8` reference tile)
 *   paired with period heading and date range / session summary.
 * - Right: Joined `[ ← | Today | → ]` stepper control + `[ Week view ⌄ ]` selector.
 */
export function ScheduleCalendarHeader({
  asOfDateIso,
  headingTitle,
  subtitleLine,
  viewMode,
  isOnTodayPeriod,
  onNavigatePeriod,
  onJumpToday,
  onViewModeChange,
}: ScheduleCalendarHeaderProps) {
  const { day, month } = formatDateTileParts(asOfDateIso);
  const periodUnit = viewMode === "month" ? "month" : "week";

  return (
    <div className="flex flex-wrap items-center justify-between gap-3.5 bg-surface px-4 py-4 sm:px-6">
      {/* Left: Mini Calendar Tile + Period Title & Subtitle */}
      <div className="flex min-w-0 items-center gap-3.5">
        <div
          aria-hidden="true"
          className="s04-control-depth flex size-[46px] shrink-0 flex-col overflow-hidden rounded-[10px] border border-border bg-surface tabular-nums"
        >
          <span className="flex h-[17px] items-center justify-center border-b border-border bg-surface-subtle text-[9.5px] leading-none font-bold tracking-[0.06em] text-brand-700">
            {month}
          </span>
          <span className="flex flex-1 items-center justify-center text-[16px] leading-none font-bold text-ink">
            {day}
          </span>
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-[17px] leading-[22px] font-semibold tracking-[-0.015em] text-ink">
            {headingTitle}
          </h3>
          <p className="mt-0.5 text-[12px] leading-[17px] text-text-supporting tabular-nums sm:truncate sm:text-[12.5px] sm:leading-[18px]">
            {subtitleLine}
          </p>
        </div>
      </div>

      {/* Right: Joined [ ← | Today | → ] Control + View Selector */}
      <div className="flex flex-wrap items-center gap-2.5">
        {viewMode !== "agenda" && (
          <div
            role="group"
            aria-label={`Navigate ${periodUnit}s`}
            className="s04-control-depth inline-flex h-9 items-center divide-x divide-border overflow-hidden rounded-[8px] border border-border bg-surface"
          >
            <button
              type="button"
              onClick={() => onNavigatePeriod(-1)}
              aria-label={`Previous ${periodUnit}`}
              className="flex h-full w-9 items-center justify-center text-icon transition-colors duration-150 hover:bg-surface-subtle hover:text-ink active:bg-surface-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
            >
              <ArrowLeft
                className="size-4"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onJumpToday}
              aria-current={isOnTodayPeriod ? "date" : undefined}
              className={cn(
                "inline-flex h-full items-center gap-1.5 px-3.5 text-[13px] font-medium transition-colors duration-150 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600",
                isOnTodayPeriod
                  ? "bg-surface-subtle/80 text-ink"
                  : "text-text-primary hover:bg-surface-subtle hover:text-brand-700"
              )}
            >
              <span>Today</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigatePeriod(1)}
              aria-label={`Next ${periodUnit}`}
              className="flex h-full w-9 items-center justify-center text-icon transition-colors duration-150 hover:bg-surface-subtle hover:text-ink active:bg-surface-muted focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
            >
              <ArrowRight
                className="size-4"
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
          </div>
        )}

        <Select
          value={viewMode}
          onValueChange={(value) => onViewModeChange(value as ScheduleViewMode)}
        >
          <SelectTrigger
            aria-label="Select schedule calendar view"
            className="s04-control-depth h-9 min-w-[130px] rounded-[8px] border-border bg-surface px-3 text-[13px] font-medium text-ink transition-colors hover:border-border-strong hover:bg-surface-subtle"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectGroup>
              {VIEW_MODE_OPTIONS.map((opt) => (
                <SelectItem
                  key={opt.value}
                  value={opt.value}
                  className="text-[13px]"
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

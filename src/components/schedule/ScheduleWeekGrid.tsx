import { useState } from "react";
import { CalendarOff } from "lucide-react";
import { ScheduleSessionBlock } from "@/components/schedule/ScheduleSessionBlock";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import type {
  EnrichedScheduleSession,
  WeekTimetableDay,
  WeekTimetableLayout,
} from "@/lib/schedule";
import { cn } from "@/lib/utils";

export interface ScheduleWeekGridProps {
  layout: WeekTimetableLayout;
  selectedSessionId: string | null;
  hasActiveFilters: boolean;
  onSelectSession: (item: EnrichedScheduleSession) => void;
  onNavigateWeek: (direction: -1 | 1) => void;
  onJumpToday: () => void;
  onResetFilters: () => void;
}

const HOUR_ROW_HEIGHT_PX = 150;

/**
 * Reference-Calibrated Weekly Timetable Grid:
 * - Desktop & Tablet (>= 640px):
 *   - Top-left corner cell with `< >` quick week steppers
 *   - Mon–Sun header row (`30 MON`, `01 TUE`, `02 WED`, ...) with crisp `Today` highlight
 *   - Left time gutter (`5 PM` – `9 PM` dynamic evening range) + subtle hour lines
 *   - Full-column diagonal strike-off hatching on unscheduled days
 *   - Precisely scaled session cards with Coordinator + Google Meet / Room tags
 * - Mobile (< 640px):
 *   - Clean 7-day pill strip + full-width single-day hourly timeline
 *     (never squashes columns into illegible strips)
 */
export function ScheduleWeekGrid({
  layout,
  selectedSessionId,
  hasActiveFilters,
  onSelectSession,
  onJumpToday,
  onResetFilters,
}: ScheduleWeekGridProps) {
  const [mobileDayIso, setMobileDayIso] = useState<string>("");

  const defaultMobileDay: WeekTimetableDay =
    layout.days.find((d) => d.isToday) ??
    layout.days.find((d) => d.blocks.length > 0) ??
    layout.days[0];

  const activeMobileDay: WeekTimetableDay =
    layout.days.find((d) => d.isoDate === mobileDayIso) ?? defaultMobileDay;

  const totalBodyHeight = layout.hours.length * HOUR_ROW_HEIGHT_PX;
  const endHourLabel =
    layout.endHour === 24
      ? "12 AM"
      : layout.endHour > 12
        ? `${layout.endHour - 12} PM`
        : layout.endHour === 12
          ? "12 PM"
          : `${layout.endHour} AM`;

  const dynamicGridCols = `76px ${layout.days
    .map((d) =>
      d.blocks.length > 0 ? "minmax(250px, 1.7fr)" : "minmax(115px, 0.8fr)"
    )
    .join(" ")}`;

  return (
    <div className="min-w-0 border-t border-border">
      {/* Mobile (< 640px): Clean Day Selector Strip + Single-Day Hourly Timetable */}
      <div className="flex flex-col sm:hidden">
        <div
          role="tablist"
          aria-label="Select day of week"
          className="grid grid-cols-7 gap-1 border-b border-border bg-surface-subtle/70 px-2.5 py-2.5"
        >
          {layout.days.map((day) => {
            const isActive = day.isoDate === activeMobileDay.isoDate;
            return (
              <button
                key={`mob-tab-${day.isoDate}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setMobileDayIso(day.isoDate)}
                className={cn(
                  "flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[8px] border text-center transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600",
                  isActive
                    ? "border-brand-300 bg-surface font-semibold text-brand-700 s04-control-depth"
                    : "border-transparent text-text-secondary hover:bg-surface/70"
                )}
              >
                <span className="text-[10px] font-semibold tracking-[0.04em] uppercase">
                  {day.weekdayShort.slice(0, 3)}
                </span>
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                    day.isToday && "bg-brand-600 font-bold text-white"
                  )}
                >
                  {day.dayNumber}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Mobile Day Hourly Grid */}
        <div className="px-3 py-3">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink tabular-nums">
              {activeMobileDay.weekdayShort}, {formatDate(activeMobileDay.isoDate)}
              {activeMobileDay.isToday && (
                <span className="ml-2 inline-flex items-center rounded-full bg-brand-050 px-2 py-0.5 text-[10.5px] font-semibold text-brand-700">
                  Today
                </span>
              )}
            </p>
            <span className="text-[11px] text-text-supporting tabular-nums">
              {activeMobileDay.isUnscheduledDay
                ? "No class scheduled"
                : `${activeMobileDay.sessions.length} ${activeMobileDay.sessions.length === 1 ? "session" : "sessions"}`}
            </span>
          </div>

          <div
            style={{ height: `${Math.max(420, totalBodyHeight - 80)}px` }}
            className="relative flex overflow-hidden rounded-[10px] border border-border bg-surface"
          >
            {/* Mobile Left Time Rail */}
            <div className="relative w-[56px] shrink-0 border-r border-border bg-surface">
              {layout.hours.map((hr, idx) => (
                <div
                  key={`mob-hr-${hr.hour24}`}
                  style={{ top: `${hr.topPercent}%` }}
                  className="absolute inset-x-0 flex justify-end pr-2"
                >
                  <span
                    className={cn(
                      "text-[11px] font-medium text-text-supporting tabular-nums",
                      idx === 0 ? "pt-2" : "-translate-y-1/2 bg-surface px-1"
                    )}
                  >
                    {hr.label}
                  </span>
                </div>
              ))}
              <span className="absolute right-2 bottom-1.5 text-[11px] font-medium text-text-supporting tabular-nums">
                {endHourLabel}
              </span>
            </div>

            {/* Mobile Single-Day Slot Body */}
            <div className="relative min-w-0 flex-1 bg-surface">
              {layout.hours.map((hr, idx) => (
                <div
                  key={`mob-line-${hr.hour24}`}
                  style={{ top: `${hr.topPercent}%` }}
                  className={cn(
                    "pointer-events-none absolute inset-x-0",
                    idx > 0 && "border-t border-border-subtle"
                  )}
                />
              ))}

              {activeMobileDay.isUnscheduledDay ? (
                <div className="relative z-[1] flex h-full items-center justify-center p-4 text-center">
                  <div className="rounded-[10px] border border-border bg-surface/95 px-4 py-3 s04-control-depth">
                    <p className="text-xs font-semibold text-text-primary">
                      No classes scheduled
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-supporting">
                      {activeMobileDay.weekdayShort} has no Section S04 training
                      slot this week.
                    </p>
                  </div>
                </div>
              ) : activeMobileDay.blocks.length === 0 ? (
                <div className="relative z-[1] flex h-full items-center justify-center p-4 text-center">
                  <p className="text-xs text-text-supporting">
                    No sessions match active filters on this day.
                  </p>
                </div>
              ) : (
                activeMobileDay.blocks.map((block) => (
                  <div
                    key={`mob-blk-${block.item.session.id}`}
                    style={{
                      top: `calc(${block.topPercent}% + 3px)`,
                      height: `calc(${block.heightPercent}% - 6px)`,
                      left: `calc(${(block.laneIndex / block.laneCount) * 100}% + 6px)`,
                      width: `calc(${100 / block.laneCount}% - 12px)`,
                    }}
                    className="absolute z-[2]"
                  >
                    <ScheduleSessionBlock
                      item={block.item}
                      isSelected={selectedSessionId === block.item.session.id}
                      onSelect={onSelectSession}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tablet & Desktop (>= 640px): Dynamic-Width 7-Column Timetable Grid */}
      <div className="s04-timeline-scroll hidden w-full min-w-0 overflow-x-auto sm:block">
        <div className="min-w-[900px]">
          {/* Header Row: Time Gutter + MON–SUN Date Headers */}
          <div
            style={{ gridTemplateColumns: dynamicGridCols }}
            className="grid border-b border-border bg-surface-subtle"
          >
            <div className="sticky left-0 z-20 border-r border-border bg-surface-subtle" />

            {layout.days.map((day) => (
              <div
                key={`hdr-${day.isoDate}`}
                className={cn(
                  "relative flex items-center justify-center gap-1.5 border-l border-border py-3.5 px-2 first:border-l-0",
                  day.isToday && "bg-brand-050 text-brand-700"
                )}
              >
                {day.isToday && (
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-brand-600"
                  />
                )}
                <span
                  className={cn(
                    "truncate text-[12px] leading-4 tracking-[0.06em] uppercase tabular-nums",
                    day.isToday
                      ? "font-bold text-brand-700"
                      : day.blocks.length > 0
                        ? "font-semibold text-ink"
                        : "font-semibold text-text-supporting"
                  )}
                >
                  {day.headerLabel}
                </span>
                {day.isToday && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-px h-[2px] bg-brand-600"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Timetable Body: Time Gutter + 7 Day Columns */}
          <div
            style={{
              height: `${totalBodyHeight}px`,
              gridTemplateColumns: dynamicGridCols,
            }}
            className="grid bg-surface"
          >
            {/* Left Time Axis Gutter */}
            <div className="sticky left-0 z-20 relative border-r border-border bg-surface">
              {layout.hours.map((hr, idx) => (
                <div
                  key={`axis-${hr.hour24}`}
                  style={{ top: `${hr.topPercent}%` }}
                  className="pointer-events-none absolute inset-x-0 flex justify-end pr-3.5"
                >
                  <span
                    className={cn(
                      "text-[12px] leading-4 font-medium text-text-supporting tabular-nums",
                      idx === 0
                        ? "pt-2"
                        : "-translate-y-1/2 bg-surface px-1"
                    )}
                  >
                    {hr.label}
                  </span>
                </div>
              ))}
              <span className="pointer-events-none absolute right-3.5 bottom-2 text-[12px] leading-4 font-medium text-text-supporting tabular-nums">
                {endHourLabel}
              </span>
            </div>

            {/* 7 Day Columns */}
            {layout.days.map((day) => {
              const hourFraction = 100 / layout.hours.length;

              return (
                <div
                  key={`col-${day.isoDate}`}
                  role="region"
                  aria-label={`${day.weekdayShort}, ${formatDate(day.isoDate)}${day.isToday ? " (Today)" : ""}`}
                  className={cn(
                    "relative border-l border-border",
                    day.isToday ? "bg-[#fbfbff]" : "bg-surface"
                  )}
                >
                  {/* Horizontal Hourly Gridlines */}
                  {layout.hours.map((hr, idx) => (
                    <div
                      key={`grid-${day.isoDate}-${hr.hour24}`}
                      style={{
                        top: `${hr.topPercent}%`,
                        height: `${hourFraction}%`,
                      }}
                      className={cn(
                        "pointer-events-none absolute inset-x-0 z-[1]",
                        idx > 0 && "border-t border-border"
                      )}
                    />
                  ))}

                  {/* Current Time Line when asOfDate time sits inside grid range */}
                  {day.isToday && layout.nowTopPercent !== null && (
                    <div
                      aria-hidden="true"
                      style={{ top: `${layout.nowTopPercent}%` }}
                      className="pointer-events-none absolute inset-x-0 z-[3] flex items-center"
                    >
                      <span className="-ml-1 size-2 rounded-full bg-brand-600" />
                      <span className="h-[2px] flex-1 bg-brand-600" />
                    </div>
                  )}

                  {/* Positioned Scheduled Session Blocks */}
                  {day.blocks.map((block) => (
                    <div
                      key={`blk-${block.item.session.id}`}
                      style={{
                        top: `calc(${block.topPercent}% + 4px)`,
                        height: `calc(${block.heightPercent}% - 8px)`,
                        left: `calc(${(block.laneIndex / block.laneCount) * 100}% + 8px)`,
                        width: `calc(${100 / block.laneCount}% - 16px)`,
                      }}
                      className="absolute z-[2]"
                    >
                      <ScheduleSessionBlock
                        item={block.item}
                        isSelected={selectedSessionId === block.item.session.id}
                        onSelect={onSelectSession}
                      />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quiet Inline Notice when this week has 0 visible sessions */}
      {layout.totalVisibleCount === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-surface-subtle/70 px-4 py-3 text-xs text-text-supporting sm:px-6">
          <div className="flex items-center gap-2">
            <CalendarOff
              className="size-4 shrink-0 text-icon"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span>
              {hasActiveFilters
                ? `No sessions match your active filters during ${layout.dateRangeLabel}.`
                : `No Section S04 sessions are scheduled during ${layout.dateRangeLabel}.`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onResetFilters}
              >
                Reset filters
              </Button>
            )}
            {!layout.hasTodayInRange && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={onJumpToday}
              >
                Jump to Today
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

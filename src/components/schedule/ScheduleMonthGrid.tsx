import { useState } from "react";
import { MapPin, Video } from "lucide-react";
import { ScheduleStatusPill } from "@/components/schedule/ScheduleStatusPill";
import { formatDate, formatTimeRange } from "@/lib/formatters";
import type {
  EnrichedScheduleSession,
  MonthCalendarCell,
  MonthCalendarLayout,
} from "@/lib/schedule";
import { cn } from "@/lib/utils";

export interface ScheduleMonthGridProps {
  layout: MonthCalendarLayout;
  selectedSessionId: string | null;
  onSelectSession: (item: EnrichedScheduleSession) => void;
}

const WEEKDAY_HEADER_LABELS = [
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
  "SUN",
] as const;

/**
 * Full 7-Column Month Calendar View:
 * - Shares the exact diagonal unscheduled hatching and card palette of the Week Timetable.
 * - Desktop/Tablet (`>= 640px`): Rich calendar cells displaying coordinator & platform/room tag.
 * - Mobile (`< 640px`): Interactive compact grid + selected day session detail list below.
 */
export function ScheduleMonthGrid({
  layout,
  selectedSessionId,
  onSelectSession,
}: ScheduleMonthGridProps) {
  const [selectedMobileIso, setSelectedMobileIso] = useState<string>("");

  const allCells = layout.weeks.flat();
  const defaultMobileCell: MonthCalendarCell =
    allCells.find((c) => c.isToday) ??
    allCells.find((c) => c.isCurrentMonth && c.sessions.length > 0) ??
    allCells.find((c) => c.isCurrentMonth) ??
    allCells[0];

  const activeMobileCell =
    allCells.find((c) => c.isoDate === selectedMobileIso) ?? defaultMobileCell;

  return (
    <div className="min-w-0 border-t border-border">
      {/* Weekday Header Strip */}
      <div className="grid grid-cols-7 border-b border-border bg-surface-subtle/75">
        {WEEKDAY_HEADER_LABELS.map((dayCode) => (
          <div
            key={dayCode}
            className="flex h-9 items-center justify-center border-r border-border-subtle px-1.5 text-[11px] font-semibold tracking-[0.04em] text-text-secondary uppercase last:border-r-0 sm:h-10 sm:text-[11.5px]"
          >
            {dayCode}
          </div>
        ))}
      </div>

      {/* Desktop & Tablet (>= 640px) 7-Column Calendar Matrix */}
      <div className="hidden divide-y divide-border sm:block">
        {layout.weeks.map((weekRow, rowIdx) => (
          <div
            key={`m-row-${rowIdx}`}
            className="grid grid-cols-7 divide-x divide-border"
          >
            {weekRow.map((cell) => (
              <div
                key={cell.isoDate}
                className={cn(
                  "relative flex min-h-[150px] min-w-0 flex-col gap-1.5 p-2.5",
                  !cell.isCurrentMonth ? "bg-[#fafbfe]" : "bg-surface"
                )}
              >
                {/* Day Number Header */}
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "inline-flex size-[26px] items-center justify-center rounded-full text-[13px] font-semibold tabular-nums",
                      cell.isToday
                        ? "bg-brand-600 text-white"
                        : cell.isCurrentMonth
                          ? "text-ink"
                          : "text-[#b5b9c8]"
                    )}
                  >
                    {cell.dayNumber}
                  </span>
                </div>

                {/* Day Sessions */}
                <div className="flex min-w-0 flex-col gap-1.5">
                  {cell.sessions.map((item) => {
                    const isOnline = item.session.deliveryMode === "online";
                    const isSelected = selectedSessionId === item.session.id;

                    return (
                      <button
                        key={`m-ses-${item.session.id}`}
                        type="button"
                        onClick={() => onSelectSession(item)}
                        className={cn(
                          "flex w-full min-w-0 flex-col gap-0.5 rounded-[8px] border px-2 py-1.5 text-left text-[12px] leading-[1.3] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600",
                          item.isCancelled
                            ? "border-[#E2E5EC] bg-[#F4F5F8] text-text-secondary"
                            : isOnline
                              ? "border-[#cfdcf6] bg-[#f0f5ff] text-[#2b4a8a] hover:bg-[#e7effe]"
                              : "border-[#f0dfb6] bg-[#fff8ea] text-[#8a5a12] hover:bg-[#fcf1da]",
                          isSelected && "ring-2 ring-brand-600"
                        )}
                      >
                        <span className="tabular-nums">
                          {formatTimeRange(
                            item.session.startTime,
                            item.session.endTime
                          )}
                        </span>
                        <b
                          className={cn(
                            "line-clamp-2 font-bold text-ink",
                            item.isCancelled && "line-through text-text-secondary"
                          )}
                        >
                          {item.session.title}
                        </b>
                        <span className="truncate text-[11px]">
                          {item.session.trainerName} ·{" "}
                          {isOnline
                            ? (item.session.meetingPlatform ?? "Google Meet")
                            : (item.session.venue ?? "Offline venue")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Mobile (< 640px) Compact Calendar Grid + Selected Day Panel */}
      <div className="flex flex-col sm:hidden">
        <div className="divide-y divide-border-subtle">
          {layout.weeks.map((weekRow, rowIdx) => (
            <div
              key={`mob-m-row-${rowIdx}`}
              className="grid grid-cols-7 divide-x divide-border-subtle"
            >
              {weekRow.map((cell) => {
                const isSelectedDay = cell.isoDate === activeMobileCell.isoDate;
                return (
                  <button
                    key={`mob-m-cell-${cell.isoDate}`}
                    type="button"
                    onClick={() => setSelectedMobileIso(cell.isoDate)}
                    aria-pressed={isSelectedDay}
                    aria-label={`${formatDate(cell.isoDate)}, ${cell.sessions.length} sessions`}
                    className={cn(
                      "relative flex min-h-[52px] flex-col items-center justify-between overflow-hidden p-1.5 transition-colors",
                      !cell.isCurrentMonth && "opacity-60",
                      isSelectedDay && "ring-2 ring-inset ring-brand-600"
                    )}
                  >
                    <span
                      className={cn(
                        "relative z-[1] flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                        cell.isToday
                          ? "bg-brand-600 font-bold text-white"
                          : "font-medium text-ink"
                      )}
                    >
                      {cell.dayNumber}
                    </span>
                    <div className="relative z-[1] flex items-center gap-0.5">
                      {cell.sessions.slice(0, 3).map((s) => (
                        <span
                          key={`dot-${s.session.id}`}
                          className={cn(
                            "size-1.5 rounded-full",
                            s.isCancelled
                              ? "bg-text-muted"
                              : s.session.deliveryMode === "online"
                                ? "bg-info-viz"
                                : "bg-warning-viz"
                          )}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Selected Day Drawer-Like Card below Mobile Month Grid */}
        <div className="border-t border-border bg-surface-subtle/60 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold text-ink tabular-nums">
              {activeMobileCell.weekdayShort}, {formatDate(activeMobileCell.isoDate)}
            </p>
            <span className="text-[11px] text-text-supporting tabular-nums">
              {activeMobileCell.sessions.length}{" "}
              {activeMobileCell.sessions.length === 1 ? "session" : "sessions"}
            </span>
          </div>

          {activeMobileCell.sessions.length === 0 ? (
            <p className="rounded-[8px] border border-border bg-surface px-3 py-2.5 text-xs text-text-supporting">
              {activeMobileCell.isUnscheduledDay
                ? "No classes scheduled on this day."
                : "No classes match the active filters."}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {activeMobileCell.sessions.map((item) => {
                const isOnline = item.session.deliveryMode === "online";
                return (
                  <button
                    key={`mob-m-ses-${item.session.id}`}
                    type="button"
                    onClick={() => onSelectSession(item)}
                    className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-surface p-3 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-text-secondary tabular-nums">
                        {formatTimeRange(
                          item.session.startTime,
                          item.session.endTime
                        )}
                      </span>
                      <ScheduleStatusPill status={item.session.status} compact />
                    </div>
                    <p className="text-[13px] font-semibold text-ink">
                      {item.session.title}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-text-secondary">
                      <span>{item.session.trainerName}</span>
                      <span className="inline-flex items-center gap-1 font-medium text-ink">
                        {isOnline ? (
                          <Video className="size-3 text-info" />
                        ) : (
                          <MapPin className="size-3 text-warning" />
                        )}
                        {item.platformTag}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

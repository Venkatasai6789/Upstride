import { CalendarDays, MapPin, Video } from "lucide-react";
import { ScheduleStatusPill } from "@/components/schedule/ScheduleStatusPill";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { Button } from "@/components/ui/button";
import {
  formatDateTileParts,
  formatDayDate,
  formatDuration,
  formatTimeRange,
} from "@/lib/formatters";
import type { AgendaWeekGroup, EnrichedScheduleSession } from "@/lib/schedule";
import { cn } from "@/lib/utils";

export interface ScheduleAgendaViewProps {
  groups: readonly AgendaWeekGroup[];
  selectedSessionId: string | null;
  hasActiveFilters: boolean;
  onSelectSession: (item: EnrichedScheduleSession) => void;
  onResetFilters: () => void;
}

/**
 * Chronological Week-Grouped Agenda View (Design System §12.3):
 * - Clean editorial rows aligned with UpcomingClassesPanel & AttendanceSheet
 * - Shows actual evening timings, coordinator, Google Meet / room tag, and safe external Join CTA
 */
export function ScheduleAgendaView({
  groups,
  selectedSessionId,
  hasActiveFilters,
  onSelectSession,
  onResetFilters,
}: ScheduleAgendaViewProps) {
  if (groups.length === 0) {
    return (
      <div className="border-t border-border p-5 sm:p-6">
        <EmptyStateCard
          variant="inset"
          icon={CalendarDays}
          title="No sessions match these filters"
          description="Clear the active delivery, status, or phase filter to view all scheduled Section S04 sessions."
          action={
            hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResetFilters}
              >
                Reset filters
              </Button>
            ) : undefined
          }
          className="min-h-[220px]"
        />
      </div>
    );
  }

  return (
    <div className="divide-y divide-border border-t border-border">
      {groups.map((week) => (
        <section
          key={week.weekKey}
          aria-label={`${week.weekLabel} (${week.dateRangeLabel})`}
          className="bg-surface"
        >
          {/* Week Group Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle/80 px-4 py-2.5 sm:px-6">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-ink tabular-nums">
                {week.weekLabel}
              </span>
              <span className="text-xs text-text-supporting tabular-nums">
                · {week.dateRangeLabel}
              </span>
            </div>
            {week.isCurrentWeek && (
              <span className="inline-flex h-5 items-center rounded-full bg-brand-100 px-2 text-[10.5px] font-semibold text-brand-700">
                Current week
              </span>
            )}
          </div>

          <ul className="divide-y divide-border-subtle">
            {week.days.flatMap((dayGroup) =>
              dayGroup.sessions.map((item) => {
                const { session } = item;
                const { day, month } = formatDateTileParts(session.date);
                const isOnline = session.deliveryMode === "online";
                const isSelected = selectedSessionId === session.id;

                return (
                  <li
                    key={`ag-${session.id}`}
                    className={cn(
                      "flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between sm:px-6",
                      isSelected
                        ? "bg-brand-050/60"
                        : "hover:bg-surface-subtle/65"
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div
                        aria-hidden="true"
                        className={cn(
                          "flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-[9px] border tabular-nums",
                          item.isToday
                            ? "border-brand-200 bg-brand-050 text-brand-700"
                            : "border-border bg-surface-subtle text-ink"
                        )}
                      >
                        <span className="text-[17px] leading-5 font-bold">
                          {day}
                        </span>
                        <span className="text-[9.5px] leading-3 font-semibold tracking-[0.05em] uppercase">
                          {month}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectSession(item)}
                            className={cn(
                              "text-left text-[14px] leading-5 font-semibold text-ink transition-colors hover:text-brand-700 focus-visible:rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                              item.isCancelled &&
                                "line-through text-text-secondary"
                            )}
                          >
                            {session.title}
                          </button>
                          <ScheduleStatusPill status={session.status} />
                          {item.isToday && !item.isCancelled && (
                            <span className="inline-flex h-[22px] items-center rounded-full bg-brand-600 px-2.5 text-[11px] font-semibold text-white">
                              Today
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-[18px] text-text-secondary tabular-nums">
                          {formatDayDate(session.date)} ·{" "}
                          {formatTimeRange(session.startTime, session.endTime)}{" "}
                          ({formatDuration(session.durationMinutes)})
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-text-secondary">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              aria-hidden="true"
                              className="inline-flex size-[18px] items-center justify-center rounded-full border border-border bg-surface-subtle text-[9px] font-bold text-ink"
                            >
                              {item.coordinatorInitials}
                            </span>
                            <span className="font-medium text-text-primary">
                              {session.trainerName}
                            </span>
                          </span>

                          <span
                            className={cn(
                              "inline-flex items-center gap-1 font-medium",
                              isOnline ? "text-info" : "text-warning"
                            )}
                          >
                            {isOnline ? (
                              <Video className="size-3.5" strokeWidth={1.9} />
                            ) : (
                              <MapPin className="size-3.5" strokeWidth={1.9} />
                            )}
                            <span>
                              {isOnline
                                ? item.platformTag
                                : session.venue ?? item.platformTag}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Safe External Join (only when online & URL ready) + Inspect */}
                    <div className="flex shrink-0 flex-wrap items-center gap-2 pl-14 sm:pl-0">
                      {item.isJoinable && (
                        <ExternalLinkButton
                          href={session.meetingUrl}
                          label="Join session"
                          platformName={session.meetingPlatform ?? "Google Meet"}
                          size="sm"
                        />
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectSession(item)}
                      >
                        Details
                      </Button>
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clock,
  Minus,
  X,
} from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { StatusBadge, type StatusTone } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatDate,
  formatDayDate,
  formatPercent,
  formatTimeRange,
  parseSafeDate,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AttendanceRecordStatus,
  TrainingSession,
} from "@/types/dashboard";

export interface WeeklyAttendanceProps {
  className?: string;
}

type CellVisualState =
  | "present"
  | "late"
  | "absent"
  | "future"
  | "not_recorded"
  | "no_session";

interface DaySlot {
  isoDate: string;
  weekdayShort: string;
  dayNumber: string;
  sessions: TrainingSession[];
  primaryState: CellVisualState;
}

const DAY_NAMES_MON_SUN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

const TILE_STYLES: Record<
  CellVisualState,
  {
    label: string;
    tileClass: string;
    swatchClass: string;
    selectedRingClass: string;
    badgeTone: StatusTone;
  }
> = {
  present: {
    label: "Present",
    tileClass: "bg-success-viz text-white border-transparent",
    swatchClass: "bg-success-viz border-transparent",
    selectedRingClass: "ring-2 ring-success-viz/65 ring-offset-2 ring-offset-surface",
    badgeTone: "success",
  },
  late: {
    label: "Late",
    tileClass: "bg-warning-bg text-warning border-warning-border",
    swatchClass: "bg-warning-bg border-warning-border",
    selectedRingClass: "ring-2 ring-warning-viz/70 ring-offset-2 ring-offset-surface",
    badgeTone: "warning",
  },
  absent: {
    label: "Absent",
    tileClass: "bg-danger-bg text-danger border-danger-border",
    swatchClass: "bg-danger-bg border-danger-border",
    selectedRingClass: "ring-2 ring-danger-viz/70 ring-offset-2 ring-offset-surface",
    badgeTone: "danger",
  },
  future: {
    label: "Scheduled",
    tileClass: "bg-brand-050 text-brand-700 border-dashed border-brand-300",
    swatchClass: "bg-brand-050 border-dashed border-brand-300",
    selectedRingClass: "ring-2 ring-brand-500/65 ring-offset-2 ring-offset-surface",
    badgeTone: "purple",
  },
  not_recorded: {
    label: "Unrecorded",
    tileClass: "bg-surface text-text-secondary border-dashed border-border-strong",
    swatchClass: "bg-surface border-dashed border-border-strong",
    selectedRingClass: "ring-2 ring-brand-500/55 ring-offset-2 ring-offset-surface",
    badgeTone: "neutral",
  },
  no_session: {
    label: "No class",
    tileClass: "bg-surface-track text-text-muted border-transparent",
    swatchClass: "bg-surface-track border-border",
    selectedRingClass: "ring-2 ring-border-strong ring-offset-2 ring-offset-surface",
    badgeTone: "neutral",
  },
};

function StateIcon({ state }: { state: CellVisualState }) {
  switch (state) {
    case "present":
      return <Check className="size-4" strokeWidth={2.4} aria-hidden="true" />;
    case "late":
      return <Clock className="size-4" strokeWidth={2.1} aria-hidden="true" />;
    case "absent":
      return <X className="size-4" strokeWidth={2.3} aria-hidden="true" />;
    case "future":
      return (
        <CalendarClock className="size-4" strokeWidth={1.9} aria-hidden="true" />
      );
    case "not_recorded":
      return (
        <CircleDashed className="size-4" strokeWidth={1.9} aria-hidden="true" />
      );
    case "no_session":
    default:
      return <Minus className="size-3.5" strokeWidth={2} aria-hidden="true" />;
  }
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getSessionVisualState(
  session: TrainingSession,
  asOfDateIso: string
): CellVisualState {
  if (session.status === "cancelled" || session.attendanceStatus === "cancelled") {
    return "no_session";
  }
  const map: Record<AttendanceRecordStatus, CellVisualState> = {
    present: "present",
    absent: "absent",
    late: "late",
    not_recorded: "not_recorded",
    cancelled: "no_session",
    future: session.date >= asOfDateIso ? "future" : "not_recorded",
  };
  return map[session.attendanceStatus];
}

function buildWeekDays(
  weekKeyMondayIso: string,
  sessions: TrainingSession[],
  asOfDateIso: string
): DaySlot[] {
  const monday = parseSafeDate(weekKeyMondayIso);
  const byDate = new Map<string, TrainingSession[]>();

  for (const s of sessions) {
    const existing = byDate.get(s.date) ?? [];
    existing.push(s);
    byDate.set(s.date, existing);
  }

  return DAY_NAMES_MON_SUN.map((weekdayShort, offset) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + offset
    );
    const isoDate = toIsoDate(d);
    const daySessions = (byDate.get(isoDate) ?? []).sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );

    const activeSessions = daySessions.filter(
      (s) => s.status !== "cancelled" && s.attendanceStatus !== "cancelled"
    );

    let primaryState: CellVisualState = "no_session";
    if (activeSessions.length > 0) {
      const states = activeSessions.map((s) =>
        getSessionVisualState(s, asOfDateIso)
      );
      if (states.includes("absent")) primaryState = "absent";
      else if (states.includes("late")) primaryState = "late";
      else if (states.includes("present")) primaryState = "present";
      else if (states.includes("not_recorded")) primaryState = "not_recorded";
      else if (states.includes("future")) primaryState = "future";
    }

    return {
      isoDate,
      weekdayShort,
      dayNumber: String(d.getDate()).padStart(2, "0"),
      sessions: daySessions,
      primaryState,
    };
  });
}

/**
 * Reference 3 compact 7-day attendance tile grid (Row 5 Left · 7 cols).
 * Replaces the sprawling 4-box summary + tall cell cards with bold tactile tiles,
 * one headline week-rate readout, week stepper, and compact inline legend.
 */
export function WeeklyAttendance({ className }: WeeklyAttendanceProps) {
  const { dataset, metrics } = usePortalData();
  const buckets = metrics.attendance.weeklyBuckets;
  const asOfDayIso = dataset.asOfDate.slice(0, 10);

  const defaultWeekIndex = useMemo(() => {
    if (buckets.length === 0) return 0;
    const activeIdx = buckets.findIndex((b) => {
      const start = parseSafeDate(b.weekKey);
      const end = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 6
      );
      return asOfDayIso >= b.weekKey && asOfDayIso <= toIsoDate(end);
    });
    return activeIdx >= 0 ? activeIdx : buckets.length - 1;
  }, [buckets, asOfDayIso]);

  const [weekIndex, setWeekIndex] = useState<number>(defaultWeekIndex);
  const clampedIndex = Math.max(0, Math.min(buckets.length - 1, weekIndex));
  const activeBucket = buckets[clampedIndex];

  const days = useMemo(() => {
    if (!activeBucket) return [];
    return buildWeekDays(activeBucket.weekKey, dataset.sessions, asOfDayIso);
  }, [activeBucket, dataset.sessions, asOfDayIso]);

  const defaultSelectedDate = useMemo(() => {
    const withSession = days.find((d) => d.sessions.length > 0);
    return withSession?.isoDate ?? days[0]?.isoDate ?? "";
  }, [days]);

  const [selectedDate, setSelectedDate] = useState<string>("");
  const activeSelectedDate = days.some((d) => d.isoDate === selectedDate)
    ? selectedDate
    : defaultSelectedDate;
  const selectedDay =
    days.find((d) => d.isoDate === activeSelectedDate) ?? null;

  if (buckets.length === 0) {
    return (
      <section
        id="weekly-attendance"
        aria-labelledby="weekly-attendance-heading"
        className={cn(
          "s04-card flex h-full min-w-0 flex-col overflow-hidden",
          className
        )}
      >
        <div className="px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
          <h2
            id="weekly-attendance-heading"
            className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
          >
            This week
          </h2>
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting">
            Daily attendance strip
          </p>
        </div>

        <div className="flex flex-1 flex-col justify-center px-5 pb-5 sm:px-6">
          <EmptyStateCard
            variant="inset"
            icon={CalendarClock}
            title="Attendance records are not available yet."
            description="Your weekly attendance tiles will appear here once classes begin and attendance is recorded."
            className="min-h-[190px]"
          />
        </div>

        <Link
          to="/attendance"
          className="group flex h-[44px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:px-6"
        >
          <span>Full attendance</span>
          <ChevronRight
            className="size-4 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
            strokeWidth={1.8}
            aria-hidden="true"
          />
        </Link>
      </section>
    );
  }

  const effectiveAttended =
    activeBucket.attended +
    (dataset.attendancePolicy.lateCountsAsPresent ? activeBucket.late : 0);

  const legendKeys: CellVisualState[] =
    activeBucket.unrecorded > 0
      ? ["present", "late", "absent", "future", "not_recorded", "no_session"]
      : ["present", "late", "absent", "future", "no_session"];

  return (
    <section
      id="weekly-attendance"
      aria-labelledby="weekly-attendance-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Header + Compact Week Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2
              id="weekly-attendance-heading"
              className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
            >
              This week
            </h2>
            <MetricInfoTooltip
              label="Weekly attendance formula"
              definition={dataset.attendancePolicy.formulaDescription}
              periodLabel={`${activeBucket.weekLabel} · ${activeBucket.dateRangeLabel}`}
            />
          </div>
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
            {activeBucket.dateRangeLabel}
          </p>
        </div>

        <div
          role="group"
          aria-label="Week navigation"
          className="inline-flex items-center gap-1 rounded-[10px] border border-border bg-surface-track p-[3px]"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Previous week"
            disabled={clampedIndex <= 0}
            onClick={() => setWeekIndex(Math.max(0, clampedIndex - 1))}
            className="size-7 rounded-[7px]"
          >
            <ChevronLeft className="size-3.5" strokeWidth={2} />
          </Button>
          <span className="inline-flex h-7 min-w-[68px] items-center justify-center rounded-[7px] border border-border/80 bg-surface px-2.5 text-center text-xs font-semibold text-ink tabular-nums s04-segment-active">
            {activeBucket.weekLabel}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Next week"
            disabled={clampedIndex >= buckets.length - 1}
            onClick={() =>
              setWeekIndex(Math.min(buckets.length - 1, clampedIndex + 1))
            }
            className="size-7 rounded-[7px]"
          >
            <ChevronRight className="size-3.5" strokeWidth={2} />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-5 px-5 pt-1 pb-5 sm:px-6">
        {/* Headline Week Rate + Summary Readout */}
        <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
          <div className="flex items-baseline gap-2.5">
            <span className="text-[28px] leading-9 font-bold tracking-[-0.025em] text-ink">
              {activeBucket.ratePercent !== null
                ? formatPercent(activeBucket.ratePercent, 0)
                : "Not recorded"}
            </span>
            <span className="text-xs text-text-supporting">
              {activeBucket.conducted > 0
                ? `week rate · ${effectiveAttended} of ${activeBucket.conducted} conducted`
                : "no conducted sessions yet"}
              {activeBucket.late > 0 ? ` · ${activeBucket.late} late` : ""}
              {activeBucket.cancelled > 0
                ? ` · ${activeBucket.cancelled} cancelled excluded`
                : ""}
            </span>
          </div>
        </div>

        {/* Reference 3 Bold 7-Column Attendance Tiles */}
        <div
          role="grid"
          aria-label={`${activeBucket.weekLabel} daily attendance`}
          className="grid grid-cols-7 gap-1.5 sm:gap-2.5"
        >
          {days.map((day) => {
            const meta = TILE_STYLES[day.primaryState];
            const isSelected = selectedDay?.isoDate === day.isoDate;

            const tileButton = (
              <button
                type="button"
                onClick={() => setSelectedDate(day.isoDate)}
                aria-pressed={isSelected}
                aria-label={`${formatDayDate(day.isoDate)}: ${meta.label}`}
                className={cn(
                  "flex h-[48px] w-full items-center justify-center rounded-[11px] border transition-[background-color,border-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 active:scale-[0.97] sm:h-[52px]",
                  meta.tileClass,
                  isSelected && meta.selectedRingClass
                )}
              >
                <StateIcon state={day.primaryState} />
              </button>
            );

            return (
              <div
                key={day.isoDate}
                className="flex min-w-0 flex-col items-center gap-1.5"
              >
                <span className="text-[11px] leading-4 font-semibold text-text-secondary sm:text-xs">
                  {day.weekdayShort}
                </span>

                <Tooltip>
                  <TooltipTrigger asChild>{tileButton}</TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-w-[250px] flex-col items-start gap-1 rounded-[10px] border border-border bg-surface p-3 text-left text-text-primary s04-popover-elevation [&>svg]:bg-surface [&>svg]:fill-surface"
                  >
                    <p className="text-xs font-semibold text-ink tabular-nums">
                      {formatDate(day.isoDate)}
                    </p>
                    {day.sessions.length === 0 ? (
                      <p className="text-xs text-text-secondary">
                        No scheduled training session
                      </p>
                    ) : (
                      day.sessions.map((s) => {
                        const sState = getSessionVisualState(s, asOfDayIso);
                        const isCancelled =
                          s.status === "cancelled" ||
                          s.attendanceStatus === "cancelled";
                        return (
                          <div
                            key={`tip-${s.id}`}
                            className="flex flex-col gap-0.5 text-xs"
                          >
                            <span className="font-medium text-ink">
                              {s.topicTitle}
                            </span>
                            <span className="text-[11px] text-text-supporting tabular-nums">
                              {formatTimeRange(s.startTime, s.endTime)} ·{" "}
                              {isCancelled
                                ? "Cancelled (excluded)"
                                : TILE_STYLES[sState].label}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </TooltipContent>
                </Tooltip>

                <span className="text-[11px] leading-4 font-medium text-text-supporting tabular-nums sm:text-xs">
                  {day.dayNumber}
                </span>
              </div>
            );
          })}
        </div>

        {/* Selected Day Compact One-Line Context + Inline Legend */}
        <div className="flex flex-col gap-3">
          {selectedDay && (
            <div
              role="region"
              aria-live="polite"
              aria-label={`Selected day ${formatDate(selectedDay.isoDate)}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-ink tabular-nums">
                  {formatDayDate(selectedDay.isoDate)}
                </span>
                <span aria-hidden="true" className="text-border-strong">
                  ·
                </span>
                <span className="truncate text-text-secondary">
                  {selectedDay.sessions.length > 0
                    ? `${selectedDay.sessions[0].topicTitle} (${formatTimeRange(
                        selectedDay.sessions[0].startTime,
                        selectedDay.sessions[0].endTime
                      )})`
                    : "No scheduled session"}
                </span>
              </div>
              <StatusBadge
                tone={TILE_STYLES[selectedDay.primaryState].badgeTone}
                label={TILE_STYLES[selectedDay.primaryState].label}
                showDot={selectedDay.primaryState !== "no_session"}
                className="shrink-0"
              />
            </div>
          )}

          <div
            aria-label="Attendance status legend"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] leading-4 text-text-supporting"
          >
            {legendKeys.map((key) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2.5 rounded-[3px] border",
                    TILE_STYLES[key].swatchClass
                  )}
                />
                <span>{TILE_STYLES[key].label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Clean Pure-White Hairline Footer Row */}
      <Link
        to="/attendance"
        className="group flex h-[44px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:px-6"
      >
        <span>Full attendance</span>
        <ChevronRight
          className="size-4 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </section>
  );
}

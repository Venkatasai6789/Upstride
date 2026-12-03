import { useMemo, useState } from "react";
import { Check, ChevronRight, Clock, Grid2x2, Minus, X } from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  ActivityMatrixCell,
  ActivityMatrixRow,
  AttendanceVisualState,
  EnrichedAttendanceSession,
} from "@/lib/attendance";
import { formatDate, formatDayDate, formatTimeRange } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface ActivityByDayMatrixProps {
  weekMatrix: readonly ActivityMatrixRow[];
  slotMatrix: readonly ActivityMatrixRow[];
  onInspectSession: (session: EnrichedAttendanceSession) => void;
  className?: string;
}

type MatrixMode = "week" | "slot";

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/**
 * Pure serene SkillHub "Activity by Day" square palette:
 * - Whisper cool-mist borderless tiles (#F3F5F8) for quiet days.
 * - Soft botanical pastel fills (#CBEFD9 mint, #FCECC2 honey, #FADAD8 blush, #ECEAFE iris)
 *   paired with subtle restrained micro-glyphs so meaning never relies on colour alone.
 */
const SQUARE_STYLES: Record<
  AttendanceVisualState,
  {
    label: string;
    cellClass: string;
    dotClass: string;
    selectedRingClass: string;
  }
> = {
  present: {
    label: "Present",
    cellClass:
      "bg-[#CEF1DC] text-[#117A58] border-transparent hover:bg-[#BBEAD0]",
    dotClass: "bg-[#8CDDB1]",
    selectedRingClass: "ring-2 ring-[#22B585] ring-offset-2 ring-offset-surface",
  },
  late: {
    label: "Late",
    cellClass:
      "bg-[#FCECC4] text-[#965E06] border-transparent hover:bg-[#F9E1A7]",
    dotClass: "bg-[#F5C557]",
    selectedRingClass: "ring-2 ring-warning-viz ring-offset-2 ring-offset-surface",
  },
  absent: {
    label: "Absent",
    cellClass:
      "bg-[#FADBD8] text-[#B8322E] border-transparent hover:bg-[#F7C7C2]",
    dotClass: "bg-[#EE8B84]",
    selectedRingClass: "ring-2 ring-danger-viz ring-offset-2 ring-offset-surface",
  },
  future: {
    label: "Scheduled",
    cellClass:
      "bg-[#F1EFFD] text-brand-700 border-dashed border-[#CBC5FA] hover:bg-[#E7E4FC]",
    dotClass: "bg-[#B4AEF9]",
    selectedRingClass: "ring-2 ring-brand-500 ring-offset-2 ring-offset-surface",
  },
  cancelled: {
    label: "Cancelled",
    cellClass:
      "bg-[#F6F7FA] text-text-supporting border-[#E6E9F0] hover:border-border-strong",
    dotClass: "bg-[#D5DAE3]",
    selectedRingClass:
      "ring-2 ring-border-strong ring-offset-2 ring-offset-surface",
  },
  not_recorded: {
    label: "Unrecorded",
    cellClass:
      "bg-surface text-text-supporting border-dashed border-border-strong",
    dotClass: "bg-border-strong",
    selectedRingClass: "ring-2 ring-brand-500 ring-offset-2 ring-offset-surface",
  },
  no_session: {
    label: "No class",
    cellClass: "bg-[#F3F5F8] text-transparent border-transparent",
    dotClass: "bg-[#ECEFF4]",
    selectedRingClass:
      "ring-2 ring-border-strong ring-offset-2 ring-offset-surface",
  },
};

function SubtleTileGlyph({ state }: { state: AttendanceVisualState }) {
  switch (state) {
    case "present":
      return (
        <Check
          className="size-3.5 opacity-75"
          strokeWidth={2.25}
          aria-hidden="true"
        />
      );
    case "late":
      return (
        <Clock
          className="size-3.5 opacity-80"
          strokeWidth={2}
          aria-hidden="true"
        />
      );
    case "absent":
      return (
        <X
          className="size-3.5 opacity-80"
          strokeWidth={2.25}
          aria-hidden="true"
        />
      );
    case "future":
      return (
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-brand-600/80"
        />
      );
    case "cancelled":
      return (
        <Minus
          className="size-3 opacity-60"
          strokeWidth={2}
          aria-hidden="true"
        />
      );
    default:
      return null;
  }
}

/**
 * SkillHub Bottom-Right "Activity by Day" serene square matrix:
 * - True 1:1 rounded pastel squares across Mon–Sun with ultra-quiet row headers.
 * - Clean hairline footer strip replaces bulky boxed banners while keeping full
 *   hover/focus tooltips and click-to-inspect Session Drawer integration.
 */
export function ActivityByDayMatrix({
  weekMatrix,
  slotMatrix,
  onInspectSession,
  className,
}: ActivityByDayMatrixProps) {
  const [matrixMode, setMatrixMode] = useState<MatrixMode>("week");
  const [selectedCellKey, setSelectedCellKey] = useState<string>("");

  const activeRows = matrixMode === "week" ? weekMatrix : slotMatrix;
  const hasAnySessions = useMemo(
    () =>
      weekMatrix.some((row) => row.cells.some((c) => c.sessions.length > 0)),
    [weekMatrix]
  );

  const defaultCell = useMemo<ActivityMatrixCell | null>(() => {
    const allCells = activeRows.flatMap((r) => r.cells);
    const todayCell = allCells.find((c) => c.isToday && c.sessions.length > 0);
    if (todayCell) return todayCell;
    const conducted = allCells.filter((c) =>
      c.sessions.some((s) => s.countsInDenominator)
    );
    if (conducted.length > 0) return conducted[conducted.length - 1];
    return allCells.find((c) => c.sessions.length > 0) ?? null;
  }, [activeRows]);

  const selectedCell = useMemo<ActivityMatrixCell | null>(() => {
    if (!selectedCellKey) return defaultCell;
    for (const row of activeRows) {
      const found = row.cells.find((c) => c.key === selectedCellKey);
      if (found) return found;
    }
    return defaultCell;
  }, [activeRows, selectedCellKey, defaultCell]);

  const primarySession = selectedCell?.sessions[0] ?? null;

  const legendStates: AttendanceVisualState[] = [
    "present",
    "late",
    "absent",
    "future",
  ];

  return (
    <section
      id="activity-by-day"
      aria-labelledby="activity-by-day-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col justify-between overflow-hidden",
        className
      )}
    >
      {/* SkillHub Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 pb-2 sm:px-6 sm:pt-6">
        <div className="flex min-w-0 items-center gap-1.5">
          <h2
            id="activity-by-day-heading"
            className="truncate text-[16px] leading-6 font-semibold tracking-[-0.015em] text-ink"
          >
            Activity by day
          </h2>
          <MetricInfoTooltip
            label="Attendance activity matrix"
            definition="Each square represents a Section S04 training day or evening start window. Hover any tile for session details, or click to inspect."
            periodLabel={
              matrixMode === "week"
                ? "Month 1 · Weeks 1–5"
                : "Evening slots (5 PM – 8 PM)"
            }
          />
        </div>

        {hasAnySessions && (
          <Select
            value={matrixMode}
            onValueChange={(v) => {
              setMatrixMode(v as MatrixMode);
              setSelectedCellKey("");
            }}
          >
            <SelectTrigger
              size="sm"
              aria-label="Switch activity matrix grouping"
              className="h-8 rounded-[9px] border-border bg-surface-subtle/80 px-3 text-xs font-medium text-text-secondary hover:border-border-strong hover:text-ink"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end">
              <SelectGroup>
                <SelectItem value="week">This Month (W1–W5)</SelectItem>
                <SelectItem value="slot">By Evening Slot</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Serene Squared Grid Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4 sm:px-6">
        {!hasAnySessions ? (
          <EmptyStateCard
            variant="inset"
            icon={Grid2x2}
            title="Attendance records are not available yet."
            description="Your day-by-day square attendance matrix will populate once Section S04 classes are scheduled and recorded."
            className="min-h-[196px]"
          />
        ) : (
          <div
            role="grid"
            aria-label={
              matrixMode === "week"
                ? "Monthly attendance by week and weekday"
                : "Attendance by evening time slot and weekday"
            }
            className="flex min-w-0 flex-col gap-2"
          >
            {activeRows.map((row) => (
              <div
                key={row.rowKey}
                role="row"
                className="grid grid-cols-[36px_repeat(7,minmax(0,1fr))] items-center gap-1.5 sm:grid-cols-[44px_repeat(7,minmax(0,1fr))] sm:gap-2"
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      role="rowheader"
                      className="truncate pr-1 text-left text-[11.5px] font-medium text-text-supporting tabular-nums"
                    >
                      {row.rowLabel}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="left">{row.rowSubLabel}</TooltipContent>
                </Tooltip>

                {row.cells.map((cell) => {
                  const meta = SQUARE_STYLES[cell.primaryState];
                  const isSelected = selectedCell?.key === cell.key;
                  const hasSessions = cell.sessions.length > 0;
                  const multiCount = cell.sessions.length;

                  const ariaTitle =
                    matrixMode === "week" && cell.isoDate
                      ? `${formatDayDate(cell.isoDate)}: ${meta.label}`
                      : `${cell.weekdayShort} ${row.rowLabel}: ${
                          hasSessions
                            ? `${multiCount} ${multiCount === 1 ? "session" : "sessions"} (${meta.label})`
                            : "No class"
                        }`;

                  return (
                    <div key={cell.key} role="gridcell" className="min-w-0">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={() => setSelectedCellKey(cell.key)}
                            aria-pressed={isSelected}
                            aria-label={ariaTitle}
                            className={cn(
                              "relative mx-auto flex aspect-square w-full max-w-[40px] items-center justify-center rounded-[9px] border transition-[background-color,border-color,transform] duration-150 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                              meta.cellClass,
                              cell.isToday &&
                                !isSelected &&
                                "ring-1 ring-brand-500/60 ring-offset-1 ring-offset-surface",
                              isSelected && meta.selectedRingClass
                            )}
                          >
                            <SubtleTileGlyph state={cell.primaryState} />
                            {matrixMode === "slot" && multiCount > 1 && (
                              <span
                                aria-hidden="true"
                                className="absolute right-1 bottom-0.5 text-[9px] leading-3 font-semibold tabular-nums opacity-75"
                              >
                                {multiCount}
                              </span>
                            )}
                          </button>
                        </TooltipTrigger>

                        <TooltipContent
                          side="top"
                          className="max-w-[252px] flex-col items-start gap-1 rounded-[11px] border border-border bg-surface p-3 text-left text-text-primary s04-popover-elevation [&>svg]:bg-surface [&>svg]:fill-surface"
                        >
                          <p className="text-xs font-semibold text-ink tabular-nums">
                            {matrixMode === "week" && cell.isoDate
                              ? formatDate(cell.isoDate)
                              : `${cell.weekdayShort} · ${row.rowSubLabel}`}
                          </p>
                          {!hasSessions ? (
                            <p className="text-xs text-text-secondary">
                              No scheduled training session
                            </p>
                          ) : (
                            cell.sessions.map((item) => (
                              <div
                                key={`sq-tip-${item.session.id}`}
                                className="flex flex-col gap-0.5 border-t border-border-subtle pt-1 first:border-t-0 first:pt-0 text-xs"
                              >
                                <span className="font-medium text-ink">
                                  {item.session.title}
                                </span>
                                <span className="text-[11px] text-text-supporting tabular-nums">
                                  {matrixMode === "slot"
                                    ? `${formatDate(item.session.date)} · `
                                    : ""}
                                  {formatTimeRange(
                                    item.session.startTime,
                                    item.session.endTime
                                  )}{" "}
                                  · {SQUARE_STYLES[item.visualState].label}
                                </span>
                              </div>
                            ))
                          )}
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  );
                })}
              </div>
            ))}

            {/* Mon – Sun Axis Labels */}
            <div
              aria-hidden="true"
              className="mt-1 grid grid-cols-[36px_repeat(7,minmax(0,1fr))] items-center gap-1.5 sm:grid-cols-[44px_repeat(7,minmax(0,1fr))] sm:gap-2"
            >
              <span />
              {WEEKDAY_HEADERS.map((day) => (
                <span
                  key={day}
                  className="text-center text-[11.5px] leading-4 font-medium text-text-supporting"
                >
                  {day}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Hairline Editorial Footer Strip (Selected Tile + Minimal Legend Dots) */}
      {hasAnySessions && (
        <div
          role="region"
          aria-live="polite"
          aria-label="Selected attendance day summary"
          className="flex min-h-[42px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border-subtle bg-surface px-5 py-2.5 text-xs sm:px-6"
        >
          <div className="flex min-w-0 items-center gap-2">
            {primarySession ? (
              <>
                <span className="shrink-0 font-medium text-ink tabular-nums">
                  {formatDayDate(primarySession.session.date)}
                </span>
                <span className="truncate text-text-supporting">
                  {primarySession.session.title}
                </span>
                <button
                  type="button"
                  onClick={() => onInspectSession(primarySession)}
                  className="inline-flex shrink-0 items-center gap-0.5 font-medium text-brand-700 transition-colors hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <span>Inspect</span>
                  <ChevronRight
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </button>
              </>
            ) : (
              <span className="text-text-supporting">
                Select any highlighted square to inspect class details
              </span>
            )}
          </div>

          <div
            aria-label="Attendance square legend"
            className="flex shrink-0 flex-wrap items-center gap-3 text-[11px] text-text-supporting"
          >
            {legendStates.map((key) => (
              <span key={key} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-[3px]",
                    SQUARE_STYLES[key].dotClass
                  )}
                />
                <span>{SQUARE_STYLES[key].label}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

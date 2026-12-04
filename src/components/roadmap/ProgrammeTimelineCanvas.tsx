import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { buildProgrammeMonthlyLayout } from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { DashboardDataset } from "@/types/dashboard";

export interface ProgrammeTimelineCanvasProps {
  dataset: DashboardDataset;
  className?: string;
}

const SCALE_OPTIONS = [{ value: "monthly", label: "Monthly" }] as const;

/**
 * Full 4-Month Programme Roadmap Canvas (`/roadmap`).
 * Renders the monthly time-scaled axis, Today hairline, and staggered
 * course span cards across the four-month placement programme.
 */
export function ProgrammeTimelineCanvas({
  dataset,
  className,
}: ProgrammeTimelineCanvasProps) {
  const layout = useMemo(
    () => buildProgrammeMonthlyLayout(dataset),
    [dataset]
  );

  return (
    <section
      id="programme-roadmap-canvas"
      aria-labelledby="programme-roadmap-heading"
      className={cn(
        "s04-card isolate flex w-full max-w-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Control strip: dates on left, Monthly view indicator on right */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface px-5 py-3.5 sm:px-6">
        <div className="min-w-0">
          <h2 id="programme-roadmap-heading" className="sr-only">
            Four-month course roadmap
          </h2>
          <p className="truncate text-[14px] leading-5 font-semibold tracking-[-0.01em] text-ink tabular-nums">
            Nov 2026 – Mar 2027
          </p>
          <p className="hidden truncate text-xs leading-4 text-text-supporting sm:block">
            4 phases
          </p>
        </div>

        <SegmentedControl
          value="monthly"
          onValueChange={() => {}}
          options={SCALE_OPTIONS}
          ariaLabel="Roadmap time scale"
          size="sm"
        />
      </div>

      {/* Screen-reader live announcement */}
      <p className="sr-only" aria-live="polite">
        Showing Monthly four-month overview
      </p>

      {/* Scrollable Horizontal Timeline Canvas */}
      <div className="s04-timeline-scroll relative w-full min-w-0 overflow-x-auto bg-surface-subtle">
        <div
          key="programme-canvas-monthly"
          style={{ width: `${layout.canvasWidth}px` }}
          className="relative min-w-full"
        >
          {/* Horizontal Month / Week Column Header Strip */}
          <div
            style={{ width: `${layout.canvasWidth}px` }}
            className="relative h-[46px] border-b border-border-subtle bg-surface"
          >
            {layout.axisColumns.map((col, idx) => (
              <div
                key={col.id}
                style={{ left: `${col.x}px`, width: `${col.width}px` }}
                className={cn(
                  "absolute inset-y-0 flex flex-col justify-center border-r border-border px-3.5",
                  col.isCurrent
                    ? "bg-brand-050/75"
                    : idx % 2 === 1
                      ? "bg-surface-subtle"
                      : "bg-surface"
                )}
              >
                <span
                  className={cn(
                    "truncate text-[12.5px] leading-4 tabular-nums",
                    col.isCurrent
                      ? "font-semibold text-brand-700"
                      : "font-medium text-text-secondary"
                  )}
                >
                  {col.label}
                </span>
                {col.sublabel && (
                  <span className="mt-0.5 truncate text-[11px] leading-3.5 text-text-supporting tabular-nums">
                    {col.sublabel}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Main Swim-Lane Body + Vertical Gridlines + Today Hairline + Course Cards */}
          <div
            style={{
              width: `${layout.canvasWidth}px`,
              height: `${layout.trackHeight}px`,
            }}
            className="relative"
          >
            {/* Background Vertical Column Gridlines */}
            {layout.axisColumns.map((col, idx) => (
              <div
                key={`grid-${col.id}`}
                aria-hidden="true"
                style={{ left: `${col.x}px`, width: `${col.width}px` }}
                className={cn(
                  "pointer-events-none absolute inset-y-0 border-r border-border/80",
                  col.isCurrent
                    ? "bg-brand-050/45"
                    : idx % 2 === 1
                      ? "bg-surface-muted/60"
                      : "bg-surface"
                )}
              />
            ))}

            {/* Crisp Vertical Today Marker */}
            {layout.todayX !== null && (
              <div
                aria-hidden="true"
                style={{ left: `${layout.todayX}px` }}
                className="pointer-events-none absolute inset-y-0 z-[2] -translate-x-1/2"
              >
                <div className="mx-auto h-full w-[1.5px] bg-brand-600/75" />
                <span className="absolute top-2 left-1/2 -translate-x-1/2 rounded-full border border-brand-200 bg-surface px-2 py-0.5 text-[10.5px] leading-3.5 font-semibold whitespace-nowrap text-brand-700 tabular-nums shadow-[var(--shadow-control)]">
                  {layout.todayLabel}
                </span>
              </div>
            )}

            {/* Interactive Course Span Cards */}
            <ol
              aria-label="Four-month training courses"
              className="relative z-[3] m-0 list-none p-0"
            >
              {layout.cards.map((card) => {
                const isCompleted = card.status === "completed";
                const isActive = card.status === "in_progress";
                const isPending = card.status === "pending_release";
                const statusLabel = isPending
                  ? "Syllabus pending release"
                  : isCompleted
                    ? "Completed"
                    : isActive
                      ? "In progress"
                      : "Upcoming";

                return (
                  <li
                    key={card.id}
                    style={{
                      left: `${card.x}px`,
                      top: `${card.y}px`,
                      width: `${card.width}px`,
                      height: `${card.height}px`,
                    }}
                    className="absolute"
                  >
                    <Link
                      to={card.href}
                      aria-label={`${card.title}, ${card.dateRangeLabel}, ${statusLabel}${card.progressPercent !== null ? `, ${card.progressPercent}% complete` : ""}. Open course roadmap.`}
                      className={cn(
                        "s04-timeline-card group flex h-full w-full flex-col justify-between gap-2 p-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                        isActive && "border-brand-300/90",
                        isPending && "border-dashed border-border-strong"
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex h-5 shrink-0 items-center rounded-[5px] border px-1.5 text-[10px] font-semibold tabular-nums",
                              isActive
                                ? "border-brand-200 bg-brand-050 text-brand-700"
                                : isCompleted
                                  ? "border-success-border bg-success-bg text-success"
                                  : "border-border bg-surface-subtle text-text-secondary"
                            )}
                          >
                            {card.sequenceTag}
                          </span>
                          <h3 className="min-w-0 truncate text-[13px] leading-5 font-semibold text-ink transition-colors duration-150 group-hover:text-brand-700">
                            {card.title}
                          </h3>
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-[11px] leading-4 font-medium text-text-secondary tabular-nums">
                          {card.dateRangeLabel}
                        </p>
                        <p className="truncate text-[10.5px] leading-4 text-text-supporting tabular-nums">
                          {card.metaLabel}
                        </p>
                      </div>

                      <div className="flex min-w-0 items-center gap-2">
                        {card.progressPercent !== null ? (
                          <>
                            <div className="h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-track">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out-snappy)]",
                                  isCompleted ? "bg-success-viz" : "bg-brand-600"
                                )}
                                style={{ width: `${card.progressPercent}%` }}
                              />
                            </div>
                            <span className="shrink-0 text-[10.5px] leading-4 font-semibold text-ink tabular-nums">
                              {card.progressPercent}% · {statusLabel}
                            </span>
                          </>
                        ) : (
                          <span aria-hidden="true" className="min-w-0 flex-1" />
                        )}
                        <ChevronRight className="size-3.5 shrink-0 text-icon transition-transform duration-150 group-hover:translate-x-0.5" strokeWidth={1.8} aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>

      {/* Pure-White Hairline Footer Strip (Matching Dashboard Cards) */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border-subtle bg-surface px-5 py-3 text-xs sm:px-6">
        <div
          aria-label="Roadmap status legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-text-supporting"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-success-viz"
            />
            <span>Completed</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-brand-600"
            />
            <span>In progress</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-chart-upcoming"
            />
            <span>Upcoming</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full border border-dashed border-border-strong bg-surface"
            />
            <span>Pending syllabus</span>
          </span>
        </div>

        <p className="text-text-supporting">
          Select any course to open its day-by-day syllabus
        </p>
      </div>
    </section>
  );
}

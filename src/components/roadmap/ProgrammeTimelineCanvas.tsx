import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { Button } from "@/components/ui/button";
import {
  buildProgrammeMonthlyLayout,
  buildProgrammeWeeklyLayout,
  type RoadmapScale,
} from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { DashboardDataset } from "@/types/dashboard";
import { TimelineMilestoneRail } from "./TimelineMilestoneRail";

export interface ProgrammeTimelineCanvasProps {
  dataset: DashboardDataset;
  scale: RoadmapScale;
  onScaleChange: (scale: RoadmapScale) => void;
  zoomDirection: "in" | "out" | null;
  className?: string;
}

const SCALE_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
] as const;

function getConnectorStroke(tone: "completed" | "active" | "upcoming"): string {
  if (tone === "completed") return "var(--color-success-viz)";
  if (tone === "active") return "var(--color-brand-300)";
  return "var(--color-border-strong)";
}

/**
 * Full 4-Month Programme Roadmap Canvas (`/roadmap`).
 * Renders Nova's horizontal time-scaled axis, date-aligned milestone flags,
 * Today hairline, staggered course/module span cards, and orthogonal SVG
 * connectors with GPU-composited Monthly <-> Weekly zoom choreography.
 */
export function ProgrammeTimelineCanvas({
  dataset,
  scale,
  onScaleChange,
  zoomDirection,
  className,
}: ProgrammeTimelineCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);

  const layout = useMemo(
    () =>
      scale === "monthly"
        ? buildProgrammeMonthlyLayout(dataset)
        : buildProgrammeWeeklyLayout(dataset),
    [dataset, scale]
  );

  // When zooming into Weekly scale, position Today comfortably inside the viewport
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    if (scale === "weekly" && layout.todayX !== null) {
      const targetLeft = Math.max(0, layout.todayX - Math.round(el.clientWidth * 0.45));
      el.scrollTo({ left: targetLeft, behavior: "auto" });
    } else if (scale === "monthly") {
      el.scrollTo({ left: 0, behavior: "auto" });
    }
  }, [scale, layout.todayX]);

  function handleStepScroll(direction: -1 | 1) {
    const el = viewportRef.current;
    if (!el) return;
    const step = scale === "weekly" ? 448 : 280;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  function handleJumpToday() {
    const el = viewportRef.current;
    if (!el || layout.todayX === null) return;
    const targetLeft = Math.max(0, layout.todayX - Math.round(el.clientWidth * 0.4));
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollTo({
      left: targetLeft,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  const zoomClass =
    zoomDirection === "in"
      ? "animate-s04-zoom-in"
      : zoomDirection === "out"
        ? "animate-s04-zoom-out"
        : "";

  return (
    <section
      id="programme-roadmap-canvas"
      aria-labelledby="programme-roadmap-heading"
      className={cn(
        "s04-card isolate flex w-full max-w-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Control strip: steppers sit with the scale switch; months live on the axis */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            role="group"
            aria-label="Scroll timeline horizontally"
            className="inline-flex items-center gap-1"
          >
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Scroll timeline earlier"
              onClick={() => handleStepScroll(-1)}
              className="size-9 rounded-[8px] border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-ink sm:size-8"
            >
              <ChevronLeft className="size-4" strokeWidth={1.9} />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Scroll timeline later"
              onClick={() => handleStepScroll(1)}
              className="size-9 rounded-[8px] border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-ink sm:size-8"
            >
              <ChevronRight className="size-4" strokeWidth={1.9} />
            </Button>
          </div>

          {layout.todayX !== null && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleJumpToday}
              className="h-9 rounded-[8px] border-border bg-surface px-3 text-xs font-medium text-ink hover:border-brand-200 hover:bg-brand-050 hover:text-brand-700 sm:h-8"
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-ink"
              />
              <span>Today</span>
            </Button>
          )}

          <div className="min-w-0 pl-1">
            <h2 id="programme-roadmap-heading" className="sr-only">
              Four-month course roadmap
            </h2>
            <p className="truncate text-[13px] leading-5 font-semibold tracking-[-0.01em] text-ink tabular-nums">
              {scale === "monthly" ? "Nov 2026 – Mar 2027" : "Weeks 1–18"}
            </p>
            <p className="hidden truncate text-[12px] leading-4 text-text-supporting sm:block">
              {scale === "monthly"
                ? "4 phases"
                : "Aptitude modules and upcoming programming phases"}
            </p>
          </div>
        </div>

        <SegmentedControl
          value={scale}
          onValueChange={onScaleChange}
          options={SCALE_OPTIONS}
          ariaLabel="Roadmap time scale"
          size="sm"
        />
      </div>

      {/* Screen-reader live announcement on scale zoom */}
      <p className="sr-only" aria-live="polite">
        Showing {scale === "monthly" ? "Monthly four-month overview" : "Weekly module and phase breakdown"}
      </p>

      {/* Scrollable Horizontal Timeline Canvas */}
      <div
        ref={viewportRef}
        className="s04-timeline-scroll relative w-full min-w-0 overflow-x-auto bg-surface-subtle"
      >
        <div
          key={`programme-canvas-${scale}`}
          style={{ width: `${layout.canvasWidth}px` }}
          className={cn("relative min-w-full", zoomClass)}
        >
          {/* Horizontal Month / Week Column Header Strip */}
          <div
            style={{ width: `${layout.canvasWidth}px` }}
            className="relative h-[46px] border-b border-border-subtle bg-surface"
          >
            {layout.axisColumns.map((col) => (
              <div
                key={col.id}
                style={{ left: `${col.x}px`, width: `${col.width}px` }}
                className={cn(
                  "absolute inset-y-0 flex flex-col justify-center border-r border-border-subtle px-3.5",
                  col.isCurrent && "bg-brand-050/45"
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

          {/* Date-Aligned Milestone Flag Rail */}
          <TimelineMilestoneRail
            flags={layout.flags}
            canvasWidth={layout.canvasWidth}
            todayX={layout.todayX}
          />

          {/* Main Swim-Lane Body + Vertical Gridlines + Today Hairline + SVG Connectors + Course Cards */}
          <div
            style={{
              width: `${layout.canvasWidth}px`,
              height: `${layout.trackHeight}px`,
            }}
            className="relative"
          >
            {/* Background Vertical Column Gridlines */}
            {layout.axisColumns.map((col) => (
              <div
                key={`grid-${col.id}`}
                aria-hidden="true"
                style={{ left: `${col.x}px`, width: `${col.width}px` }}
                className={cn(
                  "pointer-events-none absolute inset-y-0 border-r border-border-subtle/90",
                  col.isCurrent && "bg-brand-050/25"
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

            {/* Aligned Orthogonal SVG Connector Overlay */}
            <svg
              aria-hidden="true"
              focusable="false"
              width={layout.canvasWidth}
              height={layout.trackHeight}
              viewBox={`0 0 ${layout.canvasWidth} ${layout.trackHeight}`}
              className="pointer-events-none absolute inset-0 z-[1] overflow-visible"
            >
              {layout.connectors.map((conn) => {
                const stroke = getConnectorStroke(conn.tone);
                return (
                  <g key={conn.id}>
                    <path
                      d={conn.path}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={conn.dashed ? "4 4" : undefined}
                    />
                    <polygon points={conn.arrowPoints} fill={stroke} />
                  </g>
                );
              })}
            </svg>

            {/* Interactive Course & Module Span Cards */}
            <ol
              aria-label={
                scale === "monthly"
                  ? "Four-month training courses"
                  : "Weekly modules and training phases"
              }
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
                        "s04-timeline-card group flex h-full w-full flex-col justify-between gap-1.5 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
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

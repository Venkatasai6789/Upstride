import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Layers,
  MapPin,
  Video,
} from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  formatDate,
  formatShortDate,
  formatTime12h,
} from "@/lib/formatters";
import { normalizeScorePercent } from "@/lib/metrics";
import {
  buildCourseModules,
  buildCourseMonthlyLayout,
  buildCourseWeeklyDayFlow,
  type EnrichedRoadmapTopic,
  type RoadmapScale,
  type TemporalZone,
} from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { DashboardDataset, ProgrammePhase } from "@/types/dashboard";
import { TimelineMilestoneRail } from "./TimelineMilestoneRail";

export interface CourseTimelineCanvasProps {
  dataset: DashboardDataset;
  phase: ProgrammePhase;
  scale: RoadmapScale;
  onScaleChange: (scale: RoadmapScale, focusWeek?: number) => void;
  focusWeekNumber: number | null;
  zoomDirection: "in" | "out" | null;
  selectedTopicId: string | null;
  onSelectTopic: (topicId: string) => void;
  className?: string;
}

const SCALE_OPTIONS = [
  { value: "monthly", label: "Monthly" },
  { value: "weekly", label: "Weekly" },
] as const;

function getConnectorStroke(tone: "completed" | "active" | "upcoming"): string {
  switch (tone) {
    case "completed":
      return "var(--color-success-viz)";
    case "active":
      return "var(--color-brand-300)";
    case "upcoming":
    default:
      return "var(--color-border-strong)";
  }
}

function getZoneMeta(zone: TemporalZone, isToday: boolean): {
  label: string;
  nodeClass: string;
  railClass: string;
} {
  if (isToday) {
    return {
      label: "Today",
      nodeClass: "border-brand-600 bg-brand-600 text-white",
      railClass: "bg-brand-500",
    };
  }
  switch (zone) {
    case "past_completed":
      return {
        label: "Covered",
        nodeClass: "border-success-border bg-success-bg text-success",
        railClass: "bg-success-viz/60",
      };
    case "active_today":
      return {
        label: "In progress",
        nodeClass: "border-warning-border bg-warning-bg text-warning",
        railClass: "bg-brand-300",
      };
    case "upcoming_next":
    default:
      return {
        label: "Next days",
        nodeClass: "border-border-strong bg-surface text-icon",
        railClass: "border-t border-dashed border-border-strong bg-transparent",
      };
  }
}

function renderTopicInlineSignal(item: EnrichedRoadmapTopic) {
  const { primarySession, linkedAssessment, publishedResult } = item;

  if (publishedResult) {
    const pct = Math.round(
      normalizeScorePercent(
        publishedResult.scoreObtained,
        publishedResult.maxScore
      )
    );
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-success-border bg-success-bg px-2 py-0.5 text-[11px] font-medium text-success tabular-nums">
        <span>Scored {pct}%</span>
      </span>
    );
  }

  if (primarySession) {
    if (primarySession.status === "completed") {
      const outcome =
        primarySession.attendanceStatus === "present"
          ? "Attended"
          : primarySession.attendanceStatus === "late"
            ? "Late"
            : primarySession.attendanceStatus === "absent"
              ? "Missed"
              : "Session done";
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-supporting">
          <span>{outcome}</span>
        </span>
      );
    }

    if (primarySession.deliveryMode === "online") {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-700 tabular-nums">
          <Video className="size-3 shrink-0" strokeWidth={1.9} aria-hidden="true" />
          <span>
            {formatTime12h(primarySession.startTime)} ·{" "}
            {primarySession.meetingUrl ? "Online" : "Link pending"}
          </span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-text-secondary tabular-nums">
        <MapPin className="size-3 shrink-0 text-icon" strokeWidth={1.9} aria-hidden="true" />
        <span>{formatTime12h(primarySession.startTime)} · Offline</span>
      </span>
    );
  }

  if (linkedAssessment) {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-purple">
        <span>{linkedAssessment.platformName}</span>
      </span>
    );
  }

  return (
    <span className="text-[11px] text-text-supporting">Workshop topic</span>
  );
}

/**
 * Individual Course-Span Roadmap Canvas (`/roadmap/:courseId`).
 * - Monthly scale: Nova-calibrated module flow across the course's weeks with
 *   aligned milestone flags and orthogonal SVG connectors.
 * - Weekly scale: Day-by-day concept progression grouped by week, visually
 *   distinguishing previously covered concepts, active/today concepts, and next days.
 * - Unconfirmed phases: Renders honest phase span + milestone flags + EmptyStateCard.
 */
export function CourseTimelineCanvas({
  dataset,
  phase,
  scale,
  onScaleChange,
  focusWeekNumber,
  zoomDirection,
  selectedTopicId,
  onSelectTopic,
  className,
}: CourseTimelineCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const weekGroupRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const modules = useMemo(
    () => (phase.syllabusConfirmed ? buildCourseModules(phase, dataset.topics) : []),
    [phase, dataset.topics]
  );

  const monthlyLayout = useMemo(
    () =>
      buildCourseMonthlyLayout(
        phase,
        modules,
        dataset.assessments,
        dataset.asOfDate
      ),
    [phase, modules, dataset.assessments, dataset.asOfDate]
  );

  const weekGroups = useMemo(
    () =>
      phase.syllabusConfirmed
        ? buildCourseWeeklyDayFlow(
            phase,
            dataset.topics,
            dataset.sessions,
            dataset.assessments,
            dataset.publishedResults,
            dataset.asOfDate
          )
        : [],
    [
      phase,
      dataset.topics,
      dataset.sessions,
      dataset.assessments,
      dataset.publishedResults,
      dataset.asOfDate,
    ]
  );

  // Auto-position Weekly day-by-day view to the focused week or current week
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || scale !== "weekly" || weekGroups.length === 0) return;

    const targetWeek =
      focusWeekNumber ??
      weekGroups.find((w) => w.isCurrentWeek)?.weekNumber ??
      weekGroups[0].weekNumber;

    // Frame slightly before the target week so preceding completed days provide context
    const anchorWeek =
      focusWeekNumber !== null ? targetWeek : Math.max(1, targetWeek - 1);
    const node = weekGroupRefs.current.get(anchorWeek);
    if (node) {
      el.scrollTo({ left: Math.max(0, node.offsetLeft - 20), behavior: "auto" });
    }
  }, [scale, phase.id, focusWeekNumber, weekGroups]);

  function handleStepScroll(direction: -1 | 1) {
    const el = viewportRef.current;
    if (!el) return;
    const step = scale === "weekly" ? 480 : 300;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  function scrollToWeek(weekNumber: number) {
    const el = viewportRef.current;
    const node = weekGroupRefs.current.get(weekNumber);
    if (!el || !node) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollTo({
      left: Math.max(0, node.offsetLeft - 20),
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }

  function handleJumpToday() {
    const el = viewportRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (scale === "monthly" && monthlyLayout.todayX !== null) {
      const targetLeft = Math.max(
        0,
        monthlyLayout.todayX - Math.round(el.clientWidth * 0.45)
      );
      el.scrollTo({
        left: targetLeft,
        behavior: prefersReduced ? "auto" : "smooth",
      });
      return;
    }

    const currentWeek = weekGroups.find((w) => w.isCurrentWeek);
    if (currentWeek) {
      scrollToWeek(currentWeek.weekNumber);
    }
  }

  const zoomClass =
    zoomDirection === "in"
      ? "animate-s04-zoom-in"
      : zoomDirection === "out"
        ? "animate-s04-zoom-out"
        : "";

  const activeCurrentWeek = weekGroups.find((w) => w.isCurrentWeek);

  return (
    <section
      id="course-roadmap-canvas"
      aria-labelledby="course-roadmap-heading"
      className={cn(
        "s04-card isolate flex w-full max-w-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Top Toolbar: Always Single-Row Aligned on Tablet/Desktop */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface px-5 py-3.5 sm:flex-nowrap sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          {phase.syllabusConfirmed && (
            <div
              role="group"
              aria-label="Scroll course roadmap"
              className="inline-flex shrink-0 items-center gap-1"
            >
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Scroll earlier"
                onClick={() => handleStepScroll(-1)}
                className="size-9 rounded-[8px] border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-ink sm:size-8"
              >
                <ChevronLeft className="size-4" strokeWidth={1.9} />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Scroll later"
                onClick={() => handleStepScroll(1)}
                className="size-9 rounded-[8px] border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-ink sm:size-8"
              >
                <ChevronRight className="size-4" strokeWidth={1.9} />
              </Button>
            </div>
          )}

          {monthlyLayout.todayX !== null && phase.syllabusConfirmed && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleJumpToday}
              className="h-9 shrink-0 rounded-[8px] border-border bg-surface px-3 text-xs font-medium text-ink hover:border-brand-200 hover:bg-brand-050 hover:text-brand-700 sm:h-8"
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-brand-600"
              />
              <span>Today</span>
            </Button>
          )}

          <div className="min-w-0 pl-0.5">
            <h2
              id="course-roadmap-heading"
              className="truncate text-[15px] leading-5 font-semibold tracking-[-0.01em] text-ink text-balance"
            >
              {scale === "weekly"
                ? `${phase.title} · Day-by-day concept flow`
                : `${phase.title} · Module timeline`}
            </h2>
            <p className="hidden truncate text-xs text-text-supporting tabular-nums sm:block">
              {formatDate(phase.startDate)} – {formatDate(phase.endDate)}
              {activeCurrentWeek ? ` · Currently in ${activeCurrentWeek.weekLabel}` : ""}
            </p>
          </div>
        </div>

        <SegmentedControl
          value={scale}
          onValueChange={(next) => onScaleChange(next)}
          options={SCALE_OPTIONS}
          ariaLabel="Course roadmap view scale"
          size="sm"
          className="shrink-0"
        />
      </div>

      {/* Dedicated Week Jump Sub-Bar in Weekly Day-by-Day View (Responsive, Zero Toolbar Wrap) */}
      {scale === "weekly" && phase.syllabusConfirmed && weekGroups.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-subtle px-5 py-2.5 sm:px-6">
          <label className="flex min-w-0 items-center gap-2 text-xs font-medium text-text-secondary">
            <span className="shrink-0">Go to week</span>
            <select key={`${phase.id}-${focusWeekNumber ?? activeCurrentWeek?.weekNumber ?? weekGroups[0].weekNumber}`} aria-label="Jump to training week" defaultValue={String(focusWeekNumber ?? activeCurrentWeek?.weekNumber ?? weekGroups[0].weekNumber)} onChange={(event) => scrollToWeek(Number(event.target.value))} className="h-8 min-w-0 max-w-[230px] rounded-[8px] border border-border bg-surface px-2.5 text-xs font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand-600">
              {weekGroups.map((wg) => <option key={wg.weekNumber} value={wg.weekNumber}>{wg.weekLabel} · {wg.dateRangeLabel}{wg.isCurrentWeek ? " · Current" : ""}</option>)}
            </select>
          </label>
          <span className="shrink-0 text-xs text-text-supporting tabular-nums">{weekGroups.length} weeks</span>
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        Showing {phase.title}{" "}
        {scale === "weekly"
          ? "weekly day-by-day concept flow"
          : "monthly module timeline"}
      </p>

      {/* Unconfirmed Phase Honest Span Canvas (Responsive 100% Width — Zero Unneeded Scrollbar) */}
      {!phase.syllabusConfirmed || modules.length === 0 ? (
        <div className="flex min-w-0 flex-col bg-surface-subtle/50">
          {/* Responsive Phase Week Frame */}
          <div className="grid grid-cols-2 border-b border-border-subtle bg-surface sm:grid-cols-5">
            {monthlyLayout.axisColumns.map((col, idx) => (
              <div
                key={col.id}
                className={cn(
                  "flex min-w-0 flex-col justify-center border-r border-border-subtle px-4 py-2.5 last:border-r-0",
                  idx >= 2 && "hidden sm:flex"
                )}
              >
                <span className="truncate text-xs font-medium text-text-secondary tabular-nums">
                  {col.label}
                </span>
                {col.sublabel && (
                  <span className="truncate text-[11px] text-text-supporting tabular-nums">
                    {col.sublabel}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Clean Responsive Kickoff -> Wrap-up Flag Horizon */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-surface/90 px-5 py-3.5 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-text-secondary shadow-[var(--shadow-control)]"
              >
                <Flag className="size-3.5" strokeWidth={2} />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-ink">
                  {phase.title} kickoff
                </p>
                <p className="text-[11px] whitespace-nowrap text-text-supporting tabular-nums">
                  {formatDate(phase.startDate)}
                </p>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="hidden h-px flex-1 border-t border-dashed border-border-strong sm:block"
            />

            <div className="flex items-center gap-2.5 sm:flex-row-reverse sm:text-right">
              <span
                aria-hidden="true"
                className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border-strong bg-surface text-text-secondary shadow-[var(--shadow-control)]"
              >
                <Flag className="size-3.5" strokeWidth={2} />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-semibold text-ink">
                  {phase.title} wrap-up
                </p>
                <p className="text-[11px] whitespace-nowrap text-text-supporting tabular-nums">
                  {formatDate(phase.endDate)}
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6">
            <EmptyStateCard
              variant="inset"
              icon={CalendarClock}
              title={`Detailed syllabus for ${phase.title} is not published yet`}
              description={`Confirmed module breakdowns, day-by-day concepts, and evening classes for ${formatDate(phase.startDate)} – ${formatDate(phase.endDate)} will appear here once released by your training coordinator.`}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button asChild variant="default" size="sm">
                    <Link to="/roadmap/month-1">Open Month 1 · Aptitude</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/roadmap">
                      <ArrowLeft data-icon="inline-start" strokeWidth={1.8} />
                      <span>All 4 Months</span>
                    </Link>
                  </Button>
                </div>
              }
            />
          </div>
        </div>
      ) : scale === "monthly" ? (
        /* ================= MONTHLY SCALE: MODULE SPAN TIMELINE ================= */
        <div
          ref={viewportRef}
          className="s04-timeline-scroll relative w-full min-w-0 overflow-x-auto bg-surface-subtle/60"
        >
          <div
            key={`course-monthly-${phase.id}`}
            style={{ width: `${monthlyLayout.canvasWidth}px` }}
            className={cn("relative min-w-full", zoomClass)}
          >
            {/* Week Axis Header */}
            <div
              style={{ width: `${monthlyLayout.canvasWidth}px` }}
              className="relative h-[46px] border-b border-border-subtle bg-surface"
            >
              {monthlyLayout.axisColumns.map((col) => (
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

            {/* Course Milestone Flag Rail */}
            <TimelineMilestoneRail
              flags={monthlyLayout.flags}
              canvasWidth={monthlyLayout.canvasWidth}
              todayX={monthlyLayout.todayX}
            />

            {/* Swim-Lane Body */}
            <div
              style={{
                width: `${monthlyLayout.canvasWidth}px`,
                height: `${monthlyLayout.trackHeight}px`,
              }}
              className="relative"
            >
              {monthlyLayout.axisColumns.map((col) => (
                <div
                  key={`cgrid-${col.id}`}
                  aria-hidden="true"
                  style={{ left: `${col.x}px`, width: `${col.width}px` }}
                  className={cn(
                    "pointer-events-none absolute inset-y-0 border-r border-border-subtle/90",
                    col.isCurrent && "bg-brand-050/25"
                  )}
                />
              ))}

              {monthlyLayout.todayX !== null && (
                <div
                  aria-hidden="true"
                  style={{ left: `${monthlyLayout.todayX}px` }}
                  className="pointer-events-none absolute inset-y-0 z-[2] -translate-x-1/2"
                >
                  <div className="mx-auto h-full w-[1.5px] bg-brand-600/75" />
                  <span className="absolute top-2 left-1/2 -translate-x-1/2 rounded-full border border-brand-200 bg-surface px-2 py-0.5 text-[10.5px] leading-3.5 font-semibold whitespace-nowrap text-brand-700 tabular-nums shadow-[var(--shadow-control)]">
                    {monthlyLayout.todayLabel}
                  </span>
                </div>
              )}

              <svg
                aria-hidden="true"
                focusable="false"
                width={monthlyLayout.canvasWidth}
                height={monthlyLayout.trackHeight}
                viewBox={`0 0 ${monthlyLayout.canvasWidth} ${monthlyLayout.trackHeight}`}
                className="pointer-events-none absolute inset-0 z-[1] overflow-visible"
              >
                {monthlyLayout.connectors.map((conn) => {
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

              <ol
                aria-label={`${phase.title} modules`}
                className="relative z-[3] m-0 list-none p-0"
              >
                {monthlyLayout.cards.map((card) => {
                  const { module: mod } = card;
                  const isCompleted = mod.status === "completed";
                  const isActive = mod.status === "in_progress";
                  const isUpcoming = !isCompleted && !isActive;

                  return (
                    <li
                      key={mod.id}
                      style={{
                        left: `${card.x}px`,
                        top: `${card.y}px`,
                        width: `${card.width}px`,
                        height: `${card.height}px`,
                      }}
                      className="absolute"
                    >
                      <button
                        type="button"
                        onClick={() => onScaleChange("weekly", mod.firstWeekNumber)}
                        aria-label={`${mod.title}, ${card.dateRangeLabel}, ${mod.progressPercent}% completed. Zoom into weekly day-by-day view for Week ${mod.firstWeekNumber}.`}
                        className={cn(
                          "s04-timeline-card group flex h-full w-full flex-col justify-between p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                          isActive && "border-brand-300/90",
                          isUpcoming && "border-dashed border-border-strong"
                        )}
                      >
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex h-5 shrink-0 items-center rounded-[5px] border px-1.5 text-[10.5px] font-semibold tabular-nums",
                                isCompleted
                                  ? "border-success-border bg-success-bg text-success"
                                  : isActive
                                    ? "border-brand-200 bg-brand-050 text-brand-700"
                                    : "border-border bg-surface-subtle text-text-secondary"
                              )}
                            >
                              {card.sequenceTag}
                            </span>
                            <Layers
                              className={cn(
                                "size-3.5 shrink-0",
                                isCompleted
                                  ? "text-success"
                                  : isActive
                                    ? "text-brand-600"
                                    : "text-icon"
                              )}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <h3 className="truncate text-[13px] leading-5 font-semibold text-ink transition-colors duration-150 group-hover:text-brand-700">
                              {mod.title}
                            </h3>
                          </div>

                          {isCompleted ? (
                            <span
                              aria-hidden="true"
                              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success-bg text-success"
                            >
                              <Check className="size-3" strokeWidth={2.5} />
                            </span>
                          ) : isActive ? (
                            <span
                              aria-hidden="true"
                              className="mt-1 flex size-2.5 shrink-0 items-center justify-center rounded-full bg-warning-bg"
                            >
                              <span className="size-1.5 rounded-full bg-warning-viz" />
                            </span>
                          ) : (
                            <Clock
                              className="mt-0.5 size-3.5 shrink-0 text-text-muted"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-text-secondary tabular-nums">
                            {card.dateRangeLabel}
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] text-text-supporting tabular-nums">
                            {card.metaLabel} · Week {mod.firstWeekNumber}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5">
                          {isCompleted || mod.completedCount > 0 ? (
                            <>
                              <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-track">
                                <div
                                  className={cn(
                                    "h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out-snappy)]",
                                    isCompleted ? "bg-success-viz" : "bg-brand-600"
                                  )}
                                  style={{ width: `${mod.progressPercent}%` }}
                                />
                              </div>
                              <span className="shrink-0 text-xs font-semibold text-ink tabular-nums">
                                {mod.progressPercent}%
                              </span>
                            </>
                          ) : (
                            <>
                              <div
                                aria-hidden="true"
                                className="h-0 min-w-0 flex-1 border-t border-dashed border-border-strong"
                              />
                              <span className="shrink-0 text-[11px] font-medium text-text-supporting">
                                {isActive ? "In progress" : "Upcoming"}
                              </span>
                            </>
                          )}
                          <ChevronRight
                            className="size-3.5 shrink-0 text-text-muted transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
                            strokeWidth={1.9}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      ) : (
        /* ================= WEEKLY SCALE: DAY-BY-DAY CONCEPT FLOW ================= */
        <div
          ref={viewportRef}
          className="s04-timeline-scroll relative w-full min-w-0 overflow-x-auto bg-surface-subtle/60"
        >
          <div
            key={`course-weekly-${phase.id}`}
            className={cn("inline-flex min-w-full items-stretch", zoomClass)}
          >
            {weekGroups.map((group) => (
              <div
                key={`wg-${group.weekNumber}`}
                ref={(node) => {
                  if (node) {
                    weekGroupRefs.current.set(group.weekNumber, node);
                  } else {
                    weekGroupRefs.current.delete(group.weekNumber);
                  }
                }}
                className={cn(
                  "flex shrink-0 flex-col border-r border-border last:border-r-0",
                  group.isCurrentWeek && "bg-brand-050/20"
                )}
              >
                {/* Week Band Header */}
                <div
                  className={cn(
                    "flex h-[46px] items-center justify-between gap-4 border-b border-border-subtle px-4",
                    group.isCurrentWeek ? "bg-brand-050/60" : "bg-surface"
                  )}
                >
                  <div className="flex items-center gap-2 tabular-nums">
                    <span
                      className={cn(
                        "text-[12.5px] font-semibold",
                        group.isCurrentWeek ? "text-brand-700" : "text-ink"
                      )}
                    >
                      {group.weekLabel}
                    </span>
                    <span className="text-xs text-text-supporting">
                      {group.dateRangeLabel}
                    </span>
                  </div>

                  <StatusBadge
                    tone={
                      group.completedCount === group.totalCount
                        ? "success"
                        : group.isCurrentWeek
                          ? "purple"
                          : "neutral"
                    }
                    label={
                      group.completedCount === group.totalCount
                        ? `${group.completedCount}/${group.totalCount} covered`
                        : group.isCurrentWeek
                          ? "This week"
                          : `${group.totalCount} upcoming`
                    }
                    className="h-5 px-2 text-[11px]"
                  />
                </div>

                {/* Day-by-Day Columns inside this Week */}
                <div className="flex flex-1 items-stretch px-3 py-5">
                  {group.days.map((day, dayIndex) => {
                    const zoneMeta = getZoneMeta(day.temporalZone, day.isToday);
                    const isLastDayInWeek = dayIndex === group.days.length - 1;

                    return (
                      <div
                        key={day.dateIso}
                        className="relative flex w-[262px] shrink-0 flex-col px-2"
                      >
                        {/* Horizontal Day Progression Rail + Date Node */}
                        <div className="relative mb-4 flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border shadow-[var(--shadow-control)]",
                              zoneMeta.nodeClass
                            )}
                          >
                            {day.temporalZone === "past_completed" &&
                            !day.isToday ? (
                              <Check className="size-3" strokeWidth={2.5} />
                            ) : (
                              <span
                                className={cn(
                                  "size-2 rounded-full",
                                  day.isToday
                                    ? "bg-white"
                                    : day.temporalZone === "active_today"
                                      ? "bg-warning-viz"
                                      : "bg-border-strong"
                                )}
                              />
                            )}
                          </span>

                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={cn(
                                "truncate text-xs font-semibold tabular-nums",
                                day.isToday ? "text-brand-700" : "text-ink"
                              )}
                            >
                              {day.dayDateLabel}
                            </span>
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-[10.5px] leading-3.5 font-medium",
                                day.isToday
                                  ? "bg-brand-600 text-white"
                                  : day.temporalZone === "past_completed"
                                    ? "bg-success-bg text-success"
                                    : day.temporalZone === "active_today"
                                      ? "bg-warning-bg text-warning"
                                      : "bg-surface-track text-text-supporting"
                              )}
                            >
                              {zoneMeta.label}
                            </span>
                          </div>

                          {/* Connector rail running cleanly to next day column */}
                          <span
                            aria-hidden="true"
                            className={cn(
                              "pointer-events-none ml-1 h-[1.5px] flex-1",
                              zoneMeta.railClass,
                              isLastDayInWeek && "opacity-75"
                            )}
                          />
                        </div>

                        {/* Day's Concept Card(s) */}
                        <div className="flex flex-1 flex-col gap-3">
                          {day.items.map((item) => {
                            const { topic } = item;
                            const isSelected = selectedTopicId === topic.id;
                            const isDone = topic.status === "completed";
                            const isInProgress = topic.status === "in_progress";
                            const isNotStartedOrUpcoming = !isDone && !isInProgress;

                            return (
                              <button
                                key={topic.id}
                                type="button"
                                onClick={() => onSelectTopic(topic.id)}
                                aria-pressed={isSelected}
                                aria-label={`${topic.title}, ${topic.moduleTitle}, ${formatShortDate(topic.plannedDate)}. Open concept details.`}
                                className={cn(
                                  "s04-timeline-card group flex w-full flex-col gap-2.5 p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                                  isInProgress && "border-brand-300 bg-surface",
                                  isNotStartedOrUpcoming &&
                                    "border-dashed border-border-strong bg-surface/95",
                                  isSelected &&
                                    "border-brand-600 ring-2 ring-brand-600/20"
                                )}
                              >
                                {/* Module Label + Status Pill */}
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate text-[11px] font-medium text-text-supporting">
                                    {topic.moduleTitle}
                                  </span>
                                  {isDone ? (
                                    <span
                                      aria-hidden="true"
                                      className="flex size-4 shrink-0 items-center justify-center rounded-full bg-success-bg text-success"
                                    >
                                      <Check className="size-2.5" strokeWidth={2.6} />
                                    </span>
                                  ) : isInProgress ? (
                                    <span
                                      aria-hidden="true"
                                      className="size-2 shrink-0 rounded-full bg-warning-viz"
                                    />
                                  ) : (
                                    <Clock
                                      className="size-3.5 shrink-0 text-text-muted"
                                      strokeWidth={1.8}
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>

                                {/* Concept Title */}
                                <h3 className="line-clamp-2 text-[13.5px] leading-[19px] font-semibold text-ink transition-colors duration-150 group-hover:text-brand-700">
                                  {topic.title}
                                </h3>

                                {/* Sub-concepts taught / to be explained */}
                                {topic.conceptsCovered &&
                                  topic.conceptsCovered.length > 0 && (
                                    <ul className="m-0 flex list-none flex-col gap-1 p-0">
                                      {topic.conceptsCovered
                                        .slice(0, 2)
                                        .map((bullet) => (
                                          <li
                                            key={bullet}
                                            className="flex items-start gap-1.5 text-[11.5px] leading-[16px] text-text-secondary"
                                          >
                                            <span
                                              aria-hidden="true"
                                              className="mt-[6px] size-1 shrink-0 rounded-full bg-border-strong"
                                            />
                                            <span className="line-clamp-1">
                                              {bullet}
                                            </span>
                                          </li>
                                        ))}
                                    </ul>
                                  )}

                                {/* Footer Signal: Session / Quiz + Chevron */}
                                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border-subtle pt-2.5">
                                  <div className="min-w-0 truncate">
                                    {renderTopicInlineSignal(item)}
                                  </div>
                                  <ChevronRight
                                    className="size-3.5 shrink-0 text-text-muted transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
                                    strokeWidth={1.9}
                                    aria-hidden="true"
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clean Pure-White Hairline Footer Strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border-subtle bg-surface px-5 py-3 text-xs sm:px-6">
        <div
          aria-label="Concept flow legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-text-supporting"
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-success-viz"
            />
            <span>Previously covered</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-brand-600"
            />
            <span>Today / active</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full border border-dashed border-border-strong bg-surface"
            />
            <span>Next days</span>
          </span>
        </div>

        <p className="text-text-supporting">
          {scale === "monthly"
            ? "Select any module to zoom into its day-by-day flow"
            : "Select any concept card for class details, join links, and quizzes"}
        </p>
      </div>
    </section>
  );
}

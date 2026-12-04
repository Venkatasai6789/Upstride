import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CalendarClock } from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/formatters";
import {
  buildCourseModules,
  buildCourseMonthlyLayout,
  buildCourseWeeklyDayFlow,
} from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type { DashboardDataset, ProgrammePhase } from "@/types/dashboard";
import { AptitudeQuestTimeline } from "./AptitudeQuestTimeline";

export interface CourseTimelineCanvasProps {
  dataset: DashboardDataset;
  phase: ProgrammePhase;
  focusWeekNumber: number | null;
  zoomDirection: "in" | "out" | null;
  selectedTopicId?: string | null;
  onSelectTopic?: (topicId: string) => void;
  className?: string;
}

const SCALE_OPTIONS = [{ value: "weekly", label: "Overview" }] as const;

/**
 * Individual Course-Span Timeline (`/roadmap/:courseId`).
 * Renders the 3D-road Quest Roadmap for confirmed phases (e.g. Aptitude)
 * and an honest week-frame empty state for unconfirmed phases.
 */
export function CourseTimelineCanvas({
  dataset,
  phase,
  selectedTopicId,
  onSelectTopic,
  className,
}: CourseTimelineCanvasProps) {
  const modules = useMemo(
    () =>
      phase.syllabusConfirmed ? buildCourseModules(phase, dataset.topics) : [],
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

  if (phase.syllabusConfirmed && weekGroups.length > 0) {
    return (
      <AptitudeQuestTimeline
        phase={phase}
        weekGroups={weekGroups}
        selectedTopicId={selectedTopicId}
        onSelectTopic={onSelectTopic}
      />
    );
  }

  return (
    <section
      id="course-roadmap-canvas"
      aria-labelledby="course-roadmap-heading"
      className={cn(
        "s04-card isolate flex w-full max-w-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-surface px-5 py-4 sm:flex-nowrap sm:px-6">
        <div className="min-w-0 pl-0.5">
          <h2
            id="course-roadmap-heading"
            className="truncate text-[15px] leading-5 font-semibold tracking-[-0.01em] text-ink text-balance"
          >
            {`${phase.title} · Day-by-day concept flow`}
          </h2>
        </div>

        <SegmentedControl
          value="weekly"
          onValueChange={() => {}}
          options={SCALE_OPTIONS}
          ariaLabel="Course roadmap view"
          size="sm"
          className="shrink-0"
        />
      </div>

      <div className="flex min-w-0 flex-col bg-surface-subtle/50">
        <div className="grid grid-cols-2 border-b border-border-subtle bg-surface sm:grid-cols-5">
          {monthlyLayout.axisColumns.map((col, idx) => (
            <div
              key={col.id}
              className={cn(
                "flex flex-col gap-0.5 border-r border-border-subtle px-4 py-3 last:border-r-0",
                idx === 4 && "col-span-2 sm:col-span-1"
              )}
            >
              <span className="text-xs font-semibold text-ink">{col.label}</span>
              <span className="text-[11px] text-text-supporting tabular-nums">
                {col.sublabel}
              </span>
            </div>
          ))}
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
              </div>
            }
          />
        </div>
      </div>
    </section>
  );
}

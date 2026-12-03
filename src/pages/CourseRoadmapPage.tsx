import { useMemo, useState } from "react";
import {
  Link,
  Navigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConceptDetailSheet } from "@/components/roadmap/ConceptDetailSheet";
import { CourseTimelineCanvas } from "@/components/roadmap/CourseTimelineCanvas";
import { RoadmapSummaryRibbon } from "@/components/roadmap/RoadmapSummaryRibbon";
import { UpcomingClassesPanel } from "@/components/roadmap/UpcomingClassesPanel";
import { formatDate } from "@/lib/formatters";
import {
  computePhaseSummaries,
  type RoadmapScale,
} from "@/lib/roadmap";
import type { ProgrammePhaseId } from "@/types/dashboard";

function parseCourseScale(raw: string | null): RoadmapScale {
  return raw === "monthly" ? "monthly" : "weekly";
}

/**
 * Individual Course-Span Roadmap (`/roadmap/:courseId`).
 * Defaults to the Weekly day-by-day concept progression view (with one-click
 * zoom-out to Monthly module view), breadcrumb return to the 4-month overview,
 * direct course switcher pills, scoped Concept Ledger, Upcoming Classes panel,
 * and right-side Concept Detail Sheet.
 */
export function CourseRoadmapPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const data = usePortalData();
  const { dataset } = data;
  const [searchParams, setSearchParams] = useSearchParams();
  const [zoomDirection, setZoomDirection] = useState<"in" | "out" | null>("in");
  const [focusWeekNumber, setFocusWeekNumber] = useState<number | null>(null);

  const phaseSummaries = useMemo(
    () => computePhaseSummaries(dataset),
    [dataset]
  );

  const currentSummary = phaseSummaries.find(
    (s) => s.phase.id === (courseId as ProgrammePhaseId)
  );

  const scale = parseCourseScale(searchParams.get("scale"));
  const selectedTopicId = searchParams.get("topic");

  const orderedCourseTopics = useMemo(
    () =>
      currentSummary
        ? dataset.topics
            .filter(
              (t) => t.phaseId === currentSummary.phase.id && t.published
            )
            .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
        : [],
    [dataset.topics, currentSummary]
  );

  if (!currentSummary) {
    return <Navigate to="/roadmap" replace />;
  }

  const { phase } = currentSummary;

  function handleScaleChange(nextScale: RoadmapScale, focusWeek?: number) {
    if (nextScale === scale && focusWeek === undefined) return;
    setZoomDirection(nextScale === "weekly" ? "in" : "out");
    setFocusWeekNumber(focusWeek ?? null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextScale === "weekly") next.delete("scale");
        else next.set("scale", nextScale);
        return next;
      },
      { replace: true }
    );
  }

  function handleSelectTopic(topicId: string) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set("topic", topicId);
        return next;
      },
      { replace: false }
    );
  }

  function handleCloseSheet() {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("topic");
        return next;
      },
      { replace: true }
    );
  }

  const activeRemainingCount =
    phase.syllabusConfirmed && currentSummary.publishedTopicCount > 0
      ? currentSummary.inProgressTopicCount +
        currentSummary.upcomingTopicCount +
        currentSummary.notStartedTopicCount
      : null;

  return (
    <DashboardLayout
      data={data}
      pageTitle={`${phase.title} Roadmap`}
      pageSubtitle={`Month ${phase.monthNumber} of 4 · ${formatDate(phase.startDate)} – ${formatDate(phase.endDate)}`}
    >
      <div className="roadmap-page flex min-w-0 flex-col gap-4">
        {/* Monthly courses live in the Courses navigation group. */}
        <div className="flex w-full max-w-full min-w-0 items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-[13px]"
          >
            <Link
              to="/roadmap"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-2.5 font-medium text-text-secondary transition-[background-color,border-color,color] duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <ArrowLeft className="size-3.5" strokeWidth={1.9} aria-hidden="true" />
              <span>All courses</span>
            </Link>
            <span
              aria-current="page"
              className="ml-1 truncate font-semibold text-ink"
            >
              {phase.title}
            </span>
          </nav>
        </div>

        {/* Row 1: Scoped Course Summary Ribbon */}
        <RoadmapSummaryRibbon
          statusLabel={`Month ${phase.monthNumber} status`}
          statusTone={
            phase.status === "completed"
              ? "completed"
              : phase.status === "in_progress"
                ? "active"
                : "pending"
          }
          statusHeading={
            phase.status === "completed"
              ? "Completed"
              : phase.status === "in_progress"
                ? "In progress"
                : "Upcoming phase"
          }
          statusSubtext={
            phase.syllabusConfirmed
              ? `${currentSummary.moduleCount} modules · ${currentSummary.upcomingClassCount} upcoming ${currentSummary.upcomingClassCount === 1 ? "class" : "classes"}`
              : "Syllabus pending release"
          }
          completionPercent={currentSummary.completionPercent}
          completedTopics={currentSummary.completedTopicCount}
          totalPublishedTopics={currentSummary.publishedTopicCount}
          completionTooltipDefinition={`Calculated strictly from published ${phase.title} topics currently in scope, independent of calendar days elapsed.`}
          completionTooltipPeriod={
            phase.syllabusConfirmed
              ? `${currentSummary.completedTopicCount} of ${currentSummary.publishedTopicCount} topics`
              : "Awaiting syllabus release"
          }
          activeCount={activeRemainingCount}
          activeLabel="Remaining topics"
          activeSubtext={
            phase.syllabusConfirmed
              ? `${currentSummary.inProgressTopicCount} active · ${currentSummary.upcomingTopicCount + currentSummary.notStartedTopicCount} next days`
              : "Detailed concepts not published yet"
          }
          nextMilestoneTitle={currentSummary.nextMilestoneLabel}
          nextMilestoneDateIso={currentSummary.nextMilestoneDateIso}
          startDateIso={phase.startDate}
          endDateIso={phase.endDate}
          windowDurationLabel={`${currentSummary.totalDays} days`}
          elapsedPercent={currentSummary.elapsedPercent}
          elapsedTooltipPeriod={`Day ${currentSummary.elapsedDays} of ${currentSummary.totalDays}`}
        />

        {/* Row 2: Scoped Course Timeline Canvas (Weekly Day-by-Day <-> Monthly Modules) */}
        <CourseTimelineCanvas
          dataset={dataset}
          phase={phase}
          scale={scale}
          onScaleChange={handleScaleChange}
          focusWeekNumber={focusWeekNumber}
          zoomDirection={zoomDirection}
          selectedTopicId={selectedTopicId}
          onSelectTopic={handleSelectTopic}
        />

        {/* The timeline is the concept index; keep the supporting list focused on sessions. */}
        <UpcomingClassesPanel
          dataset={dataset}
          phaseId={phase.id}
          onSelectTopic={handleSelectTopic}
        />
      </div>

      {/* Right-Side Concept Inspection Drawer */}
      <ConceptDetailSheet
        dataset={dataset}
        topicId={selectedTopicId}
        orderedTopics={orderedCourseTopics}
        onClose={handleCloseSheet}
        onSelectTopic={handleSelectTopic}
      />
    </DashboardLayout>
  );
}

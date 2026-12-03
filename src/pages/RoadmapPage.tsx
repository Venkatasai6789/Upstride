import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePortalData } from "@/app/portal-context";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ConceptDetailSheet } from "@/components/roadmap/ConceptDetailSheet";
import { ProgrammeTimelineCanvas } from "@/components/roadmap/ProgrammeTimelineCanvas";
import { RoadmapSummaryRibbon } from "@/components/roadmap/RoadmapSummaryRibbon";
import { UpcomingClassesPanel } from "@/components/roadmap/UpcomingClassesPanel";
import {
  computePhaseSummaries,
  type RoadmapScale,
} from "@/lib/roadmap";

function parseScale(raw: string | null): RoadmapScale {
  return raw === "weekly" ? "weekly" : "monthly";
}

/**
 * Four-Month Programme Roadmap (`/roadmap`).
 * Shows the complete Section S04 arc (Month 1 Aptitude + Months 2–4 Programming Phases 1–3)
 * with Nova-calibrated Monthly <-> Weekly zoomable canvas, summary ribbon, concept ledger,
 * upcoming classes with concepts explained, and slide-over concept inspection sheet.
 */
export function RoadmapPage() {
  const data = usePortalData();
  const { dataset, metrics } = data;
  const [searchParams, setSearchParams] = useSearchParams();
  const [zoomDirection, setZoomDirection] = useState<"in" | "out" | null>(null);

  const scale = parseScale(searchParams.get("scale"));
  const selectedTopicId = searchParams.get("topic");

  const phaseSummaries = useMemo(
    () => computePhaseSummaries(dataset),
    [dataset]
  );

  const orderedPublishedTopics = useMemo(
    () =>
      dataset.topics
        .filter((t) => t.published)
        .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate)),
    [dataset.topics]
  );

  const activePhaseSummary =
    phaseSummaries.find((s) => s.phase.status === "in_progress") ??
    phaseSummaries[0];

  const unreleasedCount = dataset.phases.filter((p) => !p.syllabusConfirmed).length;

  const nextProgrammeMilestone = useMemo(() => {
    const nextUpcomingPhase = dataset.phases.find((p) => p.status === "upcoming");
    if (nextUpcomingPhase) {
      return {
        title: nextUpcomingPhase.title,
        dateIso: nextUpcomingPhase.startDate,
      };
    }
    const lastPhase = dataset.phases[dataset.phases.length - 1];
    return {
      title: "Cohort wrap-up",
      dateIso: lastPhase?.endDate ?? dataset.student.programEndDate,
    };
  }, [dataset.phases, dataset.student.programEndDate]);

  function handleScaleChange(nextScale: RoadmapScale) {
    if (nextScale === scale) return;
    setZoomDirection(nextScale === "weekly" ? "in" : "out");
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (nextScale === "monthly") next.delete("scale");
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

  const totalPublished = metrics.roadmap.totalPublished;
  const completedCount = metrics.roadmap.completed;
  const completionPercent =
    totalPublished > 0 && metrics.roadmap.completedPercent !== null
      ? Math.round(metrics.roadmap.completedPercent)
      : null;

  const activeRemainingCount =
    totalPublished > 0
      ? metrics.roadmap.inProgress +
        metrics.roadmap.upcoming +
        metrics.roadmap.notStarted
      : null;

  return (
    <DashboardLayout
      data={data}
      pageTitle="Courses"
      pageSubtitle="Your four-month placement programme"
    >
      <div className="roadmap-page flex min-w-0 flex-col gap-4">
        {/* Row 1: Nova-Calibrated 5-Zone Summary Ribbon */}
        <RoadmapSummaryRibbon
          statusLabel="Current phase"
          statusTone={
            activePhaseSummary?.phase.status === "completed"
              ? "completed"
              : "active"
          }
          statusHeading={`Month ${metrics.programmeProgress.currentMonthNumber} · ${metrics.programmeProgress.currentPhaseTitle}`}
          statusSubtext={`Week ${metrics.programmeProgress.currentWeekNumber} of ${metrics.programmeProgress.totalWeeks} · Section ${dataset.student.section}`}
          completionPercent={completionPercent}
          completedTopics={completedCount}
          totalPublishedTopics={totalPublished}
          completionTooltipDefinition={
            unreleasedCount > 0
              ? "Calculated strictly from published syllabus topics currently in scope. Months 2–4 (Programming Phases 1–3) enter scope once released."
              : "Calculated strictly from all published syllabus topics across the four-month programme."
          }
          completionTooltipPeriod={
            totalPublished > 0
              ? `${completedCount} of ${totalPublished} published topics`
              : "Awaiting syllabus release"
          }
          activeCount={activeRemainingCount}
          activeLabel="Remaining topics"
          activeSubtext={
            totalPublished > 0
              ? `${metrics.roadmap.inProgress} active · ${metrics.roadmap.upcoming + metrics.roadmap.notStarted} next`
              : "No published topics in scope yet"
          }
          nextMilestoneTitle={nextProgrammeMilestone.title}
          nextMilestoneDateIso={nextProgrammeMilestone.dateIso}
          startDateIso={dataset.student.programStartDate}
          endDateIso={dataset.student.programEndDate}
          windowDurationLabel="4 months"
          elapsedPercent={metrics.programmeProgress.elapsedPercent}
          elapsedTooltipPeriod={`Day ${metrics.programmeProgress.elapsedDays} of ${metrics.programmeProgress.totalDays}`}
        />

        {/* Row 2: Four-Month Horizontal Roadmap Canvas (Monthly <-> Weekly Zoom) */}
        <ProgrammeTimelineCanvas
          dataset={dataset}
          scale={scale}
          onScaleChange={handleScaleChange}
          zoomDirection={zoomDirection}
        />

        {/* Day-by-day concepts live on each course page; keep this overview focused. */}
        <UpcomingClassesPanel
          dataset={dataset}
          onSelectTopic={handleSelectTopic}
        />
      </div>

      {/* Right-Side Concept Inspection Drawer */}
      <ConceptDetailSheet
        dataset={dataset}
        topicId={selectedTopicId}
        orderedTopics={orderedPublishedTopics}
        onClose={handleCloseSheet}
        onSelectTopic={handleSelectTopic}
      />
    </DashboardLayout>
  );
}

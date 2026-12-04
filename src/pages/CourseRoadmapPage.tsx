import { useMemo } from "react";
import {
  Navigate,
  useParams,
} from "react-router-dom";
import { usePortalData } from "@/app/portal-context";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { CourseSyllabusPanel } from "@/components/roadmap/CourseSyllabusPanel";
import { CourseTimelineCanvas } from "@/components/roadmap/CourseTimelineCanvas";
import { RoadmapSummaryRibbon } from "@/components/roadmap/RoadmapSummaryRibbon";
import { UpcomingClassesPanel } from "@/components/roadmap/UpcomingClassesPanel";
import type { SparkBarDatum } from "@/components/shared/MicroCharts";
import { computePhaseSummaries } from "@/lib/roadmap";
import type { ProgrammePhaseId } from "@/types/dashboard";

/**
 * Individual Course-Span Roadmap (`/roadmap/:courseId`).
 * Shows the Overview (weekly day-by-day concept progression) view, breadcrumb
 * return to the 4-month overview, Upcoming Classes panel, and right-side
 * Concept Detail Sheet.
 */
export function CourseRoadmapPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const data = usePortalData();
  const { dataset } = data;

  const phaseSummaries = useMemo(
    () => computePhaseSummaries(dataset),
    [dataset]
  );

  const currentSummary = phaseSummaries.find(
    (s) => s.phase.id === (courseId as ProgrammePhaseId)
  );

  const phaseScoreStats = useMemo(() => {
    if (!currentSummary) {
      return {
        averageScorePercent: null,
        scoreDeltaPp: null,
        scoreSparkItems: [] as SparkBarDatum[],
        bestScore: null,
      };
    }

    const phaseId = currentSummary.phase.id;
    const phaseAssessmentIds = new Set(
      dataset.assessments
        .filter((a) => a.phaseId === phaseId)
        .map((a) => a.id)
    );
    const results = dataset.publishedResults
      .filter((r) => phaseAssessmentIds.has(r.assessmentId))
      .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt));

    if (results.length === 0) {
      return {
        averageScorePercent: null,
        scoreDeltaPp: null,
        scoreSparkItems: [] as SparkBarDatum[],
        bestScore: null,
      };
    }

    const percents = results.map((r) =>
      r.maxScore > 0 ? Math.round((r.scoreObtained / r.maxScore) * 100) : 0
    );
    const averageScorePercent = Math.round(
      percents.reduce((sum, p) => sum + p, 0) / percents.length
    );
    const scoreDeltaPp =
      percents.length >= 2
        ? percents[percents.length - 1] - percents[0]
        : null;

    const upcomingAssessmentCount = dataset.assessments.filter(
      (a) =>
        a.phaseId === phaseId &&
        (a.status === "open" || a.status === "upcoming")
    ).length;

    const scoreSparkItems: SparkBarDatum[] = [
      ...results.map((r, idx) => ({
        key: r.id,
        value: Math.max(25, percents[idx]),
        tone: (idx === results.length - 1 ? "secondary" : "primary") as
          | "primary"
          | "secondary",
      })),
      ...Array.from({ length: Math.min(3, upcomingAssessmentCount) }).map(
        (_, idx) => ({
          key: `upcoming-${idx}`,
          value: 42,
          tone: "muted" as const,
        })
      ),
    ];

    let bestIdx = 0;
    for (let i = 1; i < percents.length; i++) {
      if (percents[i] > percents[bestIdx]) {
        bestIdx = i;
      }
    }
    const bestRes = results[bestIdx];

    return {
      averageScorePercent,
      scoreDeltaPp,
      scoreSparkItems,
      bestScore: {
        percent: percents[bestIdx],
        scoreObtained: bestRes.scoreObtained,
        maxScore: bestRes.maxScore,
        topicTitle: bestRes.topicTitle,
      },
    };
  }, [currentSummary, dataset.assessments, dataset.publishedResults]);

  if (!currentSummary) {
    return <Navigate to="/roadmap/month-1" replace />;
  }

  const { phase } = currentSummary;

  return (
    <DashboardLayout
      data={data}
      pageTitle={`${phase.title} Roadmap`}
      pageSubtitle=""
    >
      <div className="flex min-w-0 flex-col gap-6">
        {/* Row 1: Scoped Course Summary Ribbon */}
        <RoadmapSummaryRibbon
          averageScorePercent={phaseScoreStats.averageScorePercent}
          scoreDeltaPp={phaseScoreStats.scoreDeltaPp}
          scoreSparkItems={phaseScoreStats.scoreSparkItems}
          completedTopics={currentSummary.completedTopicCount}
          inProgressTopics={currentSummary.inProgressTopicCount}
          upcomingTopics={
            currentSummary.upcomingTopicCount +
            currentSummary.notStartedTopicCount
          }
          totalPublishedTopics={currentSummary.publishedTopicCount}
          whatsapp={dataset.whatsapp}
          bestScore={phaseScoreStats.bestScore}
        />

        {/* Row 2: Scoped Course Timeline Canvas (Overview: Weekly Day-by-Day Concept Flow) */}
        <CourseTimelineCanvas
          dataset={dataset}
          phase={phase}
          focusWeekNumber={null}
          zoomDirection="in"
        />

        {/* Below Timeline: Module-wise Syllabus */}
        <CourseSyllabusPanel
          dataset={dataset}
          phase={phase}
        />

        {/* The timeline is the concept index; keep the supporting list focused on sessions. */}
        <UpcomingClassesPanel
          dataset={dataset}
          phaseId={phase.id}
        />
      </div>
    </DashboardLayout>
  );
}

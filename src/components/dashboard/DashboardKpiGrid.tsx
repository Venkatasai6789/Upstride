import { usePortalData } from "@/app/portal-context";
import {
  MiniDonut,
  RankBars,
  SparkBars,
  Sparkline,
  type SparkBarDatum,
} from "@/components/shared/MicroCharts";
import {
  formatPercent,
  formatPercentagePoints,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { DashboardKpiCard } from "./DashboardKpiCard";

export interface DashboardKpiGridProps {
  className?: string;
}

function formatSmartPercent(value: number | null): string | null {
  if (value === null || Number.isNaN(value)) return null;
  const decimals = Number.isInteger(value) ? 0 : 1;
  return formatPercent(value, decimals);
}

/**
 * Tier 2 — Four-column Reference 3 KPI strip:
 * 1. Attendance Rate (SparkBars of conducted sessions)
 * 2. Assessment Average (Sparkline of published scores + delta vs S04)
 * 3. Topics Completed (MiniDonut of 4 syllabus states)
 * 4. Section Rank (RankBars standing visual + Top X% chip)
 */
export function DashboardKpiGrid({ className }: DashboardKpiGridProps) {
  const { dataset, metrics } = usePortalData();
  const { attendance, assessments, roadmap, rankSnapshot, visibility } = metrics;

  // 1. Attendance Rate
  const attendanceValue = visibility.hasAttendanceData
    ? formatSmartPercent(attendance.ratePercent)
    : null;
  const attendedEffectiveCount =
    attendance.presentCount +
    (dataset.attendancePolicy.lateCountsAsPresent ? attendance.lateCount : 0);
  const attendanceContext = visibility.hasAttendanceData
    ? attendance.lateCount > 0
      ? `${attendedEffectiveCount} of ${attendance.conductedCount} · ${attendance.lateCount} late`
      : `${attendance.presentCount} of ${attendance.conductedCount} conducted`
    : "Attendance records are not available yet.";
  const attendanceDelta =
    visibility.hasAttendanceData && attendance.weekOverWeekDeltaPp !== null
      ? {
          label: formatPercentagePoints(attendance.weekOverWeekDeltaPp, 0),
          tone:
            attendance.weekOverWeekDeltaPp > 0
              ? ("positive" as const)
              : attendance.weekOverWeekDeltaPp < 0
                ? ("negative" as const)
                : ("neutral" as const),
          direction:
            attendance.weekOverWeekDeltaPp > 0
              ? ("up" as const)
              : attendance.weekOverWeekDeltaPp < 0
                ? ("down" as const)
                : ("flat" as const),
        }
      : null;

  const attendanceBars: SparkBarDatum[] = attendance.sessionSeries.map((s) => ({
    key: s.id,
    value: s.status === "present" ? 94 : s.status === "late" ? 64 : 22,
    tone:
      s.status === "present"
        ? "primary"
        : s.status === "late"
          ? "secondary"
          : "muted",
  }));

  // 2. Assessment Average
  const assessmentValue = visibility.hasPublishedResults
    ? formatSmartPercent(assessments.overallAveragePercent)
    : null;
  const assessmentDeltaVal =
    assessments.overallAveragePercent !== null &&
    assessments.batchAveragePercent !== null
      ? Math.round(
          (assessments.overallAveragePercent - assessments.batchAveragePercent) *
            10
        ) / 10
      : null;
  const assessmentContext = visibility.hasPublishedResults
    ? assessmentDeltaVal !== null
      ? "vs S04 avg"
      : `${assessments.publishedCount} published`
    : "Results appear after publication.";
  const assessmentDelta =
    assessmentDeltaVal !== null
      ? {
          label: formatPercentagePoints(assessmentDeltaVal, 1),
          tone:
            assessmentDeltaVal >= 0
              ? ("positive" as const)
              : ("negative" as const),
          direction:
            assessmentDeltaVal > 0
              ? ("up" as const)
              : assessmentDeltaVal < 0
                ? ("down" as const)
                : ("flat" as const),
        }
      : null;

  const scoreSeries = assessments.trendPoints.map((p) => p.studentPercent);

  // 3. Topics Completed
  const topicsValue = visibility.hasPublishedTopics
    ? `${roadmap.completed} / ${roadmap.totalPublished}`
    : null;
  const topicsContext = visibility.hasPublishedTopics
    ? `${roadmap.inProgress} in progress`
    : "Topics appear when released.";
  const topicsDelta =
    visibility.hasPublishedTopics && roadmap.completedPercent !== null
      ? {
          label: formatPercent(roadmap.completedPercent, 0),
          tone: "brand" as const,
          direction: "none" as const,
        }
      : null;

  const topicSegments = [
    { key: "completed", value: roadmap.completed, color: "var(--color-brand-600)" },
    { key: "in_progress", value: roadmap.inProgress, color: "var(--color-chart-batch)" },
    { key: "upcoming", value: roadmap.upcoming, color: "var(--color-chart-upcoming)" },
    { key: "not_started", value: roadmap.notStarted, color: "#EEF0F4" },
  ];

  // 4. Section Rank
  const rankValue =
    visibility.hasPublishedResults && rankSnapshot
      ? `#${rankSnapshot.rank}`
      : null;
  const rankContext =
    visibility.hasPublishedResults && rankSnapshot
      ? `of ${rankSnapshot.eligible} eligible`
      : "Requires published results.";
  const rankDelta =
    visibility.hasPublishedResults && rankSnapshot
      ? {
          label: `Top ${rankSnapshot.topPercent}%`,
          tone: "brand" as const,
          direction: "none" as const,
        }
      : null;

  return (
    <section
      id="kpi-strip"
      aria-label="Key placement training metrics"
      className={cn(
        "grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4",
        className
      )}
    >
      <DashboardKpiCard
        label="Attendance"
        value={attendanceValue}
        emptyValueLabel="Not available yet"
        contextText={attendanceContext}
        delta={attendanceDelta}
        microChart={
          attendanceBars.length > 0 ? <SparkBars items={attendanceBars} /> : null
        }
        tooltipDefinition={dataset.attendancePolicy.formulaDescription}
        tooltipPeriodLabel={
          visibility.hasAttendanceData
            ? attendance.cancelledCount > 0
              ? `${attendance.conductedCount} conducted (${attendance.cancelledCount} cancelled excluded)`
              : `${attendance.conductedCount} conducted sessions`
            : "No conducted sessions recorded"
        }
        href="/attendance"
      />

      <DashboardKpiCard
        label="Assessment average"
        value={assessmentValue}
        emptyValueLabel="Not available yet"
        contextText={assessmentContext}
        delta={assessmentDelta}
        microChart={
          scoreSeries.length > 0 ? <Sparkline values={scoreSeries} /> : null
        }
        tooltipDefinition="Average of your normalized percentage scores (0–100%) across all published assessments, compared against the Section S04 average."
        tooltipPeriodLabel={
          visibility.hasPublishedResults
            ? `${assessments.publishedCount} published ${assessments.publishedCount === 1 ? "assessment" : "assessments"}`
            : "No published results yet"
        }
        href="/performance"
      />

      <DashboardKpiCard
        label="Topics completed"
        value={topicsValue}
        emptyValueLabel="Not released yet"
        contextText={topicsContext}
        delta={topicsDelta}
        microChart={
          visibility.hasPublishedTopics ? (
            <MiniDonut segments={topicSegments} />
          ) : null
        }
        tooltipDefinition="Completed syllabus topics out of published topics currently in scope. Unconfirmed topics for Months 2–4 appear when released."
        tooltipPeriodLabel={
          visibility.hasPublishedTopics
            ? `${roadmap.totalPublished} published topics`
            : "Syllabus not released yet"
        }
        href="/roadmap"
      />

      <DashboardKpiCard
        label="Section rank"
        value={rankValue}
        emptyValueLabel="Not available yet"
        contextText={rankContext}
        delta={rankDelta}
        microChart={
          rankSnapshot ? (
            <RankBars standingPercent={rankSnapshot.standingPercent} />
          ) : null
        }
        tooltipDefinition="Your current Section S04 standing based on overall normalized average across published assessments. Ties break by completed count, then latest comparable score."
        tooltipPeriodLabel={
          rankSnapshot
            ? `Section ${dataset.student.section} · ${rankSnapshot.eligible} eligible students`
            : "No published rankings yet"
        }
        href="/performance"
      />
    </section>
  );
}

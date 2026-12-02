import { AssessmentPerformanceChart } from "@/components/dashboard/AssessmentPerformanceChart";
import { DashboardKpiGrid } from "@/components/dashboard/DashboardKpiGrid";
import { LearnerTrends } from "@/components/dashboard/LearnerTrends";
import { ProgrammeHero } from "@/components/dashboard/ProgrammeHero";
import { RoadmapProgress } from "@/components/dashboard/RoadmapProgress";
import { TopLearners } from "@/components/dashboard/TopLearners";
import { UpNextCard } from "@/components/dashboard/UpNextCard";
import { WeeklyAttendance } from "@/components/dashboard/WeeklyAttendance";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { usePortalData } from "@/app/portal-context";

/**
 * S04 Student Dashboard — 5-row v2 hierarchy (8 cohesive blocks):
 * Row 1: ProgrammeHero (12 cols)
 * Row 2: DashboardKpiGrid (4 equal KPI cards with micro-charts + footer strips)
 * Row 3: AssessmentPerformanceChart (8 cols, conditional) + UpNextCard (4 cols)
 * Row 4: TopLearners (7 cols, conditional) + LearnerTrends hex bloom (5 cols)
 * Row 5: WeeklyAttendance tile strip (7 cols) + RoadmapProgress tick-bar (5 cols)
 */
export function DashboardPage() {
  const data = usePortalData();
  const { showLeaderboard, showScoreTrendChart } = data.metrics.visibility;

  return (
    <DashboardLayout data={data} pageTitle="Dashboard" pageSubtitle="">
      <div className="flex min-w-0 flex-col gap-6">
        {/* Row 1: Orientation Hero (Full Width) */}
        <ProgrammeHero />

        {/* Row 2: 4-Column KPI Strip */}
        <DashboardKpiGrid />

        {/* Row 3: Assessment Performance (8 cols at xl, full at lg) + Up Next (4 cols at xl) */}
        <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
          {showScoreTrendChart && (
            <AssessmentPerformanceChart className="min-w-0 xl:col-span-8" />
          )}
          <UpNextCard
            className={
              showScoreTrendChart
                ? "min-w-0 xl:col-span-4"
                : "min-w-0 xl:col-span-12"
            }
          />
        </div>

        {/* Row 4: Top Learners (7 cols, conditional) + Learner Trends Hex Bloom (5 cols) */}
        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
          {showLeaderboard && (
            <TopLearners className="min-w-0 lg:col-span-7" />
          )}
          <LearnerTrends
            className={
              showLeaderboard
                ? "min-w-0 lg:col-span-5"
                : "min-w-0 lg:col-span-12"
            }
          />
        </div>

        {/* Row 5: This Week Attendance (7 cols) + Course Progress Tick-Bar (5 cols) */}
        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
          <WeeklyAttendance className="min-w-0 lg:col-span-7" />
          <RoadmapProgress className="min-w-0 lg:col-span-5" />
        </div>
      </div>
    </DashboardLayout>
  );
}

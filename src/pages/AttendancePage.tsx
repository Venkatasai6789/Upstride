import { useCallback, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { usePortalData } from "@/app/portal-context";
import { ActivityByDayMatrix } from "@/components/attendance/ActivityByDayMatrix";
import { AttendanceKpiStrip } from "@/components/attendance/AttendanceKpiStrip";
import { AttendanceSheet } from "@/components/attendance/AttendanceSheet";
import { AttendanceStandingCard } from "@/components/attendance/AttendanceStandingCard";
import { AttendanceTrendChart } from "@/components/attendance/AttendanceTrendChart";
import { SessionAttendanceSheet } from "@/components/attendance/SessionAttendanceSheet";
import { WeeklyAttendanceChart } from "@/components/attendance/WeeklyAttendanceChart";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  computeAttendancePageAnalytics,
  filterAttendanceSessions,
  paginateItems,
  type AttendanceSortOrder,
  type AttendanceStatusFilter,
  type DeliveryFilter,
  type EnrichedAttendanceSession,
} from "@/lib/attendance";

const VALID_STATUSES = new Set<AttendanceStatusFilter>([
  "all",
  "present",
  "late",
  "absent",
  "future",
  "cancelled",
]);

const VALID_DELIVERIES = new Set<DeliveryFilter>(["all", "online", "offline"]);
const VALID_PAGE_SIZES = new Set<number>([5, 8, 13]);

function parseStatusParam(raw: string | null): AttendanceStatusFilter {
  if (raw && VALID_STATUSES.has(raw as AttendanceStatusFilter)) {
    return raw as AttendanceStatusFilter;
  }
  return "all";
}

function parseDeliveryParam(raw: string | null): DeliveryFilter {
  if (raw && VALID_DELIVERIES.has(raw as DeliveryFilter)) {
    return raw as DeliveryFilter;
  }
  return "all";
}

function parseSortParam(raw: string | null): AttendanceSortOrder {
  if (raw === "newest" || raw === "oldest") return raw;
  return "recorded";
}

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * S04 Student Attendance Page — SkillHub-calibrated analytics workspace built strictly
 * on the live S04 v4 pure-white & whisper-depth system:
 * - Row 1: AttendanceKpiStrip (4 summary cards synced 1:1 with Dashboard KPI & LearnerTrends)
 * - Row 2 (6/6): WeeklyAttendanceChart + AttendanceTrendChart
 * - Row 3 (6/6): AttendanceStandingCard (arc gauge + module/delivery breakdown) + ActivityByDayMatrix (squared tiles)
 * - Row 4 (12 cols): Paginated Class Attendance Sheet + SessionAttendanceSheet inspection drawer
 * - URL-synced filter, search, pagination, and deep-linked session state (preserving ?mode=empty).
 */
export function AttendancePage() {
  const data = usePortalData();
  const { dataset, metrics } = data;
  const [searchParams, setSearchParams] = useSearchParams();
  const sheetSectionRef = useRef<HTMLDivElement>(null);

  const analytics = useMemo(
    () => computeAttendancePageAnalytics(dataset, metrics),
    [dataset, metrics]
  );

  // URL-synced stateful controls (uses ?delivery= so ?mode=empty stays undisturbed)
  const statusFilter = parseStatusParam(searchParams.get("status"));
  const deliveryFilter = parseDeliveryParam(searchParams.get("delivery"));
  const rawWeekFilter = searchParams.get("week") ?? "all";
  const weekFilter =
    rawWeekFilter === "all" ||
    analytics.availableWeeks.some((w) => w.weekKey === rawWeekFilter)
      ? rawWeekFilter
      : "all";
  const rawModuleFilter = searchParams.get("module") ?? "all";
  const moduleFilter =
    rawModuleFilter === "all" ||
    analytics.availableModules.includes(rawModuleFilter)
      ? rawModuleFilter
      : "all";
  const searchQuery = searchParams.get("q") ?? "";
  const sortOrder = parseSortParam(searchParams.get("sort"));
  const requestedPage = parsePositiveInt(searchParams.get("page"), 1);
  const rawSize = parsePositiveInt(searchParams.get("size"), 5);
  const pageSize = VALID_PAGE_SIZES.has(rawSize) ? rawSize : 5;
  const selectedSessionId = searchParams.get("session");

  const updateParams = useCallback(
    (
      updates: Record<string, string | null>,
      options?: { resetPage?: boolean }
    ) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (value === null || value === "" || value === "all") {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          if (options?.resetPage) {
            next.delete("page");
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const filteredSessions = useMemo(
    () =>
      filterAttendanceSessions(analytics.enrichedSessions, {
        status: statusFilter,
        deliveryMode: deliveryFilter,
        weekKey: weekFilter,
        moduleTitle: moduleFilter,
        searchQuery,
        sortOrder,
      }),
    [
      analytics.enrichedSessions,
      statusFilter,
      deliveryFilter,
      weekFilter,
      moduleFilter,
      searchQuery,
      sortOrder,
    ]
  );

  const pagination = useMemo(
    () => paginateItems(filteredSessions, requestedPage, pageSize),
    [filteredSessions, requestedPage, pageSize]
  );

  const inspectedSession = useMemo<EnrichedAttendanceSession | null>(() => {
    if (!selectedSessionId) return null;
    return (
      analytics.enrichedSessions.find(
        (entry) => entry.session.id === selectedSessionId
      ) ?? null
    );
  }, [analytics.enrichedSessions, selectedSessionId]);

  const handleJumpToSheet = useCallback(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    sheetSectionRef.current?.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const handleInspectSession = useCallback(
    (item: EnrichedAttendanceSession) => {
      updateParams({ session: item.session.id });
    },
    [updateParams]
  );

  const handleCloseSheet = useCallback(() => {
    updateParams({ session: null });
  }, [updateParams]);

  const handleResetFilters = useCallback(() => {
    updateParams(
      {
        status: null,
        delivery: null,
        week: null,
        module: null,
        q: null,
      },
      { resetPage: true }
    );
  }, [updateParams]);

  const activePhaseTitle = metrics.programmeProgress.currentPhaseTitle;
  const asOfDayIso = dataset.asOfDate.slice(0, 10);

  return (
    <DashboardLayout
      data={data}
      pageTitle="Attendance"
      pageSubtitle="Session attendance history and weekly summaries"
    >
      <div className="flex min-w-0 flex-col gap-6">
        {/* Row 1: 4-Column Attendance KPI Strip */}
        <AttendanceKpiStrip
          kpi={analytics.kpi}
          sessionSeries={metrics.attendance.sessionSeries}
          policy={dataset.attendancePolicy}
        />

        {/* Row 2: SkillHub Top Analytics Row — Weekly Overview Bars (6 cols) + Consistency Trend Curve (6 cols) */}
        <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
          <WeeklyAttendanceChart
            weeklyBars={analytics.weeklyBars}
            policy={dataset.attendancePolicy}
            selectedWeekKey={weekFilter}
            onSelectWeek={(wk) =>
              updateParams({ week: wk }, { resetPage: true })
            }
            onJumpToSheet={handleJumpToSheet}
            className="min-w-0 xl:col-span-6"
          />

          <AttendanceTrendChart
            cumulativeTrend={analytics.cumulativeTrend}
            weeklyBars={analytics.weeklyBars}
            deltaVsTargetPp={analytics.kpi.deltaVsTargetPp}
            className="min-w-0 xl:col-span-6"
          />
        </div>

        {/* Row 3: SkillHub Bottom Analytics Row — Attendance Standing Arc Gauge (6 cols) + Squared Activity by Day (6 cols) */}
        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-12">
          <AttendanceStandingCard
            ratePercent={analytics.kpi.ratePercent}
            conductedCount={analytics.kpi.conductedCount}
            moduleBreakdown={analytics.moduleBreakdown}
            deliveryBreakdown={analytics.deliveryBreakdown}
            activePhaseTitle={activePhaseTitle}
            selectedModule={moduleFilter}
            selectedDelivery={deliveryFilter}
            onSelectModule={(mod) =>
              updateParams({ module: mod }, { resetPage: true })
            }
            onSelectDelivery={(del) =>
              updateParams({ delivery: del }, { resetPage: true })
            }
            className="min-w-0 lg:col-span-6"
          />

          <ActivityByDayMatrix
            weekMatrix={analytics.weekMatrix}
            slotMatrix={analytics.slotMatrix}
            onInspectSession={handleInspectSession}
            className="min-w-0 lg:col-span-6"
          />
        </div>

        {/* Row 4: Full-Width Paginated Class Attendance Sheet */}
        <div ref={sheetSectionRef} className="min-w-0 scroll-mt-20">
          <AttendanceSheet
            pagination={pagination}
            totalSessionsCount={analytics.kpi.totalSessionsCount}
            conductedCount={analytics.kpi.conductedCount}
            statusCounts={analytics.statusCounts}
            availableWeeks={analytics.availableWeeks}
            asOfDayIso={asOfDayIso}
            policy={dataset.attendancePolicy}
            statusFilter={statusFilter}
            deliveryFilter={deliveryFilter}
            weekFilter={weekFilter}
            moduleFilter={moduleFilter}
            searchQuery={searchQuery}
            sortOrder={sortOrder}
            pageSize={pageSize}
            selectedSessionId={selectedSessionId}
            onStatusFilterChange={(next) =>
              updateParams({ status: next }, { resetPage: true })
            }
            onDeliveryFilterChange={(next) =>
              updateParams({ delivery: next }, { resetPage: true })
            }
            onWeekFilterChange={(next) =>
              updateParams({ week: next }, { resetPage: true })
            }
            onModuleFilterChange={(next) =>
              updateParams({ module: next }, { resetPage: true })
            }
            onSearchQueryChange={(next) =>
              updateParams({ q: next }, { resetPage: true })
            }
            onSortOrderChange={(next) =>
              updateParams(
                { sort: next === "recorded" ? null : next },
                { resetPage: true }
              )
            }
            onPageChange={(nextPage) =>
              updateParams({ page: nextPage <= 1 ? null : String(nextPage) })
            }
            onPageSizeChange={(nextSize) =>
              updateParams(
                { size: nextSize === 5 ? null : String(nextSize) },
                { resetPage: true }
              )
            }
            onResetFilters={handleResetFilters}
            onInspectSession={handleInspectSession}
          />
        </div>
      </div>

      {/* Right-Side Session Attendance Inspection Sheet */}
      <SessionAttendanceSheet
        item={inspectedSession}
        allItems={
          filteredSessions.length > 0
            ? filteredSessions
            : analytics.enrichedSessions
        }
        policy={dataset.attendancePolicy}
        onClose={handleCloseSheet}
        onSelectSession={handleInspectSession}
      />
    </DashboardLayout>
  );
}

import { useCallback, useId, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, Info } from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ScheduleAgendaView } from "@/components/schedule/ScheduleAgendaView";
import { ScheduleCalendarHeader } from "@/components/schedule/ScheduleCalendarHeader";
import { ScheduleMonthGrid } from "@/components/schedule/ScheduleMonthGrid";
import { ScheduleSessionSheet } from "@/components/schedule/ScheduleSessionSheet";
import { ScheduleToolbar } from "@/components/schedule/ScheduleToolbar";
import { ScheduleWeekGrid } from "@/components/schedule/ScheduleWeekGrid";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import {
  addDaysIso,
  addMonthsIso,
  buildAgendaGroups,
  buildEnrichedScheduleSessions,
  buildMonthCalendarLayout,
  buildWeekTimetableLayout,
  computeScheduleSummary,
  filterScheduleSessions,
  getWeekMonday,
  toIsoDate,
  type EnrichedScheduleSession,
  type ScheduleDeliveryFilter,
  type SchedulePhaseFilter,
  type ScheduleStatusFilter,
  type ScheduleViewMode,
} from "@/lib/schedule";
import { parseSafeDate } from "@/lib/formatters";
import type { ProgrammePhaseId, SessionStatus } from "@/types/dashboard";

const VALID_VIEWS = new Set<ScheduleViewMode>(["week", "month", "agenda"]);
const VALID_DELIVERIES = new Set<ScheduleDeliveryFilter>([
  "all",
  "online",
  "offline",
]);
const VALID_STATUSES = new Set<ScheduleStatusFilter>([
  "all",
  "scheduled",
  "online_link_available",
  "online_link_pending",
  "offline_venue_published",
  "rescheduled",
  "completed",
  "cancelled",
]);
const VALID_PHASES = new Set<SchedulePhaseFilter>([
  "all",
  "month-1",
  "month-2",
  "month-3",
  "month-4",
]);

function parseViewParam(raw: string | null): ScheduleViewMode {
  if (raw && VALID_VIEWS.has(raw as ScheduleViewMode)) {
    return raw as ScheduleViewMode;
  }
  return "week";
}

function parseDeliveryParam(raw: string | null): ScheduleDeliveryFilter {
  if (raw && VALID_DELIVERIES.has(raw as ScheduleDeliveryFilter)) {
    return raw as ScheduleDeliveryFilter;
  }
  return "all";
}

function parseStatusParam(raw: string | null): ScheduleStatusFilter {
  if (raw && VALID_STATUSES.has(raw as SessionStatus)) {
    return raw as ScheduleStatusFilter;
  }
  return "all";
}

function parsePhaseParam(raw: string | null): SchedulePhaseFilter {
  if (raw && VALID_PHASES.has(raw as ProgrammePhaseId)) {
    return raw as SchedulePhaseFilter;
  }
  return "all";
}

function parseAnchorDateParam(raw: string | null, fallbackIso: string): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return fallbackIso;
  const parsed = parseSafeDate(raw);
  return Number.isNaN(parsed.getTime()) ? fallbackIso : raw;
}

function LegendHatchSwatch() {
  const patternId = useId();
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="size-3 shrink-0 rounded-[3px] border border-border bg-[#FAFBFD]"
      viewBox="0 0 12 12"
    >
      <defs>
        <pattern
          id={patternId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M-1,1 L1,-1 M-1,7 L7,-1 M5,7 L7,5"
            stroke="#C7CDD8"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="12" height="12" fill={`url(#${patternId})`} />
    </svg>
  );
}

/**
 * S04 Student Schedule Page (`/schedule`):
 * - Follows the attached reference timetable composition pixel-for-pixel while
 *   honouring S04 v4 pure-white & whisper-depth palette and domain integrity:
 *   - Removes "All events / Teams / Public" tabs, in-page search bar,
 *     "Schedule" / "+ Add event" buttons, and multi-avatar `+7` stacks.
 *   - Replaces `+7` with Course Coordinator + Google Meet / Classroom Room tags.
 *   - Strikes off unscheduled days with crisp SVG diagonal hatching (zero CSS gradients).
 *   - Uses S04's consistent filter flow (Delivery SegmentedControl, pastel-pill Status
 *     Popover, Phase Select) + joined [ ← | Today | → ] + [ Week view ⌄ ] selector.
 *   - Preserves ?mode=empty by keeping all URL parameters isolated from ?mode=.
 */
export function SchedulePage() {
  const data = usePortalData();
  const { dataset, metrics } = data;
  const [searchParams, setSearchParams] = useSearchParams();

  const asOfDayIso = dataset.asOfDate.slice(0, 10);

  const enrichedSessions = useMemo(
    () => buildEnrichedScheduleSessions(dataset, metrics),
    [dataset, metrics]
  );

  const summary = useMemo(
    () => computeScheduleSummary(enrichedSessions),
    [enrichedSessions]
  );

  const viewMode = parseViewParam(searchParams.get("view"));
  const deliveryFilter = parseDeliveryParam(searchParams.get("delivery"));
  const statusFilter = parseStatusParam(searchParams.get("status"));
  const phaseFilter = parsePhaseParam(searchParams.get("phase"));
  const anchorDateIso = parseAnchorDateParam(
    searchParams.get("date"),
    asOfDayIso
  );
  const selectedSessionId = searchParams.get("session");

  const updateParams = useCallback(
    (updates: Record<string, string | null>, replace = true) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(updates)) {
            if (
              value === null ||
              value === "" ||
              value === "all" ||
              (key === "view" && value === "week") ||
              (key === "date" && value === asOfDayIso)
            ) {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          }
          return next;
        },
        { replace }
      );
    },
    [asOfDayIso, setSearchParams]
  );

  const filteredSessions = useMemo(
    () =>
      filterScheduleSessions(enrichedSessions, {
        delivery: deliveryFilter,
        status: statusFilter,
        phase: phaseFilter,
      }),
    [enrichedSessions, deliveryFilter, statusFilter, phaseFilter]
  );

  const weekLayout = useMemo(
    () =>
      buildWeekTimetableLayout(
        enrichedSessions,
        filteredSessions,
        anchorDateIso,
        dataset,
        metrics
      ),
    [enrichedSessions, filteredSessions, anchorDateIso, dataset, metrics]
  );

  const monthLayout = useMemo(
    () =>
      buildMonthCalendarLayout(
        enrichedSessions,
        filteredSessions,
        anchorDateIso,
        asOfDayIso
      ),
    [enrichedSessions, filteredSessions, anchorDateIso, asOfDayIso]
  );

  const agendaGroups = useMemo(
    () => buildAgendaGroups(filteredSessions, asOfDayIso),
    [filteredSessions, asOfDayIso]
  );

  const inspectedSession = useMemo<EnrichedScheduleSession | null>(() => {
    if (!selectedSessionId) return null;
    return (
      enrichedSessions.find(
        (entry) => entry.session.id === selectedSessionId
      ) ?? null
    );
  }, [enrichedSessions, selectedSessionId]);

  const hasActiveFilters =
    deliveryFilter !== "all" ||
    statusFilter !== "all" ||
    phaseFilter !== "all";

  const handleNavigatePeriod = useCallback(
    (direction: -1 | 1) => {
      if (viewMode === "month") {
        updateParams({ date: addMonthsIso(anchorDateIso, direction) });
      } else {
        updateParams({ date: addDaysIso(anchorDateIso, direction * 7) });
      }
    },
    [anchorDateIso, updateParams, viewMode]
  );

  const handleJumpToday = useCallback(() => {
    updateParams({ date: null });
  }, [updateParams]);

  const handleResetFilters = useCallback(() => {
    updateParams({
      delivery: null,
      status: null,
      phase: null,
    });
  }, [updateParams]);

  const handleSelectSession = useCallback(
    (item: EnrichedScheduleSession) => {
      updateParams({ session: item.session.id }, false);
    },
    [updateParams]
  );

  const handleCloseSheet = useCallback(() => {
    updateParams({ session: null }, true);
  }, [updateParams]);

  const activeHeadingTitle =
    viewMode === "month"
      ? monthLayout.headingTitle
      : viewMode === "agenda"
        ? "Full Programme Agenda"
        : weekLayout.headingTitle;

  const activeSubtitleLine =
    viewMode === "month"
      ? `${monthLayout.dateRangeLabel} · ${monthLayout.totalVisibleCount} ${monthLayout.totalVisibleCount === 1 ? "class" : "classes"}`
      : viewMode === "agenda"
        ? `${filteredSessions.length} of ${summary.totalCount} sessions shown`
        : `${weekLayout.dateRangeLabel} · ${weekLayout.weekLabel} · ${weekLayout.totalVisibleCount} ${weekLayout.totalVisibleCount === 1 ? "class" : "classes"}`;

  const asOfMonthKey = asOfDayIso.slice(0, 7);
  const asOfWeekKey = toIsoDate(getWeekMonday(parseSafeDate(asOfDayIso)));
  const isOnTodayPeriod =
    viewMode === "month"
      ? monthLayout.monthKey === asOfMonthKey
      : weekLayout.weekStartIso === asOfWeekKey;

  const selectedPhaseObj =
    phaseFilter !== "all"
      ? dataset.phases.find((p) => p.id === phaseFilter)
      : null;

  return (
    <DashboardLayout
      data={data}
      pageTitle="Schedule"
      pageSubtitle="Variable evening sessions, venues, and online links"
    >
      <div className="flex min-w-0 flex-col gap-5">
        {/* Top Filter & Mode Strip (Consistent with Assessments / Attendance / Roadmap) */}
        <ScheduleToolbar
          summary={summary}
          filteredCount={filteredSessions.length}
          phases={dataset.phases}
          deliveryFilter={deliveryFilter}
          statusFilter={statusFilter}
          phaseFilter={phaseFilter}
          onDeliveryChange={(next) => updateParams({ delivery: next })}
          onStatusChange={(next) => updateParams({ status: next })}
          onPhaseChange={(next) => updateParams({ phase: next })}
          onResetFilters={handleResetFilters}
        />

        {/* Empty Dataset Safeguard (?mode=empty — never fabricates sessions) */}
        {summary.totalCount === 0 ? (
          <EmptyStateCard
            icon={CalendarDays}
            title="No training sessions published yet"
            description={`Variable evening class timings, classroom room numbers, and Google Meet links for Section ${dataset.student.section} will appear here once published by your coordinator.`}
            className="min-h-[280px]"
          />
        ) : (
          <section
            aria-label="Section S04 class schedule"
            className="s04-card flex min-w-0 flex-col overflow-hidden"
          >
            {/* Reference-Calibrated Card Header */}
            <ScheduleCalendarHeader
              asOfDateIso={asOfDayIso}
              headingTitle={activeHeadingTitle}
              subtitleLine={activeSubtitleLine}
              viewMode={viewMode}
              isOnTodayPeriod={isOnTodayPeriod}
              onNavigatePeriod={handleNavigatePeriod}
              onJumpToday={handleJumpToday}
              onViewModeChange={(next) => updateParams({ view: next })}
            />

            {/* Primary Timetable / Month / Agenda Body */}
            {viewMode === "week" ? (
              <ScheduleWeekGrid
                layout={weekLayout}
                selectedSessionId={selectedSessionId}
                hasActiveFilters={hasActiveFilters}
                onSelectSession={handleSelectSession}
                onNavigateWeek={handleNavigatePeriod}
                onJumpToday={handleJumpToday}
                onResetFilters={handleResetFilters}
              />
            ) : viewMode === "month" ? (
              <ScheduleMonthGrid
                layout={monthLayout}
                selectedSessionId={selectedSessionId}
                onSelectSession={handleSelectSession}
              />
            ) : (
              <ScheduleAgendaView
                groups={agendaGroups}
                selectedSessionId={selectedSessionId}
                hasActiveFilters={hasActiveFilters}
                onSelectSession={handleSelectSession}
                onResetFilters={handleResetFilters}
              />
            )}

            {/* Calm Bottom Key / Legend Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-surface-subtle/60 px-4 py-2.5 text-[11.5px] leading-4 text-text-supporting sm:px-6">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-[3px] border border-[#C5DAF8] bg-[#EEF5FE]"
                  />
                  <span>Online (Google Meet)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-[3px] border border-[#F0D6AB] bg-[#FDF6EC]"
                  />
                  <span>Offline (Classroom venue)</span>
                </span>
                {viewMode !== "agenda" && (
                  <span className="inline-flex items-center gap-1.5">
                    <LegendHatchSwatch />
                    <span>No class scheduled</span>
                  </span>
                )}
              </div>

              <span className="text-[11px] text-text-supporting">
                Select any class card for coordinator, room, or Google Meet details
              </span>
            </div>
          </section>
        )}

        {/* Honest Programme Phase Note (Zero Invented Syllabus Content for Months 2–4) */}
        {selectedPhaseObj && !selectedPhaseObj.syllabusConfirmed && (
          <div className="flex items-start gap-2 rounded-[10px] border border-border-subtle bg-surface-subtle px-4 py-3 text-xs leading-[18px] text-text-supporting">
            <Info
              className="mt-0.5 size-3.5 shrink-0 text-icon"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <p>
              Month {selectedPhaseObj.monthNumber} ({selectedPhaseObj.title})
              class dates, coordinators, and venues will appear once that phase
              schedule is published.
            </p>
          </div>
        )}
      </div>

      {/* Right-Side Session Inspector Sheet */}
      <ScheduleSessionSheet
        item={inspectedSession}
        allItems={
          filteredSessions.length > 0 ? filteredSessions : enrichedSessions
        }
        onClose={handleCloseSheet}
        onSelectSession={handleSelectSession}
      />
    </DashboardLayout>
  );
}

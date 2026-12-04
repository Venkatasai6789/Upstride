import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays } from "lucide-react";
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
  type ScheduleViewMode,
} from "@/lib/schedule";
import { parseSafeDate } from "@/lib/formatters";

const VALID_VIEWS = new Set<ScheduleViewMode>(["week", "month", "agenda"]);
const VALID_DELIVERIES = new Set<ScheduleDeliveryFilter>([
  "all",
  "online",
  "offline",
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

function parseAnchorDateParam(raw: string | null, fallbackIso: string): string {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return fallbackIso;
  const parsed = parseSafeDate(raw);
  return Number.isNaN(parsed.getTime()) ? fallbackIso : raw;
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
        status: "all",
        phase: "all",
      }),
    [enrichedSessions, deliveryFilter]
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

  const hasActiveFilters = deliveryFilter !== "all";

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

  return (
    <DashboardLayout
      data={data}
      pageTitle="Schedule"
      pageSubtitle="Variable evening sessions, venues, and online links"
    >
      <div className="flex min-w-0 flex-col gap-5">
        {/* Top Filter & Mode Strip */}
        <ScheduleToolbar
          summary={summary}
          filteredCount={filteredSessions.length}
          deliveryFilter={deliveryFilter}
          onDeliveryChange={(next) => updateParams({ delivery: next })}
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

            {/* Bottom Legend Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-subtle px-5 py-3.5 text-xs text-text-supporting sm:px-6">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-[3px] border border-[#cfdcf6] bg-[#f0f5ff]"
                  />
                  <span>Online (Google Meet)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-3 rounded-[3px] border border-[#f0dfb6] bg-[#fff8ea]"
                  />
                  <span>Offline (Classroom venue)</span>
                </span>
                {viewMode !== "agenda" && (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-3 rounded-[3px] border border-border bg-surface"
                    />
                    <span>No class scheduled</span>
                  </span>
                )}
              </div>
            </div>
          </section>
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

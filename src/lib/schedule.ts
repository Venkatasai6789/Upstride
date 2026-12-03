import type { AssessmentRecord } from "@/types/assessment";
import type {
  DashboardComputedMetrics,
  DashboardDataset,
  DeliveryMode,
  ProgrammePhase,
  ProgrammePhaseId,
  RoadmapTopic,
  SessionStatus,
  TrainingSession,
} from "@/types/dashboard";
import {
  formatDate,
  formatShortDate,
  formatTimeRange,
  parseSafeDate,
} from "./formatters";

export type ScheduleViewMode = "week" | "month" | "agenda";
export type ScheduleDeliveryFilter = "all" | DeliveryMode;
export type ScheduleStatusFilter = "all" | SessionStatus;
export type SchedulePhaseFilter = "all" | ProgrammePhaseId;

export interface ScheduleStatusMeta {
  label: string;
  shortLabel: string;
  pillClass: string;
  dotClass: string;
  description: string;
}

export interface EnrichedScheduleSession {
  session: TrainingSession;
  phase: ProgrammePhase | null;
  phaseLabel: string;
  moduleTitle: string;
  linkedTopic: RoadmapTopic | null;
  linkedAssessment: AssessmentRecord | null;
  weekKey: string;
  weekLabel: string;
  weekDateRange: string;
  startMinutes: number;
  endMinutes: number;
  compactLocation: string;
  platformTag: string;
  coordinatorInitials: string;
  isToday: boolean;
  isPast: boolean;
  isCancelled: boolean;
  isJoinable: boolean;
  statusMeta: ScheduleStatusMeta;
}

export interface ScheduleFilterOptions {
  delivery: ScheduleDeliveryFilter;
  status: ScheduleStatusFilter;
  phase: SchedulePhaseFilter;
}

export interface SchedulePageSummary {
  totalCount: number;
  onlineCount: number;
  offlineCount: number;
  upcomingCount: number;
  completedCount: number;
  cancelledCount: number;
  rescheduledCount: number;
  statusCounts: Record<ScheduleStatusFilter, number>;
  phaseCounts: Record<SchedulePhaseFilter, number>;
}

export interface PositionedScheduleBlock {
  item: EnrichedScheduleSession;
  topPercent: number;
  heightPercent: number;
  laneIndex: number;
  laneCount: number;
}

export interface WeekTimetableDay {
  isoDate: string;
  dayNumber: string;
  weekdayShort: string;
  headerLabel: string;
  isToday: boolean;
  isCurrentMonth: boolean;
  /** True when the authoritative schedule has 0 sessions on this weekday (unfiltered). */
  isUnscheduledDay: boolean;
  sessions: EnrichedScheduleSession[];
  blocks: PositionedScheduleBlock[];
}

export interface WeekTimetableHour {
  hour24: number;
  label: string;
  topPercent: number;
}

export interface WeekTimetableLayout {
  weekStartIso: string;
  weekEndIso: string;
  weekLabel: string;
  headingTitle: string;
  dateRangeLabel: string;
  startHour: number;
  endHour: number;
  hours: WeekTimetableHour[];
  days: WeekTimetableDay[];
  totalVisibleCount: number;
  visibleOnlineCount: number;
  visibleOfflineCount: number;
  hasTodayInRange: boolean;
  nowTopPercent: number | null;
}

export interface MonthCalendarCell {
  isoDate: string;
  dayNumber: string;
  weekdayShort: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isUnscheduledDay: boolean;
  sessions: EnrichedScheduleSession[];
}

export interface MonthCalendarLayout {
  monthKey: string;
  headingTitle: string;
  dateRangeLabel: string;
  weeks: MonthCalendarCell[][];
  totalVisibleCount: number;
  visibleOnlineCount: number;
  visibleOfflineCount: number;
}

export interface AgendaDayGroup {
  isoDate: string;
  isToday: boolean;
  sessions: EnrichedScheduleSession[];
}

export interface AgendaWeekGroup {
  weekKey: string;
  weekLabel: string;
  dateRangeLabel: string;
  isCurrentWeek: boolean;
  days: AgendaDayGroup[];
}

const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const WEEKDAYS_MON_SUN = [
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
  "SUN",
] as const;

const WEEKDAYS_TITLE = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getWeekMonday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

export function addDaysIso(isoDate: string, deltaDays: number): string {
  const d = parseSafeDate(isoDate);
  d.setDate(d.getDate() + deltaDays);
  return toIsoDate(d);
}

export function addMonthsIso(isoDate: string, deltaMonths: number): string {
  const d = parseSafeDate(isoDate);
  const targetMonth = new Date(d.getFullYear(), d.getMonth() + deltaMonths, 1);
  return toIsoDate(targetMonth);
}

export function parseTimeMinutes(time24: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return 18 * 60;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatHourLabel(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  if (normalized === 0) return "12 AM";
  if (normalized < 12) return `${normalized} AM`;
  if (normalized === 12) return "12 PM";
  return `${normalized - 12} PM`;
}

export function extractCompactLocation(session: TrainingSession): string {
  if (session.deliveryMode === "online") {
    return session.meetingPlatform ? `on ${session.meetingPlatform}` : "Online";
  }
  const venue = session.venue?.trim();
  if (!venue) return "Offline venue";
  const parts = venue.split("·").map((p) => p.trim());
  const roomOrHall = parts.find((p) =>
    /\b(room|hall|lab|auditorium)\b/i.test(p)
  );
  return roomOrHall ?? parts[0] ?? venue;
}

export function extractCoordinatorInitials(name: string): string {
  const cleaned = name
    .replace(/\b(prof|dr|mr|mrs|ms|miss)\.?/gi, "")
    .trim();
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return "S04";
  if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
  return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
}

export function getSessionStatusMeta(status: SessionStatus): ScheduleStatusMeta {
  switch (status) {
    case "online_link_available":
      return {
        label: "Link available",
        shortLabel: "Link ready",
        pillClass: "bg-[#E7F8F0] text-[#0E7359]",
        dotClass: "bg-[#1DB57C]",
        description:
          "Online session link has been published and opens safely in a new tab.",
      };
    case "online_link_pending":
      return {
        label: "Link pending",
        shortLabel: "Link pending",
        pillClass: "bg-[#FEF5DF] text-[#945D06]",
        dotClass: "bg-[#EBA517]",
        description:
          "Online session is scheduled; the Google Meet link will appear here once published.",
      };
    case "offline_venue_published":
      return {
        label: "Venue published",
        shortLabel: "Venue ready",
        pillClass: "bg-[#EEF6FD] text-[#1D62A8]",
        dotClass: "bg-[#2E90D8]",
        description:
          "In-person session with classroom venue confirmed for Section S04.",
      };
    case "scheduled":
      return {
        label: "Scheduled",
        shortLabel: "Scheduled",
        pillClass: "bg-[#F1EFFD] text-[#5447D9]",
        dotClass: "bg-[#5B50E5]",
        description: "Upcoming Section S04 training session.",
      };
    case "rescheduled":
      return {
        label: "Rescheduled",
        shortLabel: "Rescheduled",
        pillClass: "bg-[#FEF5DF] text-[#945D06]",
        dotClass: "bg-[#EBA517]",
        description:
          "Session date or evening timing was updated from the original timetable.",
      };
    case "completed":
      return {
        label: "Completed",
        shortLabel: "Completed",
        pillClass: "bg-[#E7F8F0] text-[#0E7359]",
        dotClass: "bg-[#1DB57C]",
        description: "This training session has already been conducted.",
      };
    case "cancelled":
      return {
        label: "Cancelled",
        shortLabel: "Cancelled",
        pillClass: "bg-[#F3F4F7] text-[#5D6677]",
        dotClass: "bg-[#9BA3B2]",
        description:
          "Session cancelled by coordinator and excluded from attendance denominators.",
      };
  }
}

function getProgramWeekLabel(
  weekMondayIso: string,
  programStartIso: string,
  bucketMap: Map<string, string>
): string {
  const existing = bucketMap.get(weekMondayIso);
  if (existing) return existing;

  const startMonday = getWeekMonday(parseSafeDate(programStartIso));
  const targetMonday = parseSafeDate(weekMondayIso);
  const diffWeeks = Math.round(
    (targetMonday.getTime() - startMonday.getTime()) / (7 * 24 * 60 * 60 * 1000)
  );
  if (diffWeeks >= 0 && diffWeeks < 24) {
    return `Week ${diffWeeks + 1}`;
  }
  return "Schedule week";
}

function formatWeekHeadingTitle(monday: Date, sunday: Date): string {
  const m1 = monday.getMonth();
  const m2 = sunday.getMonth();
  const y1 = monday.getFullYear();
  const y2 = sunday.getFullYear();

  if (m1 === m2 && y1 === y2) {
    return `${MONTHS_FULL[m1]} ${y1}`;
  }
  if (y1 === y2) {
    return `${MONTHS_SHORT[m1]} – ${MONTHS_SHORT[m2]} ${y1}`;
  }
  return `${MONTHS_SHORT[m1]} ${y1} – ${MONTHS_SHORT[m2]} ${y2}`;
}

/**
 * Enriches all sessions chronologically with linked phase, topic, assessment,
 * week context, compact room/platform tags, and coordinator initials.
 */
export function buildEnrichedScheduleSessions(
  dataset: DashboardDataset,
  metrics: DashboardComputedMetrics
): EnrichedScheduleSession[] {
  const asOfDayIso = dataset.asOfDate.slice(0, 10);
  const phaseMap = new Map(dataset.phases.map((p) => [p.id, p]));
  const topicMap = new Map(dataset.topics.map((t) => [t.id, t]));
  const assessmentMap = new Map(dataset.assessments.map((a) => [a.id, a]));
  const bucketMap = new Map(
    metrics.attendance.weeklyBuckets.map((b) => [b.weekKey, b.weekLabel])
  );

  const sorted = [...dataset.sessions].sort((a, b) =>
    `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
  );

  return sorted.map((session) => {
    const phase = phaseMap.get(session.phaseId) ?? null;
    const phaseLabel = phase
      ? `Month ${phase.monthNumber} · ${phase.title}`
      : "Section S04";
    const linkedTopic = session.topicId
      ? (topicMap.get(session.topicId) ?? null)
      : null;
    const linkedAssessment = linkedTopic?.linkedAssessmentId
      ? (assessmentMap.get(linkedTopic.linkedAssessmentId) ?? null)
      : null;
    const moduleTitle = linkedTopic?.moduleTitle ?? phase?.title ?? "Aptitude";

    const monday = getWeekMonday(parseSafeDate(session.date));
    const sunday = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + 6
    );
    const weekKey = toIsoDate(monday);
    const weekLabel = getProgramWeekLabel(
      weekKey,
      dataset.student.programStartDate,
      bucketMap
    );
    const weekDateRange = `${formatShortDate(weekKey)} – ${formatShortDate(toIsoDate(sunday))}`;

    const startMinutes = parseTimeMinutes(session.startTime);
    const endMinutes = Math.max(
      startMinutes + 30,
      parseTimeMinutes(session.endTime)
    );
    const isCancelled = session.status === "cancelled";
    const isToday = session.date === asOfDayIso;
    const isPast = session.date < asOfDayIso || session.status === "completed";
    const isJoinable =
      session.deliveryMode === "online" &&
      !isCancelled &&
      session.status !== "completed" &&
      Boolean(session.meetingUrl);

    return {
      session,
      phase,
      phaseLabel,
      moduleTitle,
      linkedTopic,
      linkedAssessment,
      weekKey,
      weekLabel,
      weekDateRange,
      startMinutes,
      endMinutes,
      compactLocation: extractCompactLocation(session),
      platformTag:
        session.deliveryMode === "online"
          ? `on ${session.meetingPlatform ?? "Google Meet"}`
          : extractCompactLocation(session),
      coordinatorInitials: extractCoordinatorInitials(session.trainerName),
      isToday,
      isPast,
      isCancelled,
      isJoinable,
      statusMeta: getSessionStatusMeta(session.status),
    };
  });
}

export function computeScheduleSummary(
  items: readonly EnrichedScheduleSession[]
): SchedulePageSummary {
  const statusCounts: Record<ScheduleStatusFilter, number> = {
    all: items.length,
    scheduled: 0,
    online_link_available: 0,
    online_link_pending: 0,
    offline_venue_published: 0,
    rescheduled: 0,
    completed: 0,
    cancelled: 0,
  };

  const phaseCounts: Record<SchedulePhaseFilter, number> = {
    all: items.length,
    "month-1": 0,
    "month-2": 0,
    "month-3": 0,
    "month-4": 0,
  };

  let onlineCount = 0;
  let offlineCount = 0;
  let upcomingCount = 0;

  for (const item of items) {
    statusCounts[item.session.status] += 1;
    phaseCounts[item.session.phaseId] += 1;
    if (item.session.deliveryMode === "online") onlineCount += 1;
    else offlineCount += 1;

    if (
      item.session.status !== "completed" &&
      item.session.status !== "cancelled"
    ) {
      upcomingCount += 1;
    }
  }

  return {
    totalCount: items.length,
    onlineCount,
    offlineCount,
    upcomingCount,
    completedCount: statusCounts.completed,
    cancelledCount: statusCounts.cancelled,
    rescheduledCount: statusCounts.rescheduled,
    statusCounts,
    phaseCounts,
  };
}

export function filterScheduleSessions(
  items: readonly EnrichedScheduleSession[],
  filters: ScheduleFilterOptions
): EnrichedScheduleSession[] {
  return items.filter((item) => {
    if (
      filters.delivery !== "all" &&
      item.session.deliveryMode !== filters.delivery
    ) {
      return false;
    }
    if (filters.status !== "all" && item.session.status !== filters.status) {
      return false;
    }
    if (filters.phase !== "all" && item.session.phaseId !== filters.phase) {
      return false;
    }
    return true;
  });
}

/**
 * Assigns non-overlapping lane indices to concurrent blocks within a single day.
 */
function layoutDayBlocks(
  daySessions: readonly EnrichedScheduleSession[],
  gridStartMinutes: number,
  gridTotalMinutes: number
): PositionedScheduleBlock[] {
  if (daySessions.length === 0) return [];

  const sorted = [...daySessions].sort((a, b) =>
    a.startMinutes !== b.startMinutes
      ? a.startMinutes - b.startMinutes
      : a.endMinutes - b.endMinutes
  );

  // Sweep line for overlapping clusters
  const laneEndTimes: number[] = [];
  const prelim: {
    item: EnrichedScheduleSession;
    laneIndex: number;
  }[] = [];

  for (const item of sorted) {
    let assigned = laneEndTimes.findIndex((end) => end <= item.startMinutes);
    if (assigned === -1) {
      assigned = laneEndTimes.length;
      laneEndTimes.push(item.endMinutes);
    } else {
      laneEndTimes[assigned] = item.endMinutes;
    }
    prelim.push({ item, laneIndex: assigned });
  }

  return prelim.map(({ item, laneIndex }) => {
    const overlappingPeers = prelim.filter(
      (other) =>
        other.item.startMinutes < item.endMinutes &&
        other.item.endMinutes > item.startMinutes
    );
    const maxLane = Math.max(
      laneIndex,
      ...overlappingPeers.map((p) => p.laneIndex)
    );
    const laneCount = Math.max(1, maxLane + 1);

    const clampedStart = Math.max(gridStartMinutes, item.startMinutes);
    const clampedEnd = Math.min(
      gridStartMinutes + gridTotalMinutes,
      item.endMinutes
    );
    const topPercent =
      ((clampedStart - gridStartMinutes) / gridTotalMinutes) * 100;
    const heightPercent = Math.max(
      8,
      ((clampedEnd - clampedStart) / gridTotalMinutes) * 100
    );

    return {
      item,
      topPercent,
      heightPercent,
      laneIndex,
      laneCount,
    };
  });
}

/**
 * Builds the 7-day Monday–Sunday Week Timetable calibrated to the attached
 * reference layout and S04's variable evening class window (5 PM – 9 PM default,
 * expanding dynamically if any session in the displayed week falls outside).
 */
export function buildWeekTimetableLayout(
  allSessions: readonly EnrichedScheduleSession[],
  filteredSessions: readonly EnrichedScheduleSession[],
  anchorDateIso: string,
  dataset: DashboardDataset,
  metrics: DashboardComputedMetrics
): WeekTimetableLayout {
  const asOfDayIso = dataset.asOfDate.slice(0, 10);
  const asOfDateObj = parseSafeDate(dataset.asOfDate);
  const asOfMinutes =
    asOfDateObj.getHours() * 60 + asOfDateObj.getMinutes();

  const monday = getWeekMonday(parseSafeDate(anchorDateIso));
  const sunday = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + 6
  );
  const weekStartIso = toIsoDate(monday);
  const weekEndIso = toIsoDate(sunday);

  const bucketMap = new Map(
    metrics.attendance.weeklyBuckets.map((b) => [b.weekKey, b.weekLabel])
  );
  const weekLabel = getProgramWeekLabel(
    weekStartIso,
    dataset.student.programStartDate,
    bucketMap
  );

  // Check unfiltered sessions in this week so truly unscheduled days get diagonal hatching
  const unfilteredWeekDates = new Set<string>();
  for (const entry of allSessions) {
    if (entry.session.date >= weekStartIso && entry.session.date <= weekEndIso) {
      unfilteredWeekDates.add(entry.session.date);
    }
  }

  const filteredByDate = new Map<string, EnrichedScheduleSession[]>();
  const visibleWeekSessions: EnrichedScheduleSession[] = [];
  for (const entry of filteredSessions) {
    if (entry.session.date >= weekStartIso && entry.session.date <= weekEndIso) {
      const list = filteredByDate.get(entry.session.date) ?? [];
      list.push(entry);
      filteredByDate.set(entry.session.date, list);
      visibleWeekSessions.push(entry);
    }
  }

  // Default S04 evening scale: 5 PM – 9 PM (4 full 1h slots, expanding if needed)
  let startHour = 17;
  let endHour = 21;
  for (const entry of visibleWeekSessions) {
    const sHour = Math.floor(entry.startMinutes / 60);
    const eHour = Math.ceil(entry.endMinutes / 60);
    if (sHour < startHour) startHour = Math.max(7, sHour);
    if (eHour > endHour) endHour = Math.min(23, eHour);
  }

  const gridStartMinutes = startHour * 60;
  const gridTotalMinutes = Math.max(60, (endHour - startHour) * 60);

  const hours: WeekTimetableHour[] = [];
  for (let h = startHour; h < endHour; h += 1) {
    hours.push({
      hour24: h,
      label: formatHourLabel(h),
      topPercent: (((h - startHour) * 60) / gridTotalMinutes) * 100,
    });
  }

  const days: WeekTimetableDay[] = WEEKDAYS_MON_SUN.map((weekdayCode, offset) => {
    const d = new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + offset
    );
    const isoDate = toIsoDate(d);
    const dayNumber = String(d.getDate()).padStart(2, "0");
    const daySessions = filteredByDate.get(isoDate) ?? [];

    return {
      isoDate,
      dayNumber,
      weekdayShort: WEEKDAYS_TITLE[offset],
      headerLabel: `${dayNumber} ${weekdayCode}`,
      isToday: isoDate === asOfDayIso,
      isCurrentMonth: d.getMonth() === monday.getMonth(),
      isUnscheduledDay: !unfilteredWeekDates.has(isoDate),
      sessions: daySessions,
      blocks: layoutDayBlocks(daySessions, gridStartMinutes, gridTotalMinutes),
    };
  });

  const hasTodayInRange =
    asOfDayIso >= weekStartIso && asOfDayIso <= weekEndIso;
  const nowTopPercent =
    hasTodayInRange &&
    asOfMinutes >= gridStartMinutes &&
    asOfMinutes <= gridStartMinutes + gridTotalMinutes
      ? ((asOfMinutes - gridStartMinutes) / gridTotalMinutes) * 100
      : null;

  return {
    weekStartIso,
    weekEndIso,
    weekLabel,
    headingTitle: formatWeekHeadingTitle(monday, sunday),
    dateRangeLabel: `${formatDate(weekStartIso)} – ${formatDate(weekEndIso)}`,
    startHour,
    endHour,
    hours,
    days,
    totalVisibleCount: visibleWeekSessions.length,
    visibleOnlineCount: visibleWeekSessions.filter(
      (s) => s.session.deliveryMode === "online"
    ).length,
    visibleOfflineCount: visibleWeekSessions.filter(
      (s) => s.session.deliveryMode === "offline"
    ).length,
    hasTodayInRange,
    nowTopPercent,
  };
}

/**
 * Builds the 7-column Mon–Sun Month Calendar grid matching the same
 * diagonal unscheduled hatching and card tags.
 */
export function buildMonthCalendarLayout(
  allSessions: readonly EnrichedScheduleSession[],
  filteredSessions: readonly EnrichedScheduleSession[],
  anchorDateIso: string,
  asOfDayIso: string
): MonthCalendarLayout {
  const anchor = parseSafeDate(anchorDateIso);
  const year = anchor.getFullYear();
  const month = anchor.getMonth();

  const firstOfMonth = new Date(year, month, 1);
  const lastOfMonth = new Date(year, month + 1, 0);
  const gridStart = getWeekMonday(firstOfMonth);

  const lastWeekday = lastOfMonth.getDay();
  const daysAfterEnd = lastWeekday === 0 ? 0 : 7 - lastWeekday;
  const gridEnd = new Date(year, month + 1, lastOfMonth.getDate() + daysAfterEnd);

  const unfilteredDates = new Set(allSessions.map((e) => e.session.date));
  const filteredByDate = new Map<string, EnrichedScheduleSession[]>();
  const visibleMonthSessions: EnrichedScheduleSession[] = [];

  const monthStartIso = toIsoDate(firstOfMonth);
  const monthEndIso = toIsoDate(lastOfMonth);

  for (const entry of filteredSessions) {
    const list = filteredByDate.get(entry.session.date) ?? [];
    list.push(entry);
    filteredByDate.set(entry.session.date, list);
    if (entry.session.date >= monthStartIso && entry.session.date <= monthEndIso) {
      visibleMonthSessions.push(entry);
    }
  }

  const weeks: MonthCalendarCell[][] = [];
  const cursor = new Date(
    gridStart.getFullYear(),
    gridStart.getMonth(),
    gridStart.getDate()
  );

  while (cursor <= gridEnd) {
    const weekRow: MonthCalendarCell[] = [];
    for (let i = 0; i < 7; i += 1) {
      const isoDate = toIsoDate(cursor);
      const isCurrentMonth = cursor.getMonth() === month;
      weekRow.push({
        isoDate,
        dayNumber: String(cursor.getDate()).padStart(2, "0"),
        weekdayShort: WEEKDAYS_TITLE[i],
        isCurrentMonth,
        isToday: isoDate === asOfDayIso,
        isUnscheduledDay: !unfilteredDates.has(isoDate),
        sessions: filteredByDate.get(isoDate) ?? [],
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(weekRow);
  }

  return {
    monthKey: `${year}-${String(month + 1).padStart(2, "0")}`,
    headingTitle: `${MONTHS_FULL[month]} ${year}`,
    dateRangeLabel: `${formatDate(monthStartIso)} – ${formatDate(monthEndIso)}`,
    weeks,
    totalVisibleCount: visibleMonthSessions.length,
    visibleOnlineCount: visibleMonthSessions.filter(
      (s) => s.session.deliveryMode === "online"
    ).length,
    visibleOfflineCount: visibleMonthSessions.filter(
      (s) => s.session.deliveryMode === "offline"
    ).length,
  };
}

/**
 * Builds chronological week-grouped agenda sections (Design System §12.3).
 */
export function buildAgendaGroups(
  filteredSessions: readonly EnrichedScheduleSession[],
  asOfDayIso: string
): AgendaWeekGroup[] {
  const asOfWeekKey = toIsoDate(getWeekMonday(parseSafeDate(asOfDayIso)));
  const weekMap = new Map<string, AgendaWeekGroup>();

  for (const item of filteredSessions) {
    let weekGroup = weekMap.get(item.weekKey);
    if (!weekGroup) {
      weekGroup = {
        weekKey: item.weekKey,
        weekLabel: item.weekLabel,
        dateRangeLabel: item.weekDateRange,
        isCurrentWeek: item.weekKey === asOfWeekKey,
        days: [],
      };
      weekMap.set(item.weekKey, weekGroup);
    }

    let dayGroup = weekGroup.days.find((d) => d.isoDate === item.session.date);
    if (!dayGroup) {
      dayGroup = {
        isoDate: item.session.date,
        isToday: item.isToday,
        sessions: [],
      };
      weekGroup.days.push(dayGroup);
    }
    dayGroup.sessions.push(item);
  }

  return Array.from(weekMap.values());
}

export function formatSessionCompactTime(session: TrainingSession): string {
  return formatTimeRange(session.startTime, session.endTime);
}

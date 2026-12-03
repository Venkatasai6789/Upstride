import type {
  AssessmentRecord,
  PublishedAssessmentResult,
} from "@/types/assessment";
import type {
  AttendanceRecordStatus,
  DashboardComputedMetrics,
  DashboardDataset,
  DeliveryMode,
  RoadmapTopic,
  TrainingSession,
} from "@/types/dashboard";
import {
  formatDate,
  formatShortDate,
  formatTimeRange,
  parseSafeDate,
} from "./formatters";

export type AttendanceVisualState =
  | "present"
  | "late"
  | "absent"
  | "future"
  | "not_recorded"
  | "cancelled"
  | "no_session";

export type AttendanceStatusFilter =
  | "all"
  | "present"
  | "late"
  | "absent"
  | "future"
  | "cancelled";

export type DeliveryFilter = "all" | DeliveryMode;

export type AttendanceSortOrder = "recorded" | "newest" | "oldest";

export const ATTENDANCE_TARGET_PERCENT = 75;

const DAY_NAMES_MON_SUN = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

export type WeekdayShort = (typeof DAY_NAMES_MON_SUN)[number];

export interface EnrichedAttendanceSession {
  session: TrainingSession;
  weekKey: string;
  weekLabel: string;
  weekShortLabel: string;
  weekDateRange: string;
  phaseTitle: string;
  moduleTitle: string;
  linkedTopic: RoadmapTopic | null;
  linkedAssessment: AssessmentRecord | null;
  linkedResult: PublishedAssessmentResult | null;
  visualState: AttendanceVisualState;
  lateOffsetMinutes: number | null;
  countsInDenominator: boolean;
  countsAsAttended: boolean;
}

export interface WeeklyBarPoint {
  weekKey: string;
  weekLabel: string;
  shortLabel: string;
  dateRangeLabel: string;
  ratePercent: number | null;
  /** Used strictly for bar plotting when ratePercent is null (0 height, marked non-conducted). */
  plotRatePercent: number;
  attendedMinutes: number;
  conductedMinutes: number;
  attendedHours: number;
  conductedHours: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendedCount: number;
  conductedCount: number;
  cancelledCount: number;
  upcomingCount: number;
  hasConducted: boolean;
  isCurrentWeek: boolean;
}

export interface CumulativeTrendPoint {
  sessionId: string;
  index: number;
  date: string;
  shortDate: string;
  fullDate: string;
  title: string;
  topicTitle: string;
  timeRange: string;
  deliveryMode: DeliveryMode;
  status: "present" | "late" | "absent";
  cumulativeRatePercent: number;
  deltaVsTargetPp: number;
  attendedSoFar: number;
  conductedSoFar: number;
}

export interface ModuleAttendanceRow {
  moduleTitle: string;
  phaseId: string;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  conductedCount: number;
  upcomingCount: number;
  attendedCount: number;
  ratePercent: number | null;
}

export interface DeliveryBreakdownRow {
  key: string;
  label: string;
  detail: string;
  ratePercent: number | null;
  conductedCount: number;
  attendedCount: number;
}

export interface ActivityMatrixCell {
  key: string;
  weekdayShort: WeekdayShort;
  isoDate: string | null;
  dayNumber: string | null;
  slotLabel: string;
  primaryState: AttendanceVisualState;
  sessions: EnrichedAttendanceSession[];
  isToday: boolean;
}

export interface ActivityMatrixRow {
  rowKey: string;
  rowLabel: string;
  rowSubLabel: string;
  cells: ActivityMatrixCell[];
}

export interface AttendanceKpiSummary {
  ratePercent: number | null;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  effectiveAttendedCount: number;
  conductedCount: number;
  cancelledCount: number;
  upcomingCount: number;
  unrecordedCount: number;
  totalSessionsCount: number;
  attendedMinutes: number | null;
  conductedMinutes: number | null;
  qualifyingWeeksCount: number;
  conductedWeeksCount: number;
  consistencyPercent: number | null;
  currentStreakSessions: number | null;
  weekOverWeekDeltaPp: number | null;
  deltaVsTargetPp: number | null;
}

export interface AttendancePageAnalytics {
  kpi: AttendanceKpiSummary;
  enrichedSessions: EnrichedAttendanceSession[];
  weeklyBars: WeeklyBarPoint[];
  cumulativeTrend: CumulativeTrendPoint[];
  moduleBreakdown: ModuleAttendanceRow[];
  deliveryBreakdown: DeliveryBreakdownRow[];
  weekMatrix: ActivityMatrixRow[];
  slotMatrix: ActivityMatrixRow[];
  statusCounts: Record<AttendanceStatusFilter, number>;
  availableWeeks: { weekKey: string; weekLabel: string; dateRangeLabel: string }[];
  availableModules: string[];
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function getWeekMonday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = copy.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseMinutes24(time24?: string): number | null {
  if (!time24) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time24.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function resolveSessionVisualState(
  session: TrainingSession,
  asOfDayIso: string
): AttendanceVisualState {
  if (session.status === "cancelled" || session.attendanceStatus === "cancelled") {
    return "cancelled";
  }
  const map: Record<AttendanceRecordStatus, AttendanceVisualState> = {
    present: "present",
    absent: "absent",
    late: "late",
    not_recorded: "not_recorded",
    cancelled: "cancelled",
    future: session.date >= asOfDayIso ? "future" : "not_recorded",
  };
  return map[session.attendanceStatus];
}

function resolvePrimaryDayState(
  sessions: EnrichedAttendanceSession[]
): AttendanceVisualState {
  if (sessions.length === 0) return "no_session";
  const states = sessions.map((s) => s.visualState);
  const nonCancelled = states.filter((s) => s !== "cancelled");
  if (nonCancelled.length === 0) return "cancelled";
  if (nonCancelled.includes("absent")) return "absent";
  if (nonCancelled.includes("late")) return "late";
  if (nonCancelled.includes("present")) return "present";
  if (nonCancelled.includes("not_recorded")) return "not_recorded";
  if (nonCancelled.includes("future")) return "future";
  return "no_session";
}

/**
 * Pure, deterministic analytics computation for the Attendance page.
 * Reads from the single source of truth (DashboardDataset + DashboardComputedMetrics)
 * so every rate, count, week bucket, and linked Roadmap module stays 100% consistent
 * with DashboardPage and Roadmap views.
 */
export function computeAttendancePageAnalytics(
  dataset: DashboardDataset,
  metrics: DashboardComputedMetrics
): AttendancePageAnalytics {
  const asOfDayIso = dataset.asOfDate.slice(0, 10);
  const policy = dataset.attendancePolicy;

  const phaseMap = new Map(dataset.phases.map((p) => [p.id, p]));
  const topicMap = new Map(dataset.topics.map((t) => [t.id, t]));
  const assessmentMap = new Map(dataset.assessments.map((a) => [a.id, a]));
  const resultByAssessmentId = new Map(
    dataset.publishedResults.map((r) => [r.assessmentId, r])
  );
  const weekBucketMap = new Map(
    metrics.attendance.weeklyBuckets.map((b, idx) => [
      b.weekKey,
      { bucket: b, shortLabel: `W${idx + 1}` },
    ])
  );

  // Chronological sessions (oldest -> newest)
  const chronologicalSessions = [...dataset.sessions].sort((a, b) =>
    `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
  );

  const enrichedSessions: EnrichedAttendanceSession[] = chronologicalSessions.map(
    (session) => {
      const monday = getWeekMonday(parseSafeDate(session.date));
      const weekKey = toIsoDate(monday);
      const weekEntry = weekBucketMap.get(weekKey);
      const linkedTopic = session.topicId
        ? (topicMap.get(session.topicId) ?? null)
        : null;
      const linkedAssessment = linkedTopic?.linkedAssessmentId
        ? (assessmentMap.get(linkedTopic.linkedAssessmentId) ?? null)
        : null;
      const linkedResult = linkedAssessment
        ? (resultByAssessmentId.get(linkedAssessment.id) ?? null)
        : null;

      const visualState = resolveSessionVisualState(session, asOfDayIso);
      const countsInDenominator =
        visualState === "present" ||
        visualState === "late" ||
        visualState === "absent";
      const countsAsAttended =
        visualState === "present" ||
        (visualState === "late" && policy.lateCountsAsPresent);

      const startMins = parseMinutes24(session.startTime);
      const markedMins = parseMinutes24(session.attendanceMarkedAt);
      const lateOffsetMinutes =
        visualState === "late" && startMins !== null && markedMins !== null
          ? Math.max(1, markedMins - startMins)
          : null;

      return {
        session,
        weekKey,
        weekLabel: weekEntry?.bucket.weekLabel ?? "Training Week",
        weekShortLabel: weekEntry?.shortLabel ?? "W",
        weekDateRange: weekEntry?.bucket.dateRangeLabel ?? formatShortDate(session.date),
        phaseTitle: phaseMap.get(session.phaseId)?.title ?? "Aptitude",
        moduleTitle: linkedTopic?.moduleTitle ?? "General Practice",
        linkedTopic,
        linkedAssessment,
        linkedResult,
        visualState,
        lateOffsetMinutes,
        countsInDenominator,
        countsAsAttended,
      };
    }
  );

  // 1. KPI Summary
  const conductedEnriched = enrichedSessions.filter((e) => e.countsInDenominator);
  const attendedEnriched = conductedEnriched.filter((e) => e.countsAsAttended);
  const upcomingCount = enrichedSessions.filter(
    (e) => e.visualState === "future"
  ).length;

  const conductedMinutesRaw = conductedEnriched.reduce(
    (sum, item) => sum + item.session.durationMinutes,
    0
  );
  const attendedMinutesRaw = attendedEnriched.reduce(
    (sum, item) => sum + item.session.durationMinutes,
    0
  );

  const conductedWeeks = metrics.attendance.weeklyBuckets.filter(
    (b) => b.conducted > 0 && b.ratePercent !== null
  );
  const qualifyingWeeksCount = conductedWeeks.filter(
    (b) => (b.ratePercent as number) >= ATTENDANCE_TARGET_PERCENT
  ).length;
  const consistencyPercent =
    conductedWeeks.length >= 2
      ? round1((qualifyingWeeksCount / conductedWeeks.length) * 100)
      : null;

  // Consecutive attended streak ending at the latest conducted class
  let currentStreak: number | null = null;
  if (conductedEnriched.length > 0) {
    let streak = 0;
    for (let i = conductedEnriched.length - 1; i >= 0; i--) {
      if (conductedEnriched[i].countsAsAttended) {
        streak += 1;
      } else {
        break;
      }
    }
    currentStreak = streak;
  }

  const ratePercent = metrics.attendance.ratePercent;
  const effectiveAttendedCount =
    metrics.attendance.presentCount +
    (policy.lateCountsAsPresent
      ? metrics.attendance.lateCount * policy.lateWeight
      : 0);

  const kpi: AttendanceKpiSummary = {
    ratePercent,
    presentCount: metrics.attendance.presentCount,
    lateCount: metrics.attendance.lateCount,
    absentCount: metrics.attendance.absentCount,
    effectiveAttendedCount,
    conductedCount: metrics.attendance.conductedCount,
    cancelledCount: metrics.attendance.cancelledCount,
    upcomingCount,
    unrecordedCount: metrics.attendance.unrecordedCount,
    totalSessionsCount: enrichedSessions.length,
    attendedMinutes: conductedEnriched.length > 0 ? attendedMinutesRaw : null,
    conductedMinutes: conductedEnriched.length > 0 ? conductedMinutesRaw : null,
    qualifyingWeeksCount,
    conductedWeeksCount: conductedWeeks.length,
    consistencyPercent,
    currentStreakSessions: currentStreak,
    weekOverWeekDeltaPp: metrics.attendance.weekOverWeekDeltaPp,
    deltaVsTargetPp:
      ratePercent !== null ? round1(ratePercent - ATTENDANCE_TARGET_PERCENT) : null,
  };

  // 2. Weekly Bar Chart Data (SkillHub Learning Progress Overview)
  const sessionsByWeek = new Map<string, EnrichedAttendanceSession[]>();
  for (const item of enrichedSessions) {
    const arr = sessionsByWeek.get(item.weekKey) ?? [];
    arr.push(item);
    sessionsByWeek.set(item.weekKey, arr);
  }

  const weeklyBars: WeeklyBarPoint[] = metrics.attendance.weeklyBuckets.map(
    (bucket, idx) => {
      const weekSessions = sessionsByWeek.get(bucket.weekKey) ?? [];
      const weekConducted = weekSessions.filter((s) => s.countsInDenominator);
      const weekAttended = weekConducted.filter((s) => s.countsAsAttended);
      const weekUpcoming = weekSessions.filter(
        (s) => s.visualState === "future"
      ).length;

      const attendedMins = weekAttended.reduce(
        (sum, s) => sum + s.session.durationMinutes,
        0
      );
      const conductedMins = weekConducted.reduce(
        (sum, s) => sum + s.session.durationMinutes,
        0
      );

      const monday = parseSafeDate(bucket.weekKey);
      const sunday = new Date(
        monday.getFullYear(),
        monday.getMonth(),
        monday.getDate() + 6
      );
      const isCurrentWeek =
        asOfDayIso >= bucket.weekKey && asOfDayIso <= toIsoDate(sunday);

      return {
        weekKey: bucket.weekKey,
        weekLabel: bucket.weekLabel,
        shortLabel: `W${idx + 1}`,
        dateRangeLabel: bucket.dateRangeLabel,
        ratePercent: bucket.ratePercent,
        plotRatePercent: bucket.ratePercent ?? 0,
        attendedMinutes: attendedMins,
        conductedMinutes: conductedMins,
        attendedHours: round1(attendedMins / 60),
        conductedHours: round1(conductedMins / 60),
        presentCount: bucket.attended,
        lateCount: bucket.late,
        absentCount: bucket.absent,
        attendedCount:
          bucket.attended +
          (policy.lateCountsAsPresent ? bucket.late * policy.lateWeight : 0),
        conductedCount: bucket.conducted,
        cancelledCount: bucket.cancelled,
        upcomingCount: weekUpcoming,
        hasConducted: bucket.conducted > 0,
        isCurrentWeek,
      };
    }
  );

  // 3. Cumulative Trend Data (SkillHub Student Engagement Trend)
  let runningConducted = 0;
  let runningEffective = 0;
  const cumulativeTrend: CumulativeTrendPoint[] = conductedEnriched.map(
    (item, index) => {
      runningConducted += 1;
      if (item.visualState === "present") {
        runningEffective += 1;
      } else if (item.visualState === "late" && policy.lateCountsAsPresent) {
        runningEffective += policy.lateWeight;
      }
      const cumulativeRatePercent = round1(
        (runningEffective / runningConducted) * 100
      );

      return {
        sessionId: item.session.id,
        index: index + 1,
        date: item.session.date,
        shortDate: formatShortDate(item.session.date),
        fullDate: formatDate(item.session.date),
        title: item.session.title,
        topicTitle: item.session.topicTitle,
        timeRange: formatTimeRange(item.session.startTime, item.session.endTime),
        deliveryMode: item.session.deliveryMode,
        status: item.visualState as "present" | "late" | "absent",
        cumulativeRatePercent,
        deltaVsTargetPp: round1(
          cumulativeRatePercent - ATTENDANCE_TARGET_PERCENT
        ),
        attendedSoFar: runningEffective,
        conductedSoFar: runningConducted,
      };
    }
  );

  // 4. Module Attendance Breakdown (SkillHub Course Performance list — linked to Roadmap!)
  const moduleOrder: string[] = [];
  const moduleMap = new Map<
    string,
    {
      phaseId: string;
      present: number;
      late: number;
      absent: number;
      upcoming: number;
    }
  >();

  for (const item of enrichedSessions) {
    if (item.visualState === "cancelled") continue;
    if (!moduleMap.has(item.moduleTitle)) {
      moduleOrder.push(item.moduleTitle);
      moduleMap.set(item.moduleTitle, {
        phaseId: item.session.phaseId,
        present: 0,
        late: 0,
        absent: 0,
        upcoming: 0,
      });
    }
    const entry = moduleMap.get(item.moduleTitle)!;
    if (item.visualState === "present") entry.present += 1;
    else if (item.visualState === "late") entry.late += 1;
    else if (item.visualState === "absent") entry.absent += 1;
    else if (item.visualState === "future") entry.upcoming += 1;
  }

  const moduleBreakdown: ModuleAttendanceRow[] = moduleOrder.map((title) => {
    const m = moduleMap.get(title)!;
    const conducted = m.present + m.late + m.absent;
    const attended =
      m.present + (policy.lateCountsAsPresent ? m.late * policy.lateWeight : 0);
    return {
      moduleTitle: title,
      phaseId: m.phaseId,
      presentCount: m.present,
      lateCount: m.late,
      absentCount: m.absent,
      conductedCount: conducted,
      upcomingCount: m.upcoming,
      attendedCount: attended,
      ratePercent: conducted > 0 ? round1((attended / conducted) * 100) : null,
    };
  });

  // 5. Delivery & Punctuality Breakdown
  const calcSubsetRate = (subset: EnrichedAttendanceSession[]) => {
    const conducted = subset.length;
    const attended = subset.reduce(
      (sum, item) =>
        sum +
        (item.visualState === "present"
          ? 1
          : item.visualState === "late" && policy.lateCountsAsPresent
            ? policy.lateWeight
            : 0),
      0
    );
    return {
      conducted,
      attended,
      ratePercent: conducted > 0 ? round1((attended / conducted) * 100) : null,
    };
  };

  const offlineConducted = conductedEnriched.filter(
    (e) => e.session.deliveryMode === "offline"
  );
  const onlineConducted = conductedEnriched.filter(
    (e) => e.session.deliveryMode === "online"
  );
  const offlineStats = calcSubsetRate(offlineConducted);
  const onlineStats = calcSubsetRate(onlineConducted);
  const onTimeRate =
    conductedEnriched.length > 0
      ? round1((kpi.presentCount / conductedEnriched.length) * 100)
      : null;
  const lateShareRate =
    conductedEnriched.length > 0
      ? round1((kpi.lateCount / conductedEnriched.length) * 100)
      : null;

  const deliveryBreakdown: DeliveryBreakdownRow[] = [
    {
      key: "offline",
      label: "Offline classes",
      detail:
        offlineStats.conducted > 0
          ? `${offlineStats.attended}/${offlineStats.conducted} attended`
          : "None conducted",
      ratePercent: offlineStats.ratePercent,
      conductedCount: offlineStats.conducted,
      attendedCount: offlineStats.attended,
    },
    {
      key: "online",
      label: "Online sessions",
      detail:
        onlineStats.conducted > 0
          ? `${onlineStats.attended}/${onlineStats.conducted} attended`
          : "None conducted",
      ratePercent: onlineStats.ratePercent,
      conductedCount: onlineStats.conducted,
      attendedCount: onlineStats.attended,
    },
    {
      key: "on_time",
      label: "On-time arrivals",
      detail:
        conductedEnriched.length > 0
          ? `${kpi.presentCount}/${conductedEnriched.length} conducted`
          : "Not recorded",
      ratePercent: onTimeRate,
      conductedCount: conductedEnriched.length,
      attendedCount: kpi.presentCount,
    },
    {
      key: "late",
      label: "Late arrivals",
      detail:
        conductedEnriched.length > 0
          ? `${kpi.lateCount}/${conductedEnriched.length} · counts as attended`
          : "Not recorded",
      ratePercent: lateShareRate,
      conductedCount: conductedEnriched.length,
      attendedCount: kpi.lateCount,
    },
  ];

  // 6. Activity by Day Matrix — View A: By Week (W1..W5 × Mon..Sun)
  const sessionsByDate = new Map<string, EnrichedAttendanceSession[]>();
  for (const item of enrichedSessions) {
    const arr = sessionsByDate.get(item.session.date) ?? [];
    arr.push(item);
    sessionsByDate.set(item.session.date, arr);
  }

  const weekMatrix: ActivityMatrixRow[] = metrics.attendance.weeklyBuckets.map(
    (bucket, idx) => {
      const monday = parseSafeDate(bucket.weekKey);
      const cells: ActivityMatrixCell[] = DAY_NAMES_MON_SUN.map(
        (weekdayShort, offset) => {
          const d = new Date(
            monday.getFullYear(),
            monday.getMonth(),
            monday.getDate() + offset
          );
          const isoDate = toIsoDate(d);
          const daySessions = sessionsByDate.get(isoDate) ?? [];
          return {
            key: `week-${bucket.weekKey}-${isoDate}`,
            weekdayShort,
            isoDate,
            dayNumber: String(d.getDate()).padStart(2, "0"),
            slotLabel: `Week ${idx + 1}`,
            primaryState: resolvePrimaryDayState(daySessions),
            sessions: daySessions,
            isToday: isoDate === asOfDayIso,
          };
        }
      );

      return {
        rowKey: bucket.weekKey,
        rowLabel: `W${idx + 1}`,
        rowSubLabel: bucket.dateRangeLabel,
        cells,
      };
    }
  );

  // 7. Activity by Day Matrix — View B: By Evening Time Slot (5 PM / 6 PM / 7 PM × Mon..Sun)
  const EVENING_SLOTS = [
    {
      key: "slot-17",
      label: "5 PM",
      subLabel: "5:00 – 5:59 PM starts",
      matches: (hour: number) => hour < 18,
    },
    {
      key: "slot-18",
      label: "6 PM",
      subLabel: "6:00 – 6:59 PM starts",
      matches: (hour: number) => hour === 18,
    },
    {
      key: "slot-19",
      label: "7 PM",
      subLabel: "7:00 PM+ starts",
      matches: (hour: number) => hour >= 19,
    },
  ] as const;

  const slotMatrix: ActivityMatrixRow[] = EVENING_SLOTS.map((slot) => {
    const cells: ActivityMatrixCell[] = DAY_NAMES_MON_SUN.map(
      (weekdayShort, dayOffset) => {
        // Convert JS getDay (0=Sun..6=Sat) to Mon=0..Sun=6
        const matchingSessions = enrichedSessions.filter((item) => {
          const jsDay = parseSafeDate(item.session.date).getDay();
          const monIndex = jsDay === 0 ? 6 : jsDay - 1;
          if (monIndex !== dayOffset) return false;
          const startMins = parseMinutes24(item.session.startTime);
          const hour = startMins !== null ? Math.floor(startMins / 60) : 18;
          return slot.matches(hour);
        });

        const latestSession =
          matchingSessions.length > 0
            ? matchingSessions[matchingSessions.length - 1]
            : null;

        return {
          key: `${slot.key}-${weekdayShort}`,
          weekdayShort,
          isoDate: latestSession?.session.date ?? null,
          dayNumber:
            matchingSessions.length > 0 ? String(matchingSessions.length) : null,
          slotLabel: slot.label,
          primaryState: resolvePrimaryDayState(matchingSessions),
          sessions: matchingSessions,
          isToday: matchingSessions.some((m) => m.session.date === asOfDayIso),
        };
      }
    );

    return {
      rowKey: slot.key,
      rowLabel: slot.label,
      rowSubLabel: slot.subLabel,
      cells,
    };
  });

  // 8. Filter Status Counts & Options
  const statusCounts: Record<AttendanceStatusFilter, number> = {
    all: enrichedSessions.length,
    present: enrichedSessions.filter((e) => e.visualState === "present").length,
    late: enrichedSessions.filter((e) => e.visualState === "late").length,
    absent: enrichedSessions.filter((e) => e.visualState === "absent").length,
    future: enrichedSessions.filter((e) => e.visualState === "future").length,
    cancelled: enrichedSessions.filter((e) => e.visualState === "cancelled")
      .length,
  };

  const availableWeeks = metrics.attendance.weeklyBuckets.map((b) => ({
    weekKey: b.weekKey,
    weekLabel: b.weekLabel,
    dateRangeLabel: b.dateRangeLabel,
  }));

  return {
    kpi,
    enrichedSessions,
    weeklyBars,
    cumulativeTrend,
    moduleBreakdown,
    deliveryBreakdown,
    weekMatrix,
    slotMatrix,
    statusCounts,
    availableWeeks,
    availableModules: moduleOrder,
  };
}

export interface AttendanceFilterCriteria {
  status: AttendanceStatusFilter;
  deliveryMode: DeliveryFilter;
  weekKey: string; // "all" or ISO weekKey
  moduleTitle: string; // "all" or exact moduleTitle
  searchQuery: string;
  sortOrder: AttendanceSortOrder;
}

export function filterAttendanceSessions(
  sessions: readonly EnrichedAttendanceSession[],
  criteria: AttendanceFilterCriteria
): EnrichedAttendanceSession[] {
  const q = criteria.searchQuery.trim().toLowerCase();

  const filtered = sessions.filter((item) => {
    if (criteria.status !== "all" && item.visualState !== criteria.status) {
      return false;
    }
    if (
      criteria.deliveryMode !== "all" &&
      item.session.deliveryMode !== criteria.deliveryMode
    ) {
      return false;
    }
    if (criteria.weekKey !== "all" && item.weekKey !== criteria.weekKey) {
      return false;
    }
    if (
      criteria.moduleTitle !== "all" &&
      item.moduleTitle !== criteria.moduleTitle
    ) {
      return false;
    }
    if (q) {
      const hay =
        `${item.session.title} ${item.session.topicTitle} ${item.moduleTitle} ${item.session.trainerName} ${item.session.venue ?? ""} ${item.session.meetingPlatform ?? ""} ${item.weekLabel} ${item.visualState}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    const keyA = `${a.session.date}T${a.session.startTime}`;
    const keyB = `${b.session.date}T${b.session.startTime}`;
    if (criteria.sortOrder === "recorded") {
      const aUpcoming = a.visualState === "future";
      const bUpcoming = b.visualState === "future";
      if (aUpcoming !== bUpcoming) return aUpcoming ? 1 : -1;
      // Conducted/recorded classes newest-first; upcoming classes soonest-first
      return aUpcoming ? keyA.localeCompare(keyB) : keyB.localeCompare(keyA);
    }
    return criteria.sortOrder === "newest"
      ? keyB.localeCompare(keyA)
      : keyA.localeCompare(keyB);
  });
}

export interface PaginationResult<T> {
  pageItems: T[];
  safePage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number; // 1-based inclusive (0 when empty)
  endIndex: number; // 1-based inclusive (0 when empty)
  pageNumbers: (number | "ellipsis")[];
}

export function paginateItems<T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number
): PaginationResult<T> {
  const totalItems = items.length;
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const safePage = Math.max(1, Math.min(totalPages, requestedPage));

  const sliceStart = (safePage - 1) * safeSize;
  const sliceEnd = Math.min(totalItems, sliceStart + safeSize);
  const pageItems = items.slice(sliceStart, sliceEnd);

  const pageNumbers: (number | "ellipsis")[] = [];
  if (totalPages <= 5) {
    for (let p = 1; p <= totalPages; p++) pageNumbers.push(p);
  } else {
    pageNumbers.push(1);
    if (safePage > 3) pageNumbers.push("ellipsis");
    const winStart = Math.max(2, safePage - 1);
    const winEnd = Math.min(totalPages - 1, safePage + 1);
    for (let p = winStart; p <= winEnd; p++) pageNumbers.push(p);
    if (safePage < totalPages - 2) pageNumbers.push("ellipsis");
    pageNumbers.push(totalPages);
  }

  return {
    pageItems,
    safePage,
    totalPages,
    totalItems,
    startIndex: totalItems === 0 ? 0 : sliceStart + 1,
    endIndex: totalItems === 0 ? 0 : sliceEnd,
    pageNumbers,
  };
}

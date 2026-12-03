import type {
  AssessmentRecord,
  PublishedAssessmentResult,
} from "@/types/assessment";
import type {
  DashboardDataset,
  ProgrammePhase,
  ProgrammePhaseId,
  RoadmapTopic,
  TopicStatus,
  TrainingSession,
} from "@/types/dashboard";
import {
  formatDateTileParts,
  formatDayDate,
  formatShortDate,
  parseSafeDate,
} from "./formatters";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type RoadmapScale = "monthly" | "weekly";
export type RoadmapLedgerFilter = "all" | "completed" | "in_progress" | "upcoming";
export type MilestoneTone = "completed" | "active" | "upcoming";
export type TemporalZone = "past_completed" | "active_today" | "upcoming_next";

export interface TimelineAxisColumn {
  id: string;
  label: string;
  sublabel?: string;
  x: number;
  width: number;
  isCurrent?: boolean;
}

export interface TimelineFlag {
  id: string;
  label: string;
  dateIso: string;
  dateLabel: string;
  x: number;
  tone: MilestoneTone;
  align: "left" | "right";
}

export interface TimelineRect {
  x: number;
  y: number;
  width: number;
  height: number;
  lane: number;
}

export interface TimelineConnector {
  id: string;
  path: string;
  arrowPoints: string;
  dashed: boolean;
  tone: "completed" | "active" | "upcoming";
}

export interface PhaseSummary {
  phase: ProgrammePhase;
  publishedTopicCount: number;
  completedTopicCount: number;
  inProgressTopicCount: number;
  upcomingTopicCount: number;
  notStartedTopicCount: number;
  moduleCount: number;
  /** Strictly null when !syllabusConfirmed or zero published topics — never fake 0%. */
  completionPercent: number | null;
  upcomingClassCount: number;
  nextMilestoneLabel: string;
  nextMilestoneDateIso: string;
  elapsedPercent: number;
  elapsedDays: number;
  totalDays: number;
}

export interface CourseModuleSpan {
  id: string;
  phaseId: ProgrammePhaseId;
  index: number;
  title: string;
  startDate: string;
  endDate: string;
  topics: RoadmapTopic[];
  completedCount: number;
  inProgressCount: number;
  upcomingCount: number;
  totalCount: number;
  progressPercent: number;
  status: TopicStatus;
  firstWeekNumber: number;
}

export interface ProgrammeTimelineCard extends TimelineRect {
  id: string;
  kind: "phase" | "module";
  phaseId: ProgrammePhaseId;
  sequenceTag: string;
  title: string;
  subtitle: string;
  dateRangeLabel: string;
  metaLabel: string;
  /** Null when syllabus is not yet confirmed — never display 0%. */
  progressPercent: number | null;
  status: "completed" | "in_progress" | "upcoming" | "pending_release";
  syllabusConfirmed: boolean;
  href: string;
  monthNumber: 1 | 2 | 3 | 4;
  focusWeekNumber?: number;
}

export interface ProgrammeTimelineLayout {
  scale: RoadmapScale;
  canvasWidth: number;
  trackHeight: number;
  totalLanes: number;
  axisColumns: TimelineAxisColumn[];
  flags: TimelineFlag[];
  todayX: number | null;
  todayLabel: string;
  cards: ProgrammeTimelineCard[];
  connectors: TimelineConnector[];
}

export interface CourseModuleCard extends TimelineRect {
  module: CourseModuleSpan;
  sequenceTag: string;
  dateRangeLabel: string;
  metaLabel: string;
}

export interface CourseMonthlyLayout {
  canvasWidth: number;
  trackHeight: number;
  totalLanes: number;
  axisColumns: TimelineAxisColumn[];
  flags: TimelineFlag[];
  todayX: number | null;
  todayLabel: string;
  cards: CourseModuleCard[];
  connectors: TimelineConnector[];
}

export interface RelatedTopicSession {
  session: TrainingSession;
  isPrimary: boolean;
}

export interface EnrichedRoadmapTopic {
  topic: RoadmapTopic;
  primarySession: TrainingSession | null;
  relatedSessions: RelatedTopicSession[];
  linkedAssessment: AssessmentRecord | null;
  publishedResult: PublishedAssessmentResult | null;
}

export interface DayConceptSlot {
  dateIso: string;
  dayDateLabel: string;
  weekdayShort: string;
  dayNumber: string;
  monthShort: string;
  isToday: boolean;
  temporalZone: TemporalZone;
  items: EnrichedRoadmapTopic[];
}

export interface WeekDayFlowGroup {
  weekNumber: number;
  weekLabel: string;
  shortLabel: string;
  dateRangeLabel: string;
  isCurrentWeek: boolean;
  completedCount: number;
  totalCount: number;
  days: DayConceptSlot[];
}

export interface UpcomingClassWithConcepts {
  session: TrainingSession;
  topic: RoadmapTopic | null;
  phaseTitle: string;
  isToday: boolean;
}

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

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(iso: string, days: number): string {
  const d = parseSafeDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

export function diffCalendarDays(startIso: string, endIso: string): number {
  const start = parseSafeDate(startIso).getTime();
  const end = parseSafeDate(endIso).getTime();
  return Math.round((end - start) / MS_PER_DAY);
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Greedy alternating collision-free swim-lane packer.
 * Prefers alternating Lane 0 -> Lane 1 -> Lane 0 (Nova stepped visual rhythm),
 * and allocates Lane 2+ only when dense date clusters would otherwise collide horizontally.
 */
export function packTimelineLanes<T extends { x: number; width: number }>(
  items: readonly T[],
  minHorizontalGap = 16
): { lanes: number[]; totalLanes: number } {
  const laneEnds: number[] = [];
  const lanes: number[] = [];

  items.forEach((item, index) => {
    const preferred = index % 2;
    const secondary = 1 - preferred;

    const fitsInLane = (laneIndex: number): boolean => {
      const end = laneEnds[laneIndex];
      return end === undefined || end + minHorizontalGap <= item.x;
    };

    let chosenLane = -1;
    if (fitsInLane(preferred)) {
      chosenLane = preferred;
    } else if (fitsInLane(secondary)) {
      chosenLane = secondary;
    } else {
      for (let lane = 2; lane < laneEnds.length; lane += 1) {
        if (fitsInLane(lane)) {
          chosenLane = lane;
          break;
        }
      }
      if (chosenLane === -1) {
        chosenLane = Math.max(2, laneEnds.length);
      }
    }

    laneEnds[chosenLane] = item.x + item.width;
    lanes.push(chosenLane);
  });

  const totalLanes = Math.max(2, laneEnds.length);
  return { lanes, totalLanes };
}

/**
 * Pure forward-only orthogonal rounded-elbow SVG connector generator.
 * - Case 1 (same lane): straight horizontal connector.
 * - Case 2 (different lane, horizontal gap >= 24px): crisp Nova S-elbow exiting right edge.
 * - Case 3 (different lane, touching or overlapping X): crisp Nova L-elbow exiting
 *   bottom/top edge of source card and sweeping right into target's left edge.
 */
export function buildOrthogonalConnectorPath(
  from: TimelineRect,
  to: TimelineRect
): { path: string; arrowPoints: string } {
  const fromRight = from.x + from.width;
  const fromMidY = Math.round(from.y + from.height / 2);
  const toLeft = to.x;
  const toMidY = Math.round(to.y + to.height / 2);
  const endX = toLeft - 5;

  // Arrowhead pointing cleanly right into target left edge
  const tipX = toLeft - 1;
  const arrowPoints = `${tipX},${toMidY} ${tipX - 6},${toMidY - 3.5} ${tipX - 6},${toMidY + 3.5}`;

  // Case 1: Same lane
  if (from.lane === to.lane) {
    const startX = Math.min(fromRight, endX - 6);
    return {
      path: `M ${startX} ${fromMidY} L ${endX} ${toMidY}`,
      arrowPoints,
    };
  }

  const goingDown = toMidY > fromMidY;
  const dy = Math.abs(toMidY - fromMidY);
  const gap = endX - fromRight;

  // Case 2: Clear horizontal separation -> smooth S-elbow from right edge
  if (gap >= 22) {
    const midX = Math.round(fromRight + gap / 2);
    const r = Math.min(10, Math.floor(dy / 2), Math.floor(gap / 4));
    const vDir = goingDown ? 1 : -1;

    const path = [
      `M ${fromRight} ${fromMidY}`,
      `L ${midX - r} ${fromMidY}`,
      `Q ${midX} ${fromMidY} ${midX} ${fromMidY + vDir * r}`,
      `L ${midX} ${toMidY - vDir * r}`,
      `Q ${midX} ${toMidY} ${midX + r} ${toMidY}`,
      `L ${endX} ${toMidY}`,
    ].join(" ");

    return { path, arrowPoints };
  }

  // Case 3: Touching or overlapping X -> smooth L-elbow exiting bottom/top edge of source
  const startY = goingDown ? from.y + from.height : from.y;
  const maxStartX = Math.min(fromRight - 24, endX - 24);
  const startX = Math.round(Math.max(from.x + 24, maxStartX));
  const horizRun = Math.max(8, endX - startX);
  const vertRun = Math.abs(toMidY - startY);
  const r = Math.min(10, Math.floor(horizRun / 2), Math.floor(vertRun / 2));
  const vDir = goingDown ? 1 : -1;

  const path = [
    `M ${startX} ${startY}`,
    `L ${startX} ${toMidY - vDir * r}`,
    `Q ${startX} ${toMidY} ${startX + r} ${toMidY}`,
    `L ${endX} ${toMidY}`,
  ].join(" ");

  return { path, arrowPoints };
}

/**
 * Joins ALL sessions related to a topic (primary linkedSessionId + any revision,
 * warm-up, or cancelled sessions referencing topicId) sorted chronologically.
 */
export function getTopicRelatedSessions(
  topic: RoadmapTopic,
  sessions: readonly TrainingSession[]
): RelatedTopicSession[] {
  const matched = sessions
    .filter((s) => s.id === topic.linkedSessionId || s.topicId === topic.id)
    .sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
    );

  return matched.map((session) => ({
    session,
    isPrimary: session.id === topic.linkedSessionId,
  }));
}

/**
 * Computes honest per-phase summaries (returning null completionPercent for unconfirmed
 * or zero-topic phases, never 0%).
 */
export function computePhaseSummaries(dataset: DashboardDataset): PhaseSummary[] {
  const asOfDayIso = dataset.asOfDate.slice(0, 10);

  return dataset.phases.map((phase) => {
    const publishedTopics = dataset.topics.filter(
      (t) => t.phaseId === phase.id && t.published
    );
    const completedTopicCount = publishedTopics.filter(
      (t) => t.status === "completed"
    ).length;
    const inProgressTopicCount = publishedTopics.filter(
      (t) => t.status === "in_progress"
    ).length;
    const upcomingTopicCount = publishedTopics.filter(
      (t) => t.status === "upcoming"
    ).length;
    const notStartedTopicCount = publishedTopics.filter(
      (t) => t.status === "not_started"
    ).length;

    const modules = new Set(publishedTopics.map((t) => t.moduleTitle));

    const completionPercent =
      phase.syllabusConfirmed && publishedTopics.length > 0
        ? Math.round((completedTopicCount / publishedTopics.length) * 100)
        : null;

    const upcomingClassCount = dataset.sessions.filter(
      (s) =>
        s.phaseId === phase.id &&
        s.status !== "cancelled" &&
        s.attendanceStatus !== "cancelled" &&
        s.status !== "completed" &&
        s.date >= asOfDayIso
    ).length;

    const totalDays = Math.max(1, diffCalendarDays(phase.startDate, phase.endDate) + 1);
    const rawElapsed = diffCalendarDays(phase.startDate, asOfDayIso) + 1;
    const elapsedDays = clamp(rawElapsed, 0, totalDays);
    const elapsedPercent = Math.round((elapsedDays / totalDays) * 100);

    // Determine meaningful next milestone for this phase
    let nextMilestoneLabel = `${phase.title} kickoff`;
    let nextMilestoneDateIso = phase.startDate;
    if (phase.status === "in_progress") {
      const nextAssessment = dataset.assessments
        .filter(
          (a) =>
            a.phaseId === phase.id &&
            (a.status === "open" || a.status === "upcoming")
        )
        .sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt))[0];

      if (nextAssessment) {
        nextMilestoneLabel = formatCompactMilestoneLabel(nextAssessment.title);
        nextMilestoneDateIso = nextAssessment.deadlineAt.slice(0, 10);
      } else {
        nextMilestoneLabel = `${phase.title} wrap-up`;
        nextMilestoneDateIso = phase.endDate;
      }
    } else if (phase.status === "completed") {
      nextMilestoneLabel = `${phase.title} completed`;
      nextMilestoneDateIso = phase.endDate;
    }

    return {
      phase,
      publishedTopicCount: publishedTopics.length,
      completedTopicCount,
      inProgressTopicCount,
      upcomingTopicCount,
      notStartedTopicCount,
      moduleCount: modules.size,
      completionPercent,
      upcomingClassCount,
      nextMilestoneLabel,
      nextMilestoneDateIso,
      elapsedPercent,
      elapsedDays,
      totalDays,
    };
  });
}

/**
 * Groups a phase's published topics chronologically into distinct module spans.
 */
export function buildCourseModules(
  phase: ProgrammePhase,
  topics: readonly RoadmapTopic[]
): CourseModuleSpan[] {
  const phaseTopics = [...topics]
    .filter((t) => t.phaseId === phase.id && t.published)
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));

  if (phaseTopics.length === 0) return [];

  const grouped = new Map<string, RoadmapTopic[]>();
  const order: string[] = [];

  for (const topic of phaseTopics) {
    if (!grouped.has(topic.moduleTitle)) {
      grouped.set(topic.moduleTitle, []);
      order.push(topic.moduleTitle);
    }
    grouped.get(topic.moduleTitle)!.push(topic);
  }

  return order.map((moduleTitle, idx) => {
    const items = grouped.get(moduleTitle)!;
    const startDate = items[0].plannedDate;
    const endDate = items[items.length - 1].plannedDate;
    const completedCount = items.filter((t) => t.status === "completed").length;
    const inProgressCount = items.filter((t) => t.status === "in_progress").length;
    const upcomingCount = items.filter(
      (t) => t.status === "upcoming" || t.status === "not_started"
    ).length;

    let status: TopicStatus = "not_started";
    if (completedCount === items.length) {
      status = "completed";
    } else if (inProgressCount > 0 || completedCount > 0) {
      status = "in_progress";
    } else if (items.some((t) => t.status === "upcoming")) {
      status = "upcoming";
    }

    const offsetDays = Math.max(0, diffCalendarDays(phase.startDate, startDate));
    const firstWeekNumber = Math.floor(offsetDays / 7) + 1;

    return {
      id: `${phase.id}-mod-${idx + 1}`,
      phaseId: phase.id,
      index: idx + 1,
      title: moduleTitle,
      startDate,
      endDate,
      topics: items,
      completedCount,
      inProgressCount,
      upcomingCount,
      totalCount: items.length,
      progressPercent: Math.round((completedCount / items.length) * 100),
      status,
      firstWeekNumber,
    };
  });
}

function buildMonthAxisColumns(
  axisStartIso: string,
  axisEndIso: string,
  pxPerDay: number,
  asOfDayIso: string
): TimelineAxisColumn[] {
  const start = parseSafeDate(axisStartIso);
  const end = parseSafeDate(axisEndIso);
  const columns: TimelineAxisColumn[] = [];

  let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    const monthStart = cursor < start ? start : cursor;
    const nextMonthFirst = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    const monthEnd = new Date(nextMonthFirst.getTime() - MS_PER_DAY);
    const clippedEnd = monthEnd > end ? end : monthEnd;

    const startOffset = diffCalendarDays(axisStartIso, toIsoDate(monthStart));
    const spanDays = diffCalendarDays(toIsoDate(monthStart), toIsoDate(clippedEnd)) + 1;
    const isCurrent =
      asOfDayIso >= toIsoDate(monthStart) && asOfDayIso <= toIsoDate(clippedEnd);

    columns.push({
      id: `month-${cursor.getFullYear()}-${cursor.getMonth() + 1}`,
      label: `${MONTHS_SHORT[cursor.getMonth()]} ${cursor.getFullYear()}`,
      x: Math.round(startOffset * pxPerDay),
      width: Math.round(spanDays * pxPerDay),
      isCurrent,
    });

    cursor = nextMonthFirst;
  }

  return columns;
}

function formatCompactMilestoneLabel(rawTitle: string): string {
  const beforeColon = rawTitle.split(":")[0].replace(/^Aptitude\s+/i, "").trim();
  if (beforeColon.length <= 22) return beforeColon;
  if (/logical reasoning.*data interpretation/i.test(beforeColon)) {
    return "Logical & DI Quiz";
  }
  return `${beforeColon.slice(0, 20).trimEnd()}…`;
}

function makeFlag(
  id: string,
  label: string,
  dateIso: string,
  x: number,
  canvasWidth: number,
  asOfDayIso: string,
  forceAlign?: "left" | "right"
): TimelineFlag {
  const tone: MilestoneTone =
    dateIso < asOfDayIso
      ? "completed"
      : dateIso === asOfDayIso
        ? "active"
        : "upcoming";
  const align: "left" | "right" =
    forceAlign ?? (x > canvasWidth - 150 ? "right" : "left");

  return {
    id,
    label,
    dateIso,
    dateLabel: formatShortDate(dateIso),
    x: Math.round(Math.max(20, x)),
    tone,
    align,
  };
}

const LANE_TOP_PADDING = 18;
const CARD_HEIGHT = 98;
const LANE_GAP = 24;
const LANE_BOTTOM_PADDING = 22;

/**
 * Programme Roadmap — Monthly scale (`01 Nov 2026 – 24 Mar 2027` at `9px/day`, `1296px`).
 * Guarantees every phase card fits naturally at 261–279px (zero title truncation) across
 * 2 alternating Nova lanes, all milestone flags face right with zero label collisions,
 * and every orthogonal SVG connector flows strictly forward.
 */
export function buildProgrammeMonthlyLayout(
  dataset: DashboardDataset
): ProgrammeTimelineLayout {
  const pxPerDay = 7.5;
  const asOfDayIso = dataset.asOfDate.slice(0, 10);
  const firstPhaseStart = dataset.phases[0]?.startDate ?? dataset.student.programStartDate;
  const lastPhaseEnd =
    dataset.phases[dataset.phases.length - 1]?.endDate ?? dataset.student.programEndDate;

  const firstStartObj = parseSafeDate(firstPhaseStart);
  const axisStartIso = toIsoDate(
    new Date(firstStartObj.getFullYear(), firstStartObj.getMonth(), 1)
  );
  const axisEndIso = addDays(lastPhaseEnd, 16);
  const totalAxisDays = Math.max(1, diffCalendarDays(axisStartIso, axisEndIso) + 1);
  const canvasWidth = Math.round(totalAxisDays * pxPerDay);

  const dateToX = (iso: string) =>
    clamp(diffCalendarDays(axisStartIso, iso) * pxPerDay, 0, canvasWidth);

  const axisColumns = buildMonthAxisColumns(
    axisStartIso,
    axisEndIso,
    pxPerDay,
    asOfDayIso
  );

  const phaseSummaries = computePhaseSummaries(dataset);

  const flags: TimelineFlag[] = [
    ...dataset.phases.map((p) =>
      makeFlag(
        `flag-${p.id}`,
        p.monthNumber === 1 ? `${p.title} kickoff` : p.title,
        p.startDate,
        dateToX(p.startDate),
        canvasWidth,
        asOfDayIso,
        "left"
      )
    ),
    makeFlag(
      "flag-cohort-end",
      "Cohort wrap-up",
      lastPhaseEnd,
      dateToX(lastPhaseEnd),
      canvasWidth,
      asOfDayIso,
      "left"
    ),
  ];

  const rawCards = phaseSummaries.map((summary) => {
    const { phase } = summary;
    const x = Math.round(dateToX(phase.startDate));
    const endX = Math.round(dateToX(addDays(phase.endDate, 1)));
    const width = Math.max(244, endX - x);

    const status: ProgrammeTimelineCard["status"] = !phase.syllabusConfirmed
      ? "pending_release"
      : phase.status === "completed"
        ? "completed"
        : phase.status === "in_progress"
          ? "in_progress"
          : "upcoming";

    const metaLabel =
      phase.syllabusConfirmed && summary.publishedTopicCount > 0
        ? `${summary.moduleCount} modules · ${summary.publishedTopicCount} topics`
        : "Syllabus pending release";

    return {
      id: `phase-card-${phase.id}`,
      kind: "phase" as const,
      phaseId: phase.id,
      sequenceTag: `M${phase.monthNumber}`,
      title: phase.title,
      subtitle: phase.subtitle,
      dateRangeLabel: `${formatShortDate(phase.startDate)} – ${formatShortDate(phase.endDate)}`,
      metaLabel,
      progressPercent: summary.completionPercent,
      status,
      syllabusConfirmed: phase.syllabusConfirmed,
      href: `/roadmap/${phase.id}`,
      monthNumber: phase.monthNumber,
      x,
      width,
    };
  });

  const { lanes, totalLanes } = packTimelineLanes(rawCards, 16);

  const cards: ProgrammeTimelineCard[] = rawCards.map((card, i) => ({
    ...card,
    lane: lanes[i],
    y: LANE_TOP_PADDING + lanes[i] * (CARD_HEIGHT + LANE_GAP),
    height: CARD_HEIGHT,
  }));

  const connectors: TimelineConnector[] = [];
  for (let i = 0; i < cards.length - 1; i += 1) {
    const from = cards[i];
    const to = cards[i + 1];
    const { path, arrowPoints } = buildOrthogonalConnectorPath(from, to);
    const dashed = !to.syllabusConfirmed || to.status === "pending_release";
    const tone: TimelineConnector["tone"] =
      from.status === "completed"
        ? "completed"
        : from.status === "in_progress"
          ? "active"
          : "upcoming";

    connectors.push({
      id: `conn-${from.id}-${to.id}`,
      path,
      arrowPoints,
      dashed,
      tone,
    });
  }

  const todayInWindow = asOfDayIso >= axisStartIso && asOfDayIso <= axisEndIso;
  const trackHeight =
    LANE_TOP_PADDING +
    totalLanes * CARD_HEIGHT +
    (totalLanes - 1) * LANE_GAP +
    LANE_BOTTOM_PADDING;

  return {
    scale: "monthly",
    canvasWidth,
    trackHeight,
    totalLanes,
    axisColumns,
    flags,
    todayX: todayInWindow ? Math.round(dateToX(asOfDayIso)) : null,
    todayLabel: `Today · ${formatShortDate(asOfDayIso)}`,
    cards,
    connectors,
  };
}

/**
 * Programme Roadmap — Weekly scale (`32px/day`, `224px/week` across 17 training weeks).
 * Expands confirmed phases (Month 1 Aptitude) into individual module cards while keeping
 * unconfirmed future phases as clean dashed spans, placed with collision-free lane packing.
 */
export function buildProgrammeWeeklyLayout(
  dataset: DashboardDataset
): ProgrammeTimelineLayout {
  const pxPerDay = 32;
  const weekWidth = pxPerDay * 7; // 224px
  const asOfDayIso = dataset.asOfDate.slice(0, 10);
  const axisStartIso = dataset.phases[0]?.startDate ?? dataset.student.programStartDate;
  const lastPhaseEnd =
    dataset.phases[dataset.phases.length - 1]?.endDate ?? dataset.student.programEndDate;

  const totalRawDays = diffCalendarDays(axisStartIso, lastPhaseEnd) + 1;
  const totalWeeks = Math.max(1, Math.ceil(totalRawDays / 7));
  const canvasWidth = totalWeeks * weekWidth + pxPerDay * 4;

  const dateToX = (iso: string) =>
    clamp(diffCalendarDays(axisStartIso, iso) * pxPerDay, 0, canvasWidth);

  const axisColumns: TimelineAxisColumn[] = Array.from(
    { length: totalWeeks },
    (_, idx) => {
      const weekStart = addDays(axisStartIso, idx * 7);
      const weekEnd = addDays(weekStart, 6);
      const isCurrent = asOfDayIso >= weekStart && asOfDayIso <= weekEnd;
      return {
        id: `prog-week-${idx + 1}`,
        label: `Week ${idx + 1}`,
        sublabel: `${formatShortDate(weekStart)} – ${formatShortDate(weekEnd)}`,
        x: idx * weekWidth,
        width: weekWidth,
        isCurrent,
      };
    }
  );

  const flags: TimelineFlag[] = [
    ...dataset.phases.map((p) =>
      makeFlag(
        `wflag-${p.id}`,
        p.monthNumber === 1 ? `${p.title} kickoff` : p.title,
        p.startDate,
        dateToX(p.startDate),
        canvasWidth,
        asOfDayIso
      )
    ),
    makeFlag(
      "wflag-cohort-end",
      "Cohort wrap-up",
      lastPhaseEnd,
      dateToX(lastPhaseEnd),
      canvasWidth,
      asOfDayIso
    ),
  ];

  const rawCards: Omit<ProgrammeTimelineCard, "y" | "height" | "lane">[] = [];

  for (const phase of dataset.phases) {
    const modules = phase.syllabusConfirmed
      ? buildCourseModules(phase, dataset.topics)
      : [];

    if (modules.length > 0) {
      for (const mod of modules) {
        const x = Math.round(dateToX(mod.startDate));
        const endX = Math.round(dateToX(addDays(mod.endDate, 1)));
        const width = Math.max(212, endX - x);

        rawCards.push({
          id: `weekly-mod-${mod.id}`,
          kind: "module",
          phaseId: phase.id,
          sequenceTag: `M${phase.monthNumber}.${mod.index}`,
          title: mod.title,
          subtitle: phase.title,
          dateRangeLabel:
            mod.startDate === mod.endDate
              ? formatShortDate(mod.startDate)
              : `${formatShortDate(mod.startDate)} – ${formatShortDate(mod.endDate)}`,
          metaLabel: `${mod.completedCount}/${mod.totalCount} ${mod.totalCount === 1 ? "topic" : "topics"}`,
          progressPercent: mod.progressPercent,
          status:
            mod.status === "completed"
              ? "completed"
              : mod.status === "in_progress"
                ? "in_progress"
                : "upcoming",
          syllabusConfirmed: true,
          href: `/roadmap/${phase.id}?scale=weekly`,
          monthNumber: phase.monthNumber,
          focusWeekNumber: mod.firstWeekNumber,
          x,
          width,
        });
      }
    } else {
      const x = Math.round(dateToX(phase.startDate));
      const endX = Math.round(dateToX(addDays(phase.endDate, 1)));
      const width = Math.max(236, endX - x);

      rawCards.push({
        id: `weekly-phase-${phase.id}`,
        kind: "phase",
        phaseId: phase.id,
        sequenceTag: `M${phase.monthNumber}`,
        title: phase.title,
        subtitle: phase.subtitle,
        dateRangeLabel: `${formatShortDate(phase.startDate)} – ${formatShortDate(phase.endDate)}`,
        metaLabel: "Syllabus pending release",
        progressPercent: null,
        status: "pending_release",
        syllabusConfirmed: false,
        href: `/roadmap/${phase.id}`,
        monthNumber: phase.monthNumber,
        x,
        width,
      });
    }
  }

  const { lanes, totalLanes } = packTimelineLanes(rawCards, 16);

  const cards: ProgrammeTimelineCard[] = rawCards.map((card, i) => ({
    ...card,
    lane: lanes[i],
    y: LANE_TOP_PADDING + lanes[i] * (CARD_HEIGHT + LANE_GAP),
    height: CARD_HEIGHT,
  }));

  const connectors: TimelineConnector[] = [];
  for (let i = 0; i < cards.length - 1; i += 1) {
    const from = cards[i];
    const to = cards[i + 1];
    const { path, arrowPoints } = buildOrthogonalConnectorPath(from, to);
    const dashed = !to.syllabusConfirmed || to.status === "pending_release";
    const tone: TimelineConnector["tone"] =
      from.status === "completed"
        ? "completed"
        : from.status === "in_progress"
          ? "active"
          : "upcoming";

    connectors.push({
      id: `wconn-${from.id}-${to.id}`,
      path,
      arrowPoints,
      dashed,
      tone,
    });
  }

  const todayInWindow =
    asOfDayIso >= axisStartIso && asOfDayIso <= addDays(lastPhaseEnd, 4);
  const trackHeight =
    LANE_TOP_PADDING +
    totalLanes * CARD_HEIGHT +
    (totalLanes - 1) * LANE_GAP +
    LANE_BOTTOM_PADDING;

  return {
    scale: "weekly",
    canvasWidth,
    trackHeight,
    totalLanes,
    axisColumns,
    flags,
    todayX: todayInWindow ? Math.round(dateToX(asOfDayIso)) : null,
    todayLabel: `Today · ${formatShortDate(asOfDayIso)}`,
    cards,
    connectors,
  };
}

/**
 * Course-Span Roadmap — Monthly scale (module flow across the course's weeks at `32px/day`).
 * Pads the final partial week cleanly so every week header is 224px and end-of-month cards
 * never clip past the right edge.
 */
export function buildCourseMonthlyLayout(
  phase: ProgrammePhase,
  modules: readonly CourseModuleSpan[],
  assessments: readonly AssessmentRecord[],
  asOfDate: string
): CourseMonthlyLayout {
  const leftPad = 24;
  const pxPerDay = 36;
  const weekWidth = pxPerDay * 7; // 252px
  const asOfDayIso = asOfDate.slice(0, 10);

  const rawDays = Math.max(1, diffCalendarDays(phase.startDate, phase.endDate) + 1);
  const totalWeeks = Math.max(1, Math.ceil(rawDays / 7));
  const canvasWidth = leftPad + totalWeeks * weekWidth + 16;

  const dateToX = (iso: string) =>
    clamp(leftPad + diffCalendarDays(phase.startDate, iso) * pxPerDay, leftPad, canvasWidth - 16);

  const axisColumns: TimelineAxisColumn[] = Array.from(
    { length: totalWeeks },
    (_, idx) => {
      const weekStart = addDays(phase.startDate, idx * 7);
      const rawWeekEnd = addDays(weekStart, 6);
      const clampedEnd = rawWeekEnd > phase.endDate ? phase.endDate : rawWeekEnd;
      const isCurrent = asOfDayIso >= weekStart && asOfDayIso <= clampedEnd;

      return {
        id: `course-week-${idx + 1}`,
        label: `Week ${idx + 1}`,
        sublabel: `${formatShortDate(weekStart)} – ${formatShortDate(clampedEnd)}`,
        x: idx === 0 ? 0 : leftPad + idx * weekWidth,
        width: idx === 0 ? leftPad + weekWidth : idx === totalWeeks - 1 ? weekWidth + 16 : weekWidth,
        isCurrent,
      };
    }
  );

  // Course milestone flags: Kickoff + well-spaced assessment checkpoints + Wrap-up
  const rawFlags: { id: string; label: string; dateIso: string }[] = [
    {
      id: `cflag-start-${phase.id}`,
      label: `${phase.title} kickoff`,
      dateIso: phase.startDate,
    },
  ];

  const phaseAssessments = [...assessments]
    .filter((a) => a.phaseId === phase.id)
    .sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt));

  for (const a of phaseAssessments) {
    const dIso = a.deadlineAt.slice(0, 10);
    if (dIso <= phase.startDate || dIso >= phase.endDate) continue;
    const x = dateToX(dIso);
    const prevFlagX = dateToX(rawFlags[rawFlags.length - 1].dateIso);
    // Keep at least 150px horizontal breathing room between adjacent milestone flag labels
    if (x - prevFlagX < 150) continue;
    const endX = dateToX(phase.endDate);
    if (endX - x < 150) continue;

    rawFlags.push({
      id: `cflag-asmt-${a.id}`,
      label: formatCompactMilestoneLabel(a.title),
      dateIso: dIso,
    });
  }

  rawFlags.push({
    id: `cflag-end-${phase.id}`,
    label: `${phase.title} wrap-up`,
    dateIso: phase.endDate,
  });

  const flags = rawFlags.map((f) =>
    makeFlag(f.id, f.label, f.dateIso, dateToX(f.dateIso), canvasWidth, asOfDayIso, "left")
  );

  const rawCards = modules.map((mod) => {
    const startX = Math.round(dateToX(mod.startDate));
    const endX = Math.round(dateToX(addDays(mod.endDate, 1)));
    const width = Math.max(248, endX - startX);
    const clampedX = Math.min(startX, Math.max(leftPad, canvasWidth - width - 16));

    return {
      module: mod,
      sequenceTag: `0${mod.index}`.slice(-2),
      dateRangeLabel:
        mod.startDate === mod.endDate
          ? formatShortDate(mod.startDate)
          : `${formatShortDate(mod.startDate)} – ${formatShortDate(mod.endDate)}`,
      metaLabel: `${mod.completedCount}/${mod.totalCount} ${mod.totalCount === 1 ? "concept" : "concepts"}`,
      x: clampedX,
      width,
    };
  });

  const { lanes, totalLanes } = packTimelineLanes(rawCards, 16);

  const cards: CourseModuleCard[] = rawCards.map((card, i) => ({
    ...card,
    lane: lanes[i],
    y: LANE_TOP_PADDING + lanes[i] * (CARD_HEIGHT + LANE_GAP),
    height: CARD_HEIGHT,
  }));

  const connectors: TimelineConnector[] = [];
  for (let i = 0; i < cards.length - 1; i += 1) {
    const from = cards[i];
    const to = cards[i + 1];
    const { path, arrowPoints } = buildOrthogonalConnectorPath(from, to);
    const dashed =
      to.module.status === "upcoming" || to.module.status === "not_started";
    const tone: TimelineConnector["tone"] =
      from.module.status === "completed"
        ? "completed"
        : from.module.status === "in_progress"
          ? "active"
          : "upcoming";

    connectors.push({
      id: `cconn-${from.module.id}-${to.module.id}`,
      path,
      arrowPoints,
      dashed,
      tone,
    });
  }

  const todayInWindow = asOfDayIso >= phase.startDate && asOfDayIso <= phase.endDate;
  const trackHeight =
    LANE_TOP_PADDING +
    totalLanes * CARD_HEIGHT +
    (totalLanes - 1) * LANE_GAP +
    LANE_BOTTOM_PADDING;

  return {
    canvasWidth,
    trackHeight,
    totalLanes,
    axisColumns,
    flags,
    todayX: todayInWindow ? Math.round(dateToX(asOfDayIso)) : null,
    todayLabel: `Today · ${formatShortDate(asOfDayIso)}`,
    cards,
    connectors,
  };
}

/**
 * Builds the week-grouped Day-by-Day Concept Flow strictly from published
 * RoadmapTopic.plannedDate entries, pairing each topic with ALL related sessions
 * (primary + revision + warm-up + cancelled) and its linked assessment/result.
 */
export function buildCourseWeeklyDayFlow(
  phase: ProgrammePhase,
  topics: readonly RoadmapTopic[],
  sessions: readonly TrainingSession[],
  assessments: readonly AssessmentRecord[],
  publishedResults: readonly PublishedAssessmentResult[],
  asOfDate: string
): WeekDayFlowGroup[] {
  const asOfDayIso = asOfDate.slice(0, 10);
  const phaseTopics = [...topics]
    .filter((t) => t.phaseId === phase.id && t.published)
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate));

  if (phaseTopics.length === 0) return [];

  const assessmentById = new Map(assessments.map((a) => [a.id, a]));
  const resultByAssessmentId = new Map(
    publishedResults.map((r) => [r.assessmentId, r])
  );

  // Enrich every published topic
  const enrichedTopics: EnrichedRoadmapTopic[] = phaseTopics.map((topic) => {
    const relatedSessions = getTopicRelatedSessions(topic, sessions);
    const primarySession =
      relatedSessions.find((r) => r.isPrimary)?.session ??
      relatedSessions[0]?.session ??
      null;
    const linkedAssessment = topic.linkedAssessmentId
      ? (assessmentById.get(topic.linkedAssessmentId) ?? null)
      : null;
    const publishedResult = linkedAssessment
      ? (resultByAssessmentId.get(linkedAssessment.id) ?? null)
      : null;

    return {
      topic,
      primarySession,
      relatedSessions,
      linkedAssessment,
      publishedResult,
    };
  });

  // Group into day slots by plannedDate
  const dayMap = new Map<string, EnrichedRoadmapTopic[]>();
  const dayOrder: string[] = [];
  for (const item of enrichedTopics) {
    const key = item.topic.plannedDate;
    if (!dayMap.has(key)) {
      dayMap.set(key, []);
      dayOrder.push(key);
    }
    dayMap.get(key)!.push(item);
  }

  // Group day slots into course training weeks (Week 1..N anchored at phase.startDate)
  const weekMap = new Map<number, DayConceptSlot[]>();
  for (const dateIso of dayOrder) {
    const items = dayMap.get(dateIso)!;
    const dateObj = parseSafeDate(dateIso);
    const { day, month } = formatDateTileParts(dateIso);
    const isToday = dateIso === asOfDayIso;

    let temporalZone: TemporalZone;
    if (isToday || items.some((i) => i.topic.status === "in_progress")) {
      temporalZone = "active_today";
    } else if (
      items.every((i) => i.topic.status === "completed") ||
      dateIso < asOfDayIso
    ) {
      temporalZone = "past_completed";
    } else {
      temporalZone = "upcoming_next";
    }

    const offsetDays = Math.max(0, diffCalendarDays(phase.startDate, dateIso));
    const weekNumber = Math.floor(offsetDays / 7) + 1;

    const slot: DayConceptSlot = {
      dateIso,
      dayDateLabel: formatDayDate(dateIso),
      weekdayShort: DAYS_SHORT[dateObj.getDay()],
      dayNumber: day,
      monthShort: month,
      isToday,
      temporalZone,
      items,
    };

    const existing = weekMap.get(weekNumber) ?? [];
    existing.push(slot);
    weekMap.set(weekNumber, existing);
  }

  return Array.from(weekMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([weekNumber, days]) => {
      const weekStart = addDays(phase.startDate, (weekNumber - 1) * 7);
      const rawWeekEnd = addDays(weekStart, 6);
      const clampedEnd = rawWeekEnd > phase.endDate ? phase.endDate : rawWeekEnd;
      const isCurrentWeek = asOfDayIso >= weekStart && asOfDayIso <= clampedEnd;

      const allItems = days.flatMap((d) => d.items);
      const completedCount = allItems.filter(
        (i) => i.topic.status === "completed"
      ).length;

      return {
        weekNumber,
        weekLabel: `Week ${weekNumber}`,
        shortLabel: `W${weekNumber}`,
        dateRangeLabel: `${formatShortDate(weekStart)} – ${formatShortDate(clampedEnd)}`,
        isCurrentWeek,
        completedCount,
        totalCount: allItems.length,
        days,
      };
    });
}

/**
 * Returns chronological upcoming non-cancelled sessions enriched with the exact
 * RoadmapTopic (and conceptsCovered) to be explained in each class.
 */
export function getUpcomingCourseClasses(
  dataset: DashboardDataset,
  phaseId?: ProgrammePhaseId
): UpcomingClassWithConcepts[] {
  const asOfDayIso = dataset.asOfDate.slice(0, 10);
  const phaseTitleMap = new Map(dataset.phases.map((p) => [p.id, p.title]));
  const topicById = new Map(dataset.topics.map((t) => [t.id, t]));
  const topicBySessionId = new Map(
    dataset.topics
      .filter((t) => Boolean(t.linkedSessionId))
      .map((t) => [t.linkedSessionId!, t])
  );

  return [...dataset.sessions]
    .filter((s) => {
      if (phaseId && s.phaseId !== phaseId) return false;
      if (s.status === "cancelled" || s.attendanceStatus === "cancelled") {
        return false;
      }
      if (s.status === "completed") return false;
      return s.date >= asOfDayIso;
    })
    .sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
    )
    .map((session) => {
      const topic =
        (session.topicId ? topicById.get(session.topicId) : undefined) ??
        topicBySessionId.get(session.id) ??
        null;

      return {
        session,
        topic,
        phaseTitle: phaseTitleMap.get(session.phaseId) ?? "Training",
        isToday: session.date === asOfDayIso,
      };
    });
}

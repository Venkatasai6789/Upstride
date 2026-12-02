import type {
  AssessmentRecord,
  LeaderboardCandidate,
  LeaderboardEntry,
  LeaderboardView,
  PublishedAssessmentResult,
} from "@/types/assessment";
import type {
  AssessmentTrendPoint,
  AttendancePolicy,
  BloomBand,
  DashboardComputedMetrics,
  DashboardDataset,
  ProgrammePhase,
  ProgrammeTimeProgress,
  RankSnapshot,
  RoadmapStatusDistribution,
  RoadmapTopic,
  SessionAttendancePoint,
  SixPetalMetric,
  TrainingSession,
  WeeklyAttendanceBucket,
} from "@/types/dashboard";
import {
  formatPercent,
  formatPercentagePoints,
  formatShortDate,
  parseSafeDate,
} from "./formatters";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Normalizes any published score to 0–100% before cross-assessment aggregation.
 */
export function normalizeScorePercent(
  scoreObtained: number,
  maxScore: number
): number {
  if (maxScore <= 0) return 0;
  return round1((scoreObtained / maxScore) * 100);
}

/**
 * Computes elapsed four-month programme time/phase progress (distinct from syllabus completion).
 */
export function computeProgrammeTimeProgress(
  startIso: string,
  endIso: string,
  asOfIso: string,
  phases: ProgrammePhase[]
): ProgrammeTimeProgress {
  const start = parseSafeDate(startIso).getTime();
  const end = parseSafeDate(endIso).getTime();
  const asOf = parseSafeDate(asOfIso).getTime();

  const totalDays = Math.max(1, Math.round((end - start) / MS_PER_DAY));
  const rawElapsed = Math.round((asOf - start) / MS_PER_DAY);
  const elapsedDays = Math.max(0, Math.min(totalDays, rawElapsed));
  const elapsedPercent = Math.round((elapsedDays / totalDays) * 100);

  const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));
  const currentWeekNumber = Math.max(
    1,
    Math.min(totalWeeks, Math.floor(elapsedDays / 7) + 1)
  );

  const activePhase =
    phases.find((p) => p.status === "in_progress") ?? phases[0];

  return {
    currentMonthNumber: activePhase ? activePhase.monthNumber : 1,
    currentPhaseTitle: activePhase ? activePhase.title : "Aptitude",
    elapsedDays,
    totalDays,
    elapsedPercent,
    currentWeekNumber,
    totalWeeks,
  };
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

/**
 * Computes attendance rate & weekly buckets.
 * - Excludes cancelled, future, and unrecorded sessions from the denominator.
 * - Late attendance treatment follows AttendancePolicy explicitly.
 * - Returns null ratePercent when zero recorded conducted sessions exist (never fake 0%).
 */
export function computeAttendanceSummary(
  sessions: TrainingSession[],
  policy: AttendancePolicy
) {
  let presentCount = 0;
  let lateCount = 0;
  let absentCount = 0;
  let cancelledCount = 0;
  let unrecordedCount = 0;

  const weekMap = new Map<
    string,
    {
      monday: Date;
      attended: number;
      late: number;
      absent: number;
      cancelled: number;
      unrecorded: number;
    }
  >();

  for (const session of sessions) {
    const dateObj = parseSafeDate(session.date);
    const monday = getWeekMonday(dateObj);
    const weekKey = toIsoDate(monday);

    if (!weekMap.has(weekKey)) {
      weekMap.set(weekKey, {
        monday,
        attended: 0,
        late: 0,
        absent: 0,
        cancelled: 0,
        unrecorded: 0,
      });
    }
    const bucket = weekMap.get(weekKey)!;

    if (session.status === "cancelled" || session.attendanceStatus === "cancelled") {
      cancelledCount += 1;
      bucket.cancelled += 1;
      continue;
    }

    switch (session.attendanceStatus) {
      case "present":
        presentCount += 1;
        bucket.attended += 1;
        break;
      case "late":
        lateCount += 1;
        bucket.late += 1;
        break;
      case "absent":
        absentCount += 1;
        bucket.absent += 1;
        break;
      case "not_recorded":
        unrecordedCount += 1;
        bucket.unrecorded += 1;
        break;
      case "future":
      default:
        break;
    }
  }

  const conductedCount = presentCount + lateCount + absentCount;
  const effectiveAttended =
    presentCount + (policy.lateCountsAsPresent ? lateCount * policy.lateWeight : 0);

  const ratePercent =
    conductedCount > 0 ? round1((effectiveAttended / conductedCount) * 100) : null;

  const sortedWeeks = Array.from(weekMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekKey, b], index): WeeklyAttendanceBucket => {
      const sunday = new Date(
        b.monday.getFullYear(),
        b.monday.getMonth(),
        b.monday.getDate() + 6
      );
      const conducted = b.attended + b.late + b.absent;
      const eff =
        b.attended + (policy.lateCountsAsPresent ? b.late * policy.lateWeight : 0);
      return {
        weekKey,
        weekLabel: `Week ${index + 1}`,
        dateRangeLabel: `${formatShortDate(toIsoDate(b.monday))} – ${formatShortDate(toIsoDate(sunday))}`,
        attended: b.attended,
        late: b.late,
        absent: b.absent,
        conducted,
        cancelled: b.cancelled,
        unrecorded: b.unrecorded,
        ratePercent: conducted > 0 ? round1((eff / conducted) * 100) : null,
      };
    });

  const sessionSeries = getSessionAttendanceSeries(sessions);
  const weekOverWeekDeltaPp = getWeekOverWeekAttendanceDelta(sortedWeeks);

  return {
    ratePercent,
    presentCount,
    lateCount,
    absentCount,
    conductedCount,
    cancelledCount,
    unrecordedCount,
    weeklyBuckets: sortedWeeks,
    sessionSeries,
    weekOverWeekDeltaPp,
  };
}

/**
 * Returns chronological conducted-session attendance records for the KPI SparkBars.
 * Strictly excludes cancelled, future, and unrecorded sessions.
 */
export function getSessionAttendanceSeries(
  sessions: TrainingSession[]
): SessionAttendancePoint[] {
  return [...sessions]
    .filter((s) => {
      if (s.status === "cancelled" || s.attendanceStatus === "cancelled") {
        return false;
      }
      return (
        s.attendanceStatus === "present" ||
        s.attendanceStatus === "late" ||
        s.attendanceStatus === "absent"
      );
    })
    .sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
    )
    .map((s) => ({
      id: s.id,
      date: s.date,
      status: s.attendanceStatus as "present" | "late" | "absent",
    }));
}

/**
 * Computes percentage-point delta between the latest two conducted training weeks.
 * Returns null when fewer than two conducted weeks exist (never fabricates 0).
 */
export function getWeekOverWeekAttendanceDelta(
  buckets: WeeklyAttendanceBucket[]
): number | null {
  const conductedWeeks = buckets.filter(
    (b) => b.conducted > 0 && b.ratePercent !== null
  );
  if (conductedWeeks.length < 2) return null;
  const latest = conductedWeeks[conductedWeeks.length - 1];
  const previous = conductedWeeks[conductedWeeks.length - 2];
  return round1((latest.ratePercent as number) - (previous.ratePercent as number));
}

/**
 * Returns the latest published assessment date for a candidate (public, non-sensitive field).
 */
export function getLearnerLastAssessedDate(
  candidate: LeaderboardCandidate,
  results: PublishedAssessmentResult[],
  targetAssessmentId?: string
): string | null {
  if (results.length === 0) return null;

  if (targetAssessmentId) {
    const target = results.find((r) => r.assessmentId === targetAssessmentId);
    return target &&
      typeof candidate.assessmentNormalizedScores[targetAssessmentId] === "number"
      ? target.publishedAt
      : null;
  }

  const completedSet = new Set(candidate.completedAssessmentIds);
  let latest: string | null = null;
  for (const r of results) {
    if (!completedSet.has(r.assessmentId)) continue;
    if (latest === null || r.publishedAt.localeCompare(latest) > 0) {
      latest = r.publishedAt;
    }
  }
  return latest;
}

/**
 * Computes deterministic section rank snapshot ("Top 9%") and standing percentile.
 */
export function getRankSnapshot(
  rank: number | null,
  eligible: number
): RankSnapshot | null {
  if (rank === null || rank <= 0 || eligible <= 0) return null;
  const safeRank = Math.min(rank, eligible);
  const topPercent = Math.max(
    1,
    Math.min(100, Math.ceil((safeRank / eligible) * 100))
  );
  const standingPercent =
    eligible === 1
      ? 100
      : Math.round(((eligible - safeRank) / (eligible - 1)) * 100);
  return {
    rank: safeRank,
    eligible,
    topPercent,
    standingPercent,
  };
}

/**
 * Maps a verified Six-Petal indicator to its solid value-bloom performance band.
 * - Percentage indicators: >= 80 strong, 60–79 steady, < 60 needs focus.
 * - Performance growth (pp): >= +5 strong, 0 to +4.9 steady, < 0 needs focus.
 */
export function getBloomBand(metric: SixPetalMetric): BloomBand | null {
  if (metric.value === null || Number.isNaN(metric.value)) return null;
  if (metric.unit === "pp") {
    if (metric.value >= 5) return "strong";
    if (metric.value >= 0) return "steady";
    return "focus";
  }
  if (metric.value >= 80) return "strong";
  if (metric.value >= 60) return "steady";
  return "focus";
}

/**
 * Maps a verified Six-Petal indicator to a normalized 0..1 radial bloom extent.
 * - Percentage indicators: clamp(value / 100, 0, 1).
 * - Performance growth (pp): clamp(0.5 + pp / 40, 0.1, 1).
 */
export function getBloomExtent(metric: SixPetalMetric): number | null {
  if (metric.value === null || Number.isNaN(metric.value)) return null;
  if (metric.unit === "pp") {
    return Math.max(0.1, Math.min(1, 0.5 + metric.value / 40));
  }
  return Math.max(0, Math.min(1, metric.value / 100));
}

/**
 * Computes Roadmap status distribution strictly from published topics in scope.
 */
export function computeRoadmapDistribution(
  topics: RoadmapTopic[]
): RoadmapStatusDistribution {
  const published = topics.filter((t) => t.published);
  const totalPublished = published.length;
  const completed = published.filter((t) => t.status === "completed").length;
  const inProgress = published.filter((t) => t.status === "in_progress").length;
  const upcoming = published.filter((t) => t.status === "upcoming").length;
  const notStarted = published.filter((t) => t.status === "not_started").length;

  const pct = (count: number): number | null =>
    totalPublished > 0 ? round1((count / totalPublished) * 100) : null;

  return {
    totalPublished,
    completed,
    inProgress,
    upcoming,
    notStarted,
    completedPercent: pct(completed),
    inProgressPercent: pct(inProgress),
    upcomingPercent: pct(upcoming),
    notStartedPercent: pct(notStarted),
  };
}

/**
 * Computes deterministic Top 10 S04 leaderboard with strictly approved public fields.
 * Tie-break order (Design System §13):
 *  1. Higher normalized percentage score
 *  2. Higher number of completed eligible assessments
 *  3. Higher score on the most recent comparable assessment
 *  4. Deterministic alphabetical displayName fallback
 */
function rankAllLeaderboardCandidates(
  candidates: LeaderboardCandidate[],
  publishedResults: PublishedAssessmentResult[],
  view: LeaderboardView = "overall",
  assessmentId?: string
): LeaderboardEntry[] {
  if (publishedResults.length === 0 || candidates.length === 0) {
    return [];
  }

  const targetAssessment = assessmentId
    ? publishedResults.find((r) => r.assessmentId === assessmentId)
    : undefined;

  const scored = candidates
    .map((candidate) => {
      let normalizedPercent: number | null = null;
      let completedEligibleCount = candidate.completedAssessmentIds.length;
      let contextLabel = "Overall programme average";

      if (view === "assessment" && targetAssessment) {
        const s = candidate.assessmentNormalizedScores[targetAssessment.assessmentId];
        normalizedPercent = typeof s === "number" ? round1(s) : null;
        completedEligibleCount = normalizedPercent !== null ? 1 : 0;
        contextLabel = targetAssessment.assessmentTitle;
      } else if (view === "monthly") {
        normalizedPercent =
          candidate.currentMonthNormalizedPercent !== null
            ? round1(candidate.currentMonthNormalizedPercent)
            : null;
        contextLabel = "Month 1 · Aptitude";
      } else {
        const scores = Object.values(candidate.assessmentNormalizedScores);
        if (scores.length > 0) {
          const sum = scores.reduce((acc, v) => acc + v, 0);
          normalizedPercent = round1(sum / scores.length);
        }
      }

      return {
        candidate,
        normalizedPercent,
        completedEligibleCount,
        contextLabel,
      };
    })
    .filter(
      (item): item is typeof item & { normalizedPercent: number } =>
        item.normalizedPercent !== null
    );

  scored.sort((a, b) => {
    if (b.normalizedPercent !== a.normalizedPercent) {
      return b.normalizedPercent - a.normalizedPercent;
    }
    if (b.completedEligibleCount !== a.completedEligibleCount) {
      return b.completedEligibleCount - a.completedEligibleCount;
    }
    if (
      b.candidate.latestComparablePercent !==
      a.candidate.latestComparablePercent
    ) {
      return (
        b.candidate.latestComparablePercent -
        a.candidate.latestComparablePercent
      );
    }
    return a.candidate.displayName.localeCompare(b.candidate.displayName);
  });

  return scored.map((item, idx) => ({
    rank: idx + 1,
    displayName: item.candidate.displayName,
    initials: item.candidate.initials,
    normalizedPercent: item.normalizedPercent,
    completedEligibleCount: item.completedEligibleCount,
    lastAssessedDate: getLearnerLastAssessedDate(
      item.candidate,
      publishedResults,
      view === "assessment" ? targetAssessment?.assessmentId : undefined
    ),
    isCurrentStudent: item.candidate.isCurrentStudent,
    contextLabel: item.contextLabel,
  }));
}

export function computeLeaderboard(
  candidates: LeaderboardCandidate[],
  publishedResults: PublishedAssessmentResult[],
  view: LeaderboardView = "overall",
  assessmentId?: string
): LeaderboardEntry[] {
  return rankAllLeaderboardCandidates(
    candidates,
    publishedResults,
    view,
    assessmentId
  ).slice(0, 10);
}

/**
 * Finds the current student's full ranked entry for any scope (even when ranked outside Top 5/10).
 */
export function findCurrentStudentLeaderboardEntry(
  candidates: LeaderboardCandidate[],
  publishedResults: PublishedAssessmentResult[],
  view: LeaderboardView = "overall",
  assessmentId?: string
): LeaderboardEntry | null {
  const all = rankAllLeaderboardCandidates(
    candidates,
    publishedResults,
    view,
    assessmentId
  );
  return all.find((entry) => entry.isCurrentStudent) ?? null;
}

/**
 * Computes the six measurable Learner Trends petal indicators (§11.1).
 * Never fabricates "Focus Time" or "Motivation".
 * Returns null / "—" with honest unavailableReason whenever prerequisites are unmet.
 */
export function computeSixPetals(params: {
  attendanceRate: number | null;
  attendanceConductedCount: number;
  attendancePolicy: AttendancePolicy;
  weeklyBuckets: WeeklyAttendanceBucket[];
  assessments: AssessmentRecord[];
  publishedResults: PublishedAssessmentResult[];
  roadmap: RoadmapStatusDistribution;
  asOfDate: string;
}): SixPetalMetric[] {
  const {
    attendanceRate,
    attendanceConductedCount,
    attendancePolicy,
    weeklyBuckets,
    assessments,
    publishedResults,
    roadmap,
    asOfDate,
  } = params;

  const asOfMs = parseSafeDate(asOfDate).getTime();

  // 2. Assessment Engagement = completed eligible assessments / due eligible assessments * 100
  const dueEligible = assessments.filter((a) => {
    if (a.optional) return false;
    const deadlinePassed = parseSafeDate(a.deadlineAt).getTime() <= asOfMs;
    return (
      deadlinePassed ||
      a.status === "submitted" ||
      a.status === "closed" ||
      a.status === "result_published"
    );
  });
  const completedEligible = dueEligible.filter(
    (a) => a.status === "submitted" || a.status === "result_published"
  );
  const engagementRate =
    dueEligible.length > 0
      ? round1((completedEligible.length / dueEligible.length) * 100)
      : null;

  // 3. Learning Consistency = qualifying weeks (>= 75% attendance in conducted sessions) / eligible elapsed weeks * 100
  const eligibleWeeks = weeklyBuckets.filter((w) => w.conducted > 0);
  let consistencyRate: number | null = null;
  if (eligibleWeeks.length >= 2) {
    const qualifyingWeeks = eligibleWeeks.filter(
      (w) => w.ratePercent !== null && w.ratePercent >= 75
    );
    consistencyRate = round1(
      (qualifyingWeeks.length / eligibleWeeks.length) * 100
    );
  }

  // 4. Knowledge Retention = normalized average across repeated assessments mapped to previously covered topics
  const topicCounts = new Map<string, number>();
  for (const r of publishedResults) {
    topicCounts.set(r.topicId, (topicCounts.get(r.topicId) ?? 0) + 1);
  }
  const retestResults = publishedResults.filter(
    (r) => r.isTopicRetest || (topicCounts.get(r.topicId) ?? 0) >= 2
  );
  const retentionRate =
    retestResults.length > 0
      ? round1(
          retestResults.reduce(
            (sum, r) => sum + normalizeScorePercent(r.scoreObtained, r.maxScore),
            0
          ) / retestResults.length
        )
      : null;

  // 5. Roadmap Completion = completed published topics / published topics currently in scope * 100
  const roadmapRate = roadmap.completedPercent;

  // 6. Performance Growth = percentage-point (pp) change across comparable published assessment sets
  const sortedPublished = [...publishedResults].sort((a, b) =>
    a.publishedAt.localeCompare(b.publishedAt)
  );
  let growthPoints: number | null = null;
  if (sortedPublished.length >= 2) {
    const midpoint = Math.floor(sortedPublished.length / 2);
    const earlier = sortedPublished.slice(0, midpoint);
    const recent = sortedPublished.slice(midpoint);
    const avg = (list: PublishedAssessmentResult[]) =>
      list.reduce(
        (s, item) => s + normalizeScorePercent(item.scoreObtained, item.maxScore),
        0
      ) / list.length;
    growthPoints = round1(avg(recent) - avg(earlier));
  }

  return [
    {
      key: "attendance_rate",
      label: "Attendance Rate",
      shortLabel: "Attendance",
      value: attendanceRate,
      displayValue: formatPercent(attendanceRate, 0),
      unit: "%",
      visualExtent: attendanceRate,
      definition: `Attended sessions divided by conducted sessions (${attendancePolicy.summary}). Cancelled and unrecorded sessions are excluded.`,
      periodLabel:
        attendanceConductedCount > 0
          ? `${attendanceConductedCount} conducted sessions`
          : "No conducted sessions",
      unavailableReason:
        attendanceRate === null
          ? "Attendance records are not available yet."
          : undefined,
      accentHex: "#23835D",
      tintHex: "#EAF5EF",
    },
    {
      key: "assessment_engagement",
      label: "Assessment Engagement",
      shortLabel: "Engagement",
      value: engagementRate,
      displayValue: formatPercent(engagementRate, 0),
      unit: "%",
      visualExtent: engagementRate,
      definition:
        "Confirmed completed eligible assessments divided by assessments due to date. Excludes future and optional items; link clicks do not count as completion.",
      periodLabel:
        dueEligible.length > 0
          ? `${completedEligible.length} of ${dueEligible.length} due assessments`
          : "No due assessments yet",
      unavailableReason:
        engagementRate === null
          ? "Insufficient data — no eligible assessments have fallen due yet."
          : undefined,
      accentHex: "#5B50E5",
      tintHex: "#ECEAFE",
    },
    {
      key: "learning_consistency",
      label: "Learning Consistency",
      shortLabel: "Consistency",
      value: consistencyRate,
      displayValue: formatPercent(consistencyRate, 0),
      unit: "%",
      visualExtent: consistencyRate,
      definition:
        "Share of elapsed training weeks meeting the qualifying threshold of at least 75% attendance across conducted sessions in that week.",
      periodLabel:
        eligibleWeeks.length >= 2
          ? `${eligibleWeeks.length} training weeks`
          : "Requires >= 2 training weeks",
      unavailableReason:
        consistencyRate === null
          ? "Insufficient data — requires at least two completed training weeks."
          : undefined,
      accentHex: "#168477",
      tintHex: "#E8F5F3",
    },
    {
      key: "knowledge_retention",
      label: "Knowledge Retention",
      shortLabel: "Retention",
      value: retentionRate,
      displayValue: formatPercent(retentionRate, 0),
      unit: "%",
      visualExtent: retentionRate,
      definition:
        "Average normalized score on repeated or revision assessments mapped to previously covered syllabus topics.",
      periodLabel:
        retestResults.length > 0
          ? `${retestResults.length} topic revision assessments`
          : "Insufficient data",
      unavailableReason:
        retentionRate === null
          ? "Insufficient data — appears once repeated assessments cover earlier topics."
          : undefined,
      accentHex: "#6B5AA6",
      tintHex: "#F2EDFA",
    },
    {
      key: "roadmap_completion",
      label: "Roadmap Completion",
      shortLabel: "Roadmap",
      value: roadmapRate,
      displayValue: formatPercent(roadmapRate, 0),
      unit: "%",
      visualExtent: roadmapRate,
      definition:
        "Completed published topics divided by published topics currently in scope. Unreleased future-phase topics are excluded.",
      periodLabel:
        roadmap.totalPublished > 0
          ? `${roadmap.completed} of ${roadmap.totalPublished} published topics`
          : "No published topics",
      unavailableReason:
        roadmapRate === null
          ? "Detailed topics will appear when the training plan is released."
          : undefined,
      accentHex: "#526B9B",
      tintHex: "#EDF2FA",
    },
    {
      key: "performance_growth",
      label: "Performance Growth",
      shortLabel: "Growth",
      value: growthPoints,
      displayValue: formatPercentagePoints(growthPoints, 1),
      unit: "pp",
      visualExtent:
        growthPoints !== null
          ? Math.max(25, Math.min(95, Math.round(55 + growthPoints * 2.5)))
          : null,
      definition:
        "Change in average normalized score between earlier and recent comparable published assessments, expressed in percentage points (pp).",
      periodLabel:
        sortedPublished.length >= 2
          ? `Across ${sortedPublished.length} published assessments`
          : "Insufficient data",
      unavailableReason:
        growthPoints === null
          ? "Insufficient data — needs at least two comparable published assessments."
          : undefined,
      accentHex: "#946200",
      tintHex: "#FFF5DF",
    },
  ];
}

/**
 * Computes all derived dashboard metrics and conditional visibility rules from a raw dataset.
 */
export function computeDashboardMetrics(
  dataset: DashboardDataset
): DashboardComputedMetrics {
  const programmeProgress = computeProgrammeTimeProgress(
    dataset.student.programStartDate,
    dataset.student.programEndDate,
    dataset.asOfDate,
    dataset.phases
  );

  const attendance = computeAttendanceSummary(
    dataset.sessions,
    dataset.attendancePolicy
  );

  const roadmap = computeRoadmapDistribution(dataset.topics);

  const asOfMs = parseSafeDate(dataset.asOfDate).getTime();

  // Published assessments normalized aggregation
  const sortedResults = [...dataset.publishedResults].sort((a, b) =>
    a.publishedAt.localeCompare(b.publishedAt)
  );

  const avgNormalized = (list: PublishedAssessmentResult[]): number | null => {
    if (list.length === 0) return null;
    const sum = list.reduce(
      (acc, r) => acc + normalizeScorePercent(r.scoreObtained, r.maxScore),
      0
    );
    return round1(sum / list.length);
  };

  const overallAveragePercent = avgNormalized(sortedResults);
  const batchAveragePercent =
    sortedResults.length > 0
      ? round1(
          sortedResults.reduce((acc, r) => acc + r.batchAveragePercent, 0) /
            sortedResults.length
        )
      : null;

  const aptitudeResults = sortedResults.filter((r) => r.track === "aptitude");
  const programmingResults = sortedResults.filter(
    (r) => r.track === "programming"
  );

  const dueEligible = dataset.assessments.filter((a) => {
    if (a.optional) return false;
    return (
      parseSafeDate(a.deadlineAt).getTime() <= asOfMs ||
      a.status === "submitted" ||
      a.status === "closed" ||
      a.status === "result_published"
    );
  });

  const completedDueCount = dueEligible.filter(
    (a) => a.status === "submitted" || a.status === "result_published"
  ).length;

  const upcomingAssessments = dataset.assessments
    .filter((a) => a.status === "open" || a.status === "upcoming")
    .sort((a, b) => a.deadlineAt.localeCompare(b.deadlineAt));

  const trendPoints: AssessmentTrendPoint[] = sortedResults.map((r, index) => ({
    assessmentId: r.assessmentId,
    assessmentTitle: r.assessmentTitle,
    shortLabel:
      r.assessmentTitle.length > 18
        ? `Test ${index + 1}`
        : r.assessmentTitle,
    publishedAt: r.publishedAt,
    category: r.category,
    track: r.track,
    studentPercent: normalizeScorePercent(r.scoreObtained, r.maxScore),
    batchAveragePercent: round1(r.batchAveragePercent),
    scoreObtained: r.scoreObtained,
    maxScore: r.maxScore,
    cohortSize: r.cohortSize,
  }));

  // Upcoming non-cancelled sessions sorted chronologically
  const upcomingSessions = dataset.sessions
    .filter((s) => {
      if (s.status === "cancelled" || s.status === "completed") return false;
      const sessionDateTime = parseSafeDate(`${s.date}T${s.endTime}:00`).getTime();
      return sessionDateTime >= asOfMs;
    })
    .sort((a, b) =>
      `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`)
    );

  const nextSession = upcomingSessions[0] ?? null;

  const sixPetals = computeSixPetals({
    attendanceRate: attendance.ratePercent,
    attendanceConductedCount: attendance.conductedCount,
    attendancePolicy: dataset.attendancePolicy,
    weeklyBuckets: attendance.weeklyBuckets,
    assessments: dataset.assessments,
    publishedResults: sortedResults,
    roadmap,
    asOfDate: dataset.asOfDate,
  });

  const allOverallRanked = rankAllLeaderboardCandidates(
    dataset.leaderboardCandidates,
    sortedResults,
    "overall"
  );
  const topLearnersOverall = allOverallRanked.slice(0, 10);
  const topLearnersMonthly = computeLeaderboard(
    dataset.leaderboardCandidates,
    sortedResults,
    "monthly"
  );

  const currentStudentRankEntry = allOverallRanked.find(
    (e) => e.isCurrentStudent
  );
  const currentStudentOverallRank = currentStudentRankEntry?.rank ?? null;
  const eligibleCohortCount =
    sortedResults[sortedResults.length - 1]?.cohortSize ??
    allOverallRanked.length;
  const rankSnapshot = getRankSnapshot(
    currentStudentOverallRank,
    eligibleCohortCount
  );

  const hasAttendanceData = attendance.conductedCount > 0;
  const hasPublishedResults = sortedResults.length > 0;
  const hasPublishedTopics =
    dataset.syllabusReleased && roadmap.totalPublished > 0;
  const hasProgrammingAssessments = programmingResults.length > 0;

  return {
    programmeProgress,
    attendance,
    assessments: {
      overallAveragePercent,
      batchAveragePercent,
      aptitudeAveragePercent: avgNormalized(aptitudeResults),
      programmingAveragePercent: avgNormalized(programmingResults),
      publishedCount: sortedResults.length,
      dueCount: dueEligible.length,
      completedDueCount,
      upcomingAssessments,
      trendPoints,
    },
    roadmap,
    sessions: {
      nextSession,
      upcomingSessions,
      upcomingCount: upcomingSessions.length,
    },
    sixPetals,
    topLearnersOverall,
    topLearnersMonthly,
    currentStudentOverallRank,
    rankSnapshot,
    visibility: {
      hasAttendanceData,
      hasPublishedResults,
      hasPublishedTopics,
      hasProgrammingAssessments,
      showLeaderboard: hasPublishedResults && topLearnersOverall.length > 0,
      showScoreTrendChart: hasPublishedResults,
    },
  };
}

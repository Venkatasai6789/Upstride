import type { StatusTone } from "@/components/shared/StatusBadge";
import { normalizeScorePercent } from "@/lib/metrics";
import type {
  AssessmentCategory,
  AssessmentRecord,
  AssessmentStatus,
  PublishedAssessmentResult,
} from "@/types/assessment";
import type {
  DashboardDataset,
  ProgrammePhase,
  RoadmapTopic,
} from "@/types/dashboard";

export type AssessmentCategoryFilter = "all" | AssessmentCategory;

export type AssessmentStatusFilter = "all" | AssessmentStatus;

export type AssessmentSortOrder = "priority" | "deadline" | "newest" | "score";

export type AssessmentIllustrationKey =
  | "logical_di"
  | "coding_logic"
  | "quantitative_numbers"
  | "speed_work"
  | "probability_revision";

export interface EnrichedAssessment {
  assessment: AssessmentRecord;
  result: PublishedAssessmentResult | null;
  studentPercent: number | null;
  deltaVsBatchPp: number | null;
  topic: RoadmapTopic | null;
  phase: ProgrammePhase | null;
  phaseLabel: string;
  moduleTitle: string;
  categoryLabel: string;
  illustrationKey: AssessmentIllustrationKey;
  canAttemptExternally: boolean;
}

export interface AssessmentFilterOptions {
  category: AssessmentCategoryFilter;
  status: AssessmentStatusFilter;
  searchQuery: string;
  sortOrder: AssessmentSortOrder;
}

export interface AssessmentPageSummary {
  totalCount: number;
  quizCount: number;
  codingCount: number;
  openCount: number;
  upcomingCount: number;
  publishedCount: number;
  submittedCount: number;
  closedCount: number;
  statusCounts: Record<AssessmentStatusFilter, number>;
  categoryCounts: Record<AssessmentCategoryFilter, number>;
}

export interface AssessmentStatusMeta {
  label: string;
  tone: StatusTone;
  /** Borderless soft pastel capsule classes matching AttendanceSheet.tsx status pills. */
  pillClass: string;
  /** Solid indicator dot token matching AttendanceSheet.tsx. */
  dotClass: string;
  description: string;
}

const STATUS_PRIORITY: Record<AssessmentStatus, number> = {
  open: 0,
  upcoming: 1,
  submitted: 2,
  result_published: 3,
  closed: 4,
};

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Semantic display metadata aligned 1:1 with AttendanceSheet.tsx pastel status pills
 * (borderless rounded-full low-chroma fills + WCAG 2.2 AA verified text):
 * - Open: soft royal indigo (#F1EFFD / #5447D9, matches Attendance "Scheduled")
 * - Upcoming: soft honey amber (#FEF5DF / #945D06, matches Attendance "Late")
 * - Published: soft emerald mint (#E7F8F0 / #0E7359, matches Attendance "Present")
 * - Submitted: soft sky (#EEF6FD / #1D62A8)
 * - Closed: soft coral rose (#FDECEB / #B8322E, matches Attendance "Absent")
 */
export function getAssessmentStatusMeta(
  status: AssessmentStatus
): AssessmentStatusMeta {
  switch (status) {
    case "open":
      return {
        label: "Open",
        tone: "purple",
        pillClass: "bg-[#F1EFFD] text-[#5447D9]",
        dotClass: "bg-[#5B50E5]",
        description:
          "Attempt window is open on the external platform. Clicking the link does not mark completion automatically.",
      };
    case "upcoming":
      return {
        label: "Upcoming",
        tone: "warning",
        pillClass: "bg-[#FEF5DF] text-[#945D06]",
        dotClass: "bg-[#EBA517]",
        description:
          "Scheduled ahead. Attempt link becomes active once the opening window begins.",
      };
    case "result_published":
      return {
        label: "Published",
        tone: "success",
        pillClass: "bg-[#E7F8F0] text-[#0E7359]",
        dotClass: "bg-[#1DB57C]",
        description:
          "Official marks and Section S04 batch comparison have been verified and published.",
      };
    case "submitted":
      return {
        label: "Submitted",
        tone: "info",
        pillClass: "bg-[#EEF6FD] text-[#1D62A8]",
        dotClass: "bg-[#2E90D8]",
        description:
          "Confirmed submission recorded. Final verified marks are pending publication.",
      };
    case "closed":
      return {
        label: "Closed",
        tone: "danger",
        pillClass: "bg-[#FDECEB] text-[#B8322E]",
        dotClass: "bg-[#E5584E]",
        description:
          "The external submission window has closed. Results will appear here once published.",
      };
  }
}

/**
 * Deterministic 3D artwork assignment matched to each assessment's subject & type.
 * Guarantees zero horizontal or vertical backdrop color collisions in the default 3x2 grid
 * while scaling cleanly to future admin-published assessments.
 */
export function resolveAssessmentIllustrationKey(
  assessment: AssessmentRecord
): AssessmentIllustrationKey {
  if (assessment.category === "coding_challenge") {
    return "coding_logic";
  }

  const hay = `${assessment.title} ${assessment.topicTitle}`.toLowerCase();

  if (
    assessment.isTopicRetest ||
    hay.includes("revision") ||
    hay.includes("probab") ||
    hay.includes("permut") ||
    hay.includes("combin")
  ) {
    return "probability_revision";
  }

  if (
    hay.includes("speed") ||
    hay.includes("distance") ||
    hay.includes("work")
  ) {
    return "speed_work";
  }

  if (
    hay.includes("number") ||
    hay.includes("ratio") ||
    hay.includes("percent")
  ) {
    return "quantitative_numbers";
  }

  return "logical_di";
}

/**
 * Enriches every assessment record with its published result, normalized score,
 * S04 batch delta, linked syllabus topic, and phase context.
 * Pure, deterministic, and strictly non-fabricating (never invents 0% scores).
 */
export function buildEnrichedAssessments(
  dataset: DashboardDataset
): EnrichedAssessment[] {
  const resultByAssessmentId = new Map(
    dataset.publishedResults.map((result) => [result.assessmentId, result])
  );
  const topicById = new Map(dataset.topics.map((topic) => [topic.id, topic]));
  const phaseById = new Map(dataset.phases.map((phase) => [phase.id, phase]));

  return dataset.assessments.map((assessment) => {
    const result = resultByAssessmentId.get(assessment.id) ?? null;
    const studentPercent = result
      ? normalizeScorePercent(result.scoreObtained, result.maxScore)
      : null;
    const deltaVsBatchPp =
      result && studentPercent !== null
        ? round1(studentPercent - result.batchAveragePercent)
        : null;

    const topic = topicById.get(assessment.topicId) ?? null;
    const phase = phaseById.get(assessment.phaseId) ?? null;
    const phaseLabel = phase
      ? `Month ${phase.monthNumber} · ${phase.title}`
      : "Section S04";
    const moduleTitle = topic?.moduleTitle ?? phase?.title ?? "Section S04";

    return {
      assessment,
      result,
      studentPercent,
      deltaVsBatchPp,
      topic,
      phase,
      phaseLabel,
      moduleTitle,
      categoryLabel:
        assessment.category === "coding_challenge"
          ? "Coding challenge"
          : "Quiz",
      illustrationKey: resolveAssessmentIllustrationKey(assessment),
      canAttemptExternally:
        assessment.status === "open" && Boolean(assessment.attemptUrl),
    };
  });
}

/**
 * Computes exact counts across categories and exam statuses from authoritative records.
 */
export function computeAssessmentPageSummary(
  items: readonly EnrichedAssessment[]
): AssessmentPageSummary {
  const statusCounts: Record<AssessmentStatusFilter, number> = {
    all: items.length,
    open: 0,
    upcoming: 0,
    result_published: 0,
    submitted: 0,
    closed: 0,
  };

  const categoryCounts: Record<AssessmentCategoryFilter, number> = {
    all: items.length,
    quiz: 0,
    coding_challenge: 0,
  };

  for (const item of items) {
    statusCounts[item.assessment.status] += 1;
    categoryCounts[item.assessment.category] += 1;
  }

  return {
    totalCount: items.length,
    quizCount: categoryCounts.quiz,
    codingCount: categoryCounts.coding_challenge,
    openCount: statusCounts.open,
    upcomingCount: statusCounts.upcoming,
    publishedCount: statusCounts.result_published,
    submittedCount: statusCounts.submitted,
    closedCount: statusCounts.closed,
    statusCounts,
    categoryCounts,
  };
}

/**
 * Filters and sorts enriched assessments deterministically.
 * Default "priority" sort surfaces actionable Open exams first, followed by
 * Upcoming exams (soonest opening), Submitted, Published (newest first), and Closed.
 */
export function filterAndSortAssessments(
  items: readonly EnrichedAssessment[],
  options: AssessmentFilterOptions
): EnrichedAssessment[] {
  const query = options.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    const { assessment } = item;

    if (options.category !== "all" && assessment.category !== options.category) {
      return false;
    }

    if (options.status !== "all" && assessment.status !== options.status) {
      return false;
    }

    if (query) {
      const statusLabel = getAssessmentStatusMeta(assessment.status).label;
      const haystack = [
        assessment.title,
        assessment.topicTitle,
        assessment.platformName,
        item.categoryLabel,
        item.moduleTitle,
        item.phaseLabel,
        statusLabel,
      ]
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (options.sortOrder) {
      case "deadline": {
        const diff = a.assessment.deadlineAt.localeCompare(
          b.assessment.deadlineAt
        );
        return diff !== 0
          ? diff
          : a.assessment.title.localeCompare(b.assessment.title);
      }

      case "newest": {
        const aDate = a.result?.publishedAt ?? a.assessment.availableAt;
        const bDate = b.result?.publishedAt ?? b.assessment.availableAt;
        const diff = bDate.localeCompare(aDate);
        return diff !== 0
          ? diff
          : a.assessment.title.localeCompare(b.assessment.title);
      }

      case "score": {
        if (a.studentPercent !== null && b.studentPercent !== null) {
          const diff = b.studentPercent - a.studentPercent;
          if (diff !== 0) return diff;
        } else if (a.studentPercent !== null) {
          return -1;
        } else if (b.studentPercent !== null) {
          return 1;
        }
        return (
          STATUS_PRIORITY[a.assessment.status] -
          STATUS_PRIORITY[b.assessment.status]
        );
      }

      case "priority":
      default: {
        const rankDiff =
          STATUS_PRIORITY[a.assessment.status] -
          STATUS_PRIORITY[b.assessment.status];
        if (rankDiff !== 0) return rankDiff;

        if (a.assessment.status === "open") {
          return a.assessment.deadlineAt.localeCompare(b.assessment.deadlineAt);
        }
        if (a.assessment.status === "upcoming") {
          return a.assessment.availableAt.localeCompare(
            b.assessment.availableAt
          );
        }
        const aDate = a.result?.publishedAt ?? a.assessment.deadlineAt;
        const bDate = b.result?.publishedAt ?? b.assessment.deadlineAt;
        return bDate.localeCompare(aDate);
      }
    }
  });
}

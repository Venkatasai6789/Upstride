export type AssessmentCategory = "quiz" | "coding_challenge";

export type ProgrammeTrack = "aptitude" | "programming";

export type AssessmentStatus =
  | "upcoming"
  | "open"
  | "submitted"
  | "closed"
  | "result_published";

export type ResultPublicationStatus = "not_published" | "published";

export interface AssessmentRecord {
  id: string;
  title: string;
  category: AssessmentCategory;
  track: ProgrammeTrack;
  phaseId: "month-1" | "month-2" | "month-3" | "month-4";
  topicId: string;
  topicTitle: string;
  platformName: string;
  availableAt: string; // ISO datetime
  deadlineAt: string; // ISO datetime
  durationMinutes: number | null;
  status: AssessmentStatus;
  /** External attempt URL — opening never counts as confirmed submission. */
  attemptUrl: string | null;
  attemptInstructions: string;
  resultStatus: ResultPublicationStatus;
  maxScore: number;
  optional?: boolean;
  /** Marks whether this assessment revisits a previously covered topic for Knowledge Retention tracking. */
  isTopicRetest?: boolean;
}

export interface PublishedAssessmentResult {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  category: AssessmentCategory;
  track: ProgrammeTrack;
  topicId: string;
  topicTitle: string;
  publishedAt: string; // ISO date or timestamp
  scoreObtained: number;
  maxScore: number;
  batchAverageScore: number;
  batchAveragePercent: number;
  cohortSize: number;
  comparableGroupKey: string;
  isTopicRetest?: boolean;
}

export type LeaderboardView = "overall" | "monthly" | "assessment";

/**
 * Internal source record used by pure leaderboard computation.
 * Private fields must NEVER exist here.
 */
export interface LeaderboardCandidate {
  studentId: string;
  displayName: string;
  initials: string;
  isCurrentStudent: boolean;
  /** Normalized percentage scores keyed by assessmentId for published assessments. */
  assessmentNormalizedScores: Record<string, number>;
  /** Ordered assessment IDs completed by the student (chronological, oldest -> latest). */
  completedAssessmentIds: string[];
  /** Latest comparable assessment normalized score (used as deterministic tie-breaker #3). */
  latestComparablePercent: number;
  /** Monthly normalized average for the active month view. */
  currentMonthNormalizedPercent: number | null;
}

/**
 * Public Top 10 leaderboard entry — strictly approved display fields only.
 * Never includes phone numbers, registration IDs, answer sheets, or private histories.
 */
export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  initials: string;
  normalizedPercent: number;
  rawScoreDisplay?: string;
  completedEligibleCount: number;
  lastAssessedDate: string | null;
  isCurrentStudent: boolean;
  contextLabel: string;
}

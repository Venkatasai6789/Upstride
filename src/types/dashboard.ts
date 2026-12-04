import type {
  AssessmentRecord,
  LeaderboardCandidate,
  LeaderboardEntry,
  PublishedAssessmentResult,
} from "./assessment";
import type {
  NotificationItem,
  StudentProfile,
  WhatsAppConfig,
} from "./student";

export type ProgrammePhaseId = "month-1" | "month-2" | "month-3" | "month-4";

export type PhaseStatus = "completed" | "in_progress" | "upcoming";

export interface ProgrammePhase {
  id: ProgrammePhaseId;
  monthNumber: 1 | 2 | 3 | 4;
  /** Month 1 = "Aptitude"; Months 2–4 = "Programming Phase 1/2/3" until confirmed. */
  title: string;
  subtitle: string;
  status: PhaseStatus;
  startDate: string; // ISO YYYY-MM-DD
  endDate: string; // ISO YYYY-MM-DD
  syllabusConfirmed: boolean;
  /** Optional month-end target score percentage (0-100). */
  targetScorePercent?: number;
  /** Optional month-end target attendance percentage (0-100). */
  targetAttendancePercent?: number;
}

export type TopicStatus =
  | "completed"
  | "in_progress"
  | "upcoming"
  | "not_started";

export interface RoadmapTopic {
  id: string;
  phaseId: ProgrammePhaseId;
  moduleTitle: string;
  title: string;
  /** Concise sub-concepts covered in this topic (populated only for confirmed published topics). */
  conceptsCovered?: string[];
  status: TopicStatus;
  /** Only published topics in scope enter roadmap completion calculations. */
  published: boolean;
  plannedDate: string; // ISO YYYY-MM-DD
  completedDate?: string; // ISO YYYY-MM-DD
  linkedSessionId?: string;
  linkedAssessmentId?: string;
  /** Optional study & revision links for confirmed topics. */
  notesUrl?: string | null;
  recordingUrl?: string | null;
  practiceUrl?: string | null;
  /** Key formulas or revision takeaways for the topic. */
  formulaSummary?: string[];
  /** Optional prerequisites shown on upcoming sessions when provided. */
  prerequisites?: string[];
}

export type DeliveryMode = "online" | "offline";

export type SessionStatus =
  | "scheduled"
  | "online_link_pending"
  | "online_link_available"
  | "offline_venue_published"
  | "rescheduled"
  | "cancelled"
  | "completed";

export type AttendanceRecordStatus =
  | "present"
  | "absent"
  | "late"
  | "not_recorded"
  | "cancelled"
  | "future";

export interface TrainingSession {
  id: string;
  title: string;
  topicId?: string;
  topicTitle: string;
  phaseId: ProgrammePhaseId;
  trainerName: string;
  date: string; // ISO YYYY-MM-DD
  /** Actual start time in 24h HH:mm (variable evening sessions, ~1–2 hours). */
  startTime: string;
  /** Actual end time in 24h HH:mm. */
  endTime: string;
  durationMinutes: number;
  deliveryMode: DeliveryMode;
  status: SessionStatus;
  meetingPlatform?: string;
  /** Null when not yet published or offline. Never fabricated. */
  meetingUrl: string | null;
  venue?: string;
  attendanceStatus: AttendanceRecordStatus;
  /** Optional 24h HH:mm timestamp when attendance was recorded (present/late conducted sessions only). */
  attendanceMarkedAt?: string;
  rescheduledNote?: string;
}

export interface AttendancePolicy {
  lateCountsAsPresent: boolean;
  lateWeight: number;
  summary: string;
  formulaDescription: string;
}

export type SixPetalMetricKey =
  | "attendance_rate"
  | "assessment_engagement"
  | "learning_consistency"
  | "knowledge_retention"
  | "roadmap_completion"
  | "performance_growth";

export interface SixPetalMetric {
  key: SixPetalMetricKey;
  label: string;
  shortLabel: string;
  /** Null when insufficient data exists — NEVER substitute 0. */
  value: number | null;
  /** Formatted display value (e.g., "88%", "+6 pp", or "—"). */
  displayValue: string;
  unit: "%" | "pp";
  /** Normalized 0..100 visual fill extent for the petal geometry (null when unavailable). */
  visualExtent: number | null;
  definition: string;
  periodLabel: string;
  unavailableReason?: string;
  accentHex: string;
  tintHex: string;
}

export interface WeeklyAttendanceBucket {
  weekKey: string;
  weekLabel: string;
  dateRangeLabel: string;
  attended: number;
  late: number;
  absent: number;
  conducted: number;
  cancelled: number;
  unrecorded: number;
  ratePercent: number | null;
}

export interface RoadmapStatusDistribution {
  totalPublished: number;
  completed: number;
  inProgress: number;
  upcoming: number;
  notStarted: number;
  completedPercent: number | null;
  inProgressPercent: number | null;
  upcomingPercent: number | null;
  notStartedPercent: number | null;
}

export interface AssessmentTrendPoint {
  assessmentId: string;
  assessmentTitle: string;
  shortLabel: string;
  publishedAt: string;
  category: "quiz" | "coding_challenge";
  track: "aptitude" | "programming";
  studentPercent: number;
  batchAveragePercent: number;
  scoreObtained: number;
  maxScore: number;
  cohortSize: number;
}

export interface DashboardDataset {
  student: StudentProfile;
  whatsapp: WhatsAppConfig;
  attendancePolicy: AttendancePolicy;
  /** Reference "today" ISO timestamp for deterministic date/progress computation. */
  asOfDate: string;
  syllabusReleased: boolean;
  phases: ProgrammePhase[];
  topics: RoadmapTopic[];
  sessions: TrainingSession[];
  assessments: AssessmentRecord[];
  publishedResults: PublishedAssessmentResult[];
  leaderboardCandidates: LeaderboardCandidate[];
  notifications: NotificationItem[];
}

export interface ProgrammeTimeProgress {
  currentMonthNumber: number;
  currentPhaseTitle: string;
  elapsedDays: number;
  totalDays: number;
  elapsedPercent: number;
  currentWeekNumber: number;
  totalWeeks: number;
}

export interface DashboardVisibilityFlags {
  hasAttendanceData: boolean;
  hasPublishedResults: boolean;
  hasPublishedTopics: boolean;
  hasProgrammingAssessments: boolean;
  showLeaderboard: boolean;
  showScoreTrendChart: boolean;
}

export type BloomBand = "strong" | "steady" | "focus";

export interface SessionAttendancePoint {
  id: string;
  date: string;
  status: "present" | "late" | "absent";
}

export interface RankSnapshot {
  rank: number;
  eligible: number;
  topPercent: number;
  standingPercent: number;
}

export interface DashboardComputedMetrics {
  programmeProgress: ProgrammeTimeProgress;
  attendance: {
    ratePercent: number | null;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    conductedCount: number;
    cancelledCount: number;
    unrecordedCount: number;
    weeklyBuckets: WeeklyAttendanceBucket[];
    sessionSeries: SessionAttendancePoint[];
    weekOverWeekDeltaPp: number | null;
  };
  assessments: {
    overallAveragePercent: number | null;
    batchAveragePercent: number | null;
    aptitudeAveragePercent: number | null;
    programmingAveragePercent: number | null;
    publishedCount: number;
    dueCount: number;
    completedDueCount: number;
    upcomingAssessments: AssessmentRecord[];
    trendPoints: AssessmentTrendPoint[];
  };
  roadmap: RoadmapStatusDistribution;
  sessions: {
    nextSession: TrainingSession | null;
    upcomingSessions: TrainingSession[];
    upcomingCount: number;
  };
  sixPetals: SixPetalMetric[];
  topLearnersOverall: LeaderboardEntry[];
  topLearnersMonthly: LeaderboardEntry[];
  currentStudentOverallRank: number | null;
  rankSnapshot: RankSnapshot | null;
  visibility: DashboardVisibilityFlags;
}

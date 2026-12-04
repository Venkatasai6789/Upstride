export interface StudentProfile {
  id: string;
  registerNumber?: string;
  fullName: string;
  shortName: string;
  initials: string;
  avatarUrl?: string;
  section: "S04";
  batchLabel: string;
  email: string;
  /** Student's registered mobile number — strictly private to this student, never shown on public leaderboards. */
  registeredMobile: string;
  enrollmentDate: string; // ISO YYYY-MM-DD
  programStartDate: string; // ISO YYYY-MM-DD
  programEndDate: string; // ISO YYYY-MM-DD
}

export interface WhatsAppConfig {
  communityName: string;
  /** Configured official invite URL when published by the club, or null if not yet configured. */
  inviteUrl: string | null;
  clubCoordinatorLabel: string;
  pendingNotice: string;
}

export type NotificationCategory =
  | "schedule"
  | "assessment"
  | "result"
  | "roadmap";

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  createdAt: string; // ISO timestamp
  category: NotificationCategory;
  read: boolean;
  href: string;
}

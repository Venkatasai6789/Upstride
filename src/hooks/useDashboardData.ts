import { useCallback, useMemo, useState } from "react";
import {
  emptyDashboardDataset,
  mockDashboardDataset,
} from "@/data/mock-dashboard";
import { formatDate } from "@/lib/formatters";
import { computeDashboardMetrics, computeLeaderboard } from "@/lib/metrics";
import type { LeaderboardView } from "@/types/assessment";
import type {
  DashboardComputedMetrics,
  DashboardDataset,
  TopicStatus,
} from "@/types/dashboard";
import type { NotificationItem } from "@/types/student";

function formatTopicStatusLabel(status: TopicStatus): string {
  switch (status) {
    case "completed":
      return "Completed";
    case "in_progress":
      return "In progress";
    case "upcoming":
      return "Upcoming";
    case "not_started":
      return "Not started";
  }
}

export interface SearchResultItem {
  id: string;
  kind: "session" | "assessment" | "topic" | "result";
  title: string;
  subtitle: string;
  badgeText: string;
  href: string;
}

export interface UseDashboardDataReturn {
  dataset: DashboardDataset;
  metrics: DashboardComputedMetrics;
  notifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  searchPortal: (query: string) => SearchResultItem[];
  getLeaderboard: (view: LeaderboardView, assessmentId?: string) => ReturnType<typeof computeLeaderboard>;
}

/**
 * Provides the student dashboard dataset, pure computed metrics,
 * live client-side notification read state, and cross-entity search.
 * Accepts an optional mode ("populated" | "empty") so empty states can be verified cleanly.
 */
export function useDashboardData(
  mode: "populated" | "empty" = "populated"
): UseDashboardDataReturn {
  const dataset =
    mode === "empty" ? emptyDashboardDataset : mockDashboardDataset;

  const [readIds, setReadIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const item of dataset.notifications) {
      if (item.read) initial.add(item.id);
    }
    return initial;
  });

  const metrics = useMemo(() => computeDashboardMetrics(dataset), [dataset]);

  const notifications = useMemo(
    () =>
      [...dataset.notifications]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((item) => ({
          ...item,
          read: readIds.has(item.id),
        })),
    [dataset.notifications, readIds]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setReadIds(new Set(dataset.notifications.map((n) => n.id)));
  }, [dataset.notifications]);

  const searchPortal = useCallback(
    (rawQuery: string): SearchResultItem[] => {
      const q = rawQuery.trim().toLowerCase();
      if (!q) return [];

      const results: SearchResultItem[] = [];

      for (const s of dataset.sessions) {
        const hay = `${s.title} ${s.topicTitle} ${s.trainerName} ${s.deliveryMode} ${s.venue ?? ""} ${s.attendanceStatus} attendance`.toLowerCase();
        if (hay.includes(q)) {
          const isRecordedAttendance =
            s.attendanceStatus === "present" ||
            s.attendanceStatus === "late" ||
            s.attendanceStatus === "absent" ||
            s.attendanceStatus === "cancelled";
          results.push({
            id: `session-${s.id}`,
            kind: "session",
            title: s.title,
            subtitle: `${formatDate(s.date)} · ${s.trainerName}`,
            badgeText: isRecordedAttendance
              ? s.attendanceStatus.charAt(0).toUpperCase() +
                s.attendanceStatus.slice(1)
              : s.deliveryMode === "online"
                ? "Online"
                : "Offline",
            href: isRecordedAttendance
              ? `/attendance?session=${s.id}`
              : "/schedule",
          });
        }
      }

      for (const a of dataset.assessments) {
        const hay = `${a.title} ${a.topicTitle} ${a.platformName} ${a.category}`.toLowerCase();
        if (hay.includes(q)) {
          results.push({
            id: `assessment-${a.id}`,
            kind: "assessment",
            title: a.title,
            subtitle: `${a.platformName} · ${a.topicTitle}`,
            badgeText: a.category === "coding_challenge" ? "Coding" : "Quiz",
            href: "/assessments",
          });
        }
      }

      for (const t of dataset.topics) {
        if (!t.published) continue;
        const hay = `${t.title} ${t.moduleTitle} ${t.status}`.toLowerCase();
        if (hay.includes(q)) {
          results.push({
            id: `topic-${t.id}`,
            kind: "topic",
            title: t.title,
            subtitle: t.moduleTitle,
            badgeText: formatTopicStatusLabel(t.status),
            href: `/roadmap/${t.phaseId}?scale=weekly&topic=${t.id}`,
          });
        }
      }

      for (const r of dataset.publishedResults) {
        const hay = `${r.assessmentTitle} ${r.topicTitle} result marks`.toLowerCase();
        if (hay.includes(q)) {
          results.push({
            id: `result-${r.id}`,
            kind: "result",
            title: r.assessmentTitle,
            subtitle: `Score ${r.scoreObtained}/${r.maxScore} · Batch avg ${r.batchAveragePercent}%`,
            badgeText: "Published",
            href: "/performance",
          });
        }
      }

      return results.slice(0, 10);
    },
    [dataset]
  );

  const getLeaderboard = useCallback(
    (view: LeaderboardView, assessmentId?: string) =>
      computeLeaderboard(
        dataset.leaderboardCandidates,
        dataset.publishedResults,
        view,
        assessmentId
      ),
    [dataset.leaderboardCandidates, dataset.publishedResults]
  );

  return {
    dataset,
    metrics,
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    searchPortal,
    getLeaderboard,
  };
}

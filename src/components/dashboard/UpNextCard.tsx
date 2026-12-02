import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, ChevronRight } from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  formatDateTileParts,
  formatDuration,
  formatShortDate,
  formatTime12h,
  formatTimeRange,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AssessmentRecord } from "@/types/assessment";
import type { TrainingSession } from "@/types/dashboard";

export interface UpNextCardProps {
  className?: string;
}

type TimelineItem =
  | { kind: "session"; sortDate: string; session: TrainingSession }
  | { kind: "assessment"; sortDate: string; assessment: AssessmentRecord };

/**
 * Merged actionable timeline card (replaces separate NextSessionCard + UpcomingAssessments).
 * Surfaces at most 3 high-priority items: next scheduled session + open/upcoming assessments.
 */
export function UpNextCard({ className }: UpNextCardProps) {
  const { dataset, metrics } = usePortalData();
  const todayIso = dataset.asOfDate.slice(0, 10);

  const items = useMemo<TimelineItem[]>(() => {
    const result: TimelineItem[] = [];

    // 1. Always prioritize the very next scheduled session first
    const nextSession = metrics.sessions.nextSession;
    if (nextSession) {
      result.push({
        kind: "session",
        sortDate: nextSession.date,
        session: nextSession,
      });
    }

    // 2. Prioritize open assessments, then upcoming assessments
    const sortedAssessments = [...metrics.assessments.upcomingAssessments].sort(
      (a, b) => {
        if (a.status === "open" && b.status !== "open") return -1;
        if (b.status === "open" && a.status !== "open") return 1;
        return a.deadlineAt.localeCompare(b.deadlineAt);
      }
    );

    for (const assessment of sortedAssessments) {
      if (result.length >= 3) break;
      result.push({
        kind: "assessment",
        sortDate:
          assessment.status === "open"
            ? assessment.deadlineAt
            : assessment.availableAt,
        assessment,
      });
    }

    // 3. Fill remaining slots up to 3 with subsequent upcoming sessions
    if (result.length < 3 && metrics.sessions.upcomingSessions.length > 1) {
      for (const session of metrics.sessions.upcomingSessions.slice(1)) {
        if (result.length >= 3) break;
        result.push({
          kind: "session",
          sortDate: session.date,
          session,
        });
      }
    }

    return result.slice(0, 3);
  }, [metrics.sessions, metrics.assessments.upcomingAssessments]);

  const hasExternalAssessment = items.some(
    (i) => i.kind === "assessment" && i.assessment.status === "open"
  );

  const summaryBits: string[] = [];
  if (metrics.sessions.upcomingCount > 0) {
    summaryBits.push(
      `${metrics.sessions.upcomingCount} ${metrics.sessions.upcomingCount === 1 ? "session" : "sessions"}`
    );
  }
  if (metrics.assessments.upcomingAssessments.length > 0) {
    const cnt = metrics.assessments.upcomingAssessments.length;
    summaryBits.push(`${cnt} ${cnt === 1 ? "assessment" : "assessments"}`);
  }

  return (
    <section
      id="up-next"
      aria-labelledby="up-next-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <h2
            id="up-next-heading"
            className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
          >
            Up next
          </h2>
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
            {summaryBits.length > 0
              ? summaryBits.join(" · ")
              : "Nothing scheduled yet"}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between px-5 pb-4 sm:px-6">
        {items.length === 0 ? (
          <EmptyStateCard
            variant="inset"
            icon={CalendarDays}
            title="No upcoming sessions or assessments"
            description="Published evening classes, quizzes, and coding challenges will appear here."
            className="my-auto min-h-[210px]"
          />
        ) : (
          <ul
            aria-label="Upcoming sessions and assessments"
            className="flex flex-col divide-y divide-border-subtle"
          >
            {items.map((item) => {
              if (item.kind === "session") {
                const { session } = item;
                const { day, month } = formatDateTileParts(session.date);
                const isToday = session.date === todayIso;
                const isOnline = session.deliveryMode === "online";

                return (
                  <li
                    key={`next-ses-${session.id}`}
                    className="flex min-w-0 items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                  >
                    <div
                      aria-hidden="true"
                      className={cn(
                        "flex h-[52px] w-[48px] shrink-0 flex-col items-center justify-center rounded-[11px] border tabular-nums",
                        isToday
                          ? "border-brand-200 bg-brand-050 text-brand-700"
                          : "border-border bg-surface-subtle text-ink"
                      )}
                    >
                      <span className="text-[20px] leading-6 font-bold">
                        {day}
                      </span>
                      <span className="text-[10px] leading-3 font-semibold tracking-[0.04em] opacity-80">
                        {month}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13.5px] leading-[18px] font-semibold text-ink">
                        {session.title}
                      </p>
                      <p className="mt-1 truncate text-xs leading-[18px] text-text-secondary tabular-nums">
                        {formatTimeRange(session.startTime, session.endTime)} ·{" "}
                        {isOnline ? "Online" : session.venue ?? "Offline"} ·{" "}
                        {session.trainerName}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        {isOnline ? (
                          session.meetingUrl ? (
                            <ExternalLinkButton
                              href={session.meetingUrl}
                              label="Join"
                              platformName={session.meetingPlatform ?? "Online class"}
                              size="xs"
                            />
                          ) : (
                            <StatusBadge
                              tone="warning"
                              label="Meeting link not yet available"
                            />
                          )
                        ) : (
                          <StatusBadge tone="neutral" label="Offline venue" />
                        )}
                        {isToday && (
                          <StatusBadge tone="info" label="Today" showDot />
                        )}
                      </div>
                    </div>
                  </li>
                );
              }

              const { assessment } = item;
              const isOpen = assessment.status === "open";
              const tileIso = isOpen
                ? assessment.deadlineAt
                : assessment.availableAt;
              const { day, month } = formatDateTileParts(tileIso);
              const dueTime = formatTime12h(
                assessment.deadlineAt.slice(11, 16)
              );

              return (
                <li
                  key={`next-asmt-${assessment.id}`}
                  className="flex min-w-0 items-start gap-3.5 py-3.5 first:pt-1 last:pb-1"
                >
                  <div
                    aria-hidden="true"
                    className="flex h-[52px] w-[48px] shrink-0 flex-col items-center justify-center rounded-[11px] border border-border bg-surface-subtle text-ink tabular-nums"
                  >
                    <span className="text-[20px] leading-6 font-bold">
                      {day}
                    </span>
                    <span className="text-[10px] leading-3 font-semibold tracking-[0.04em] text-text-supporting">
                      {month}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13.5px] leading-[18px] font-semibold text-ink">
                      {assessment.title}
                    </p>
                    <p className="mt-1 truncate text-xs leading-[18px] text-text-secondary tabular-nums">
                      {isOpen
                        ? `Due ${formatShortDate(assessment.deadlineAt)}, ${dueTime}`
                        : `Opens ${formatShortDate(assessment.availableAt)}`}{" "}
                      · {assessment.platformName} ·{" "}
                      {formatDuration(assessment.durationMinutes)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {isOpen ? (
                        <>
                          <ExternalLinkButton
                            href={assessment.attemptUrl}
                            label="Attempt"
                            unavailableLabel="Link not yet available"
                            platformName={assessment.platformName}
                            variant="outline"
                            size="xs"
                          />
                          <StatusBadge tone="success" label="Open" showDot />
                        </>
                      ) : (
                        <StatusBadge
                          tone={
                            assessment.category === "coding_challenge"
                              ? "purple"
                              : "neutral"
                          }
                          label="Upcoming"
                          showDot
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {hasExternalAssessment && (
          <p className="mt-3 text-[11px] leading-4 text-text-supporting">
            External links open in a new tab. Attempts count only after official
            results are published.
          </p>
        )}
      </div>

      {/* Clean Pure-White Hairline Footer Row */}
      <Link
        to="/schedule"
        className="group flex h-[44px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600 sm:px-6"
      >
        <span>View schedule</span>
        <ChevronRight
          className="size-4 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </Link>
    </section>
  );
}

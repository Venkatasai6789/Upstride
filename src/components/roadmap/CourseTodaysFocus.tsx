import {
  CalendarCheck2,
  ClipboardList,
  Clock,
  MapPin,
  Target,
} from "lucide-react";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  formatDate,
  formatDuration,
  formatShortDate,
  formatTimeRange,
} from "@/lib/formatters";
import type { CourseAnalyticsSummary } from "@/lib/roadmap";
import type { ProgrammePhase } from "@/types/dashboard";

export interface CourseTodaysFocusProps {
  phase: ProgrammePhase;
  analytics: CourseAnalyticsSummary;
  onSelectTopic: (topicId: string) => void;
}

/**
 * Above-the-timeline strip showing Today's Focus (topic, class time, join action,
 * pending quiz) and Month-End Targets (required score & attendance vs current).
 */
export function CourseTodaysFocus({
  phase,
  analytics,
  onSelectTopic,
}: CourseTodaysFocusProps) {
  if (!phase.syllabusConfirmed) {
    return null;
  }

  const { todaysFocus, monthEndTargets } = analytics;
  const { session, topic, pendingAssessments } = todaysFocus;
  const primaryQuiz =
    pendingAssessments.find((a) => a.status === "open") ??
    pendingAssessments[0] ??
    null;

  const hasTargets =
    monthEndTargets.targetScorePercent !== null ||
    monthEndTargets.targetAttendancePercent !== null;

  return (
    <section
      aria-label="Today's focus and month-end targets"
      className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-12"
    >
      {/* Today's Focus Card */}
      <div className="s04-card flex min-w-0 flex-col justify-between gap-3 px-4 py-3.5 sm:px-5 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-brand-050 text-brand-700"
            >
              <CalendarCheck2 className="size-4" strokeWidth={1.8} />
            </span>
            <h2 className="text-[14px] leading-5 font-semibold text-ink">
              Today&apos;s focus
            </h2>
            <span className="text-xs text-text-supporting tabular-nums">
              {formatDate(todaysFocus.todayIso)}
            </span>
          </div>

          {session && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-text-secondary tabular-nums">
              <Clock className="size-3.5 text-icon" strokeWidth={1.8} aria-hidden="true" />
              <span>{formatTimeRange(session.startTime, session.endTime)}</span>
              <span>·</span>
              <span>{formatDuration(session.durationMinutes)}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            {topic ? (
              <button
                type="button"
                onClick={() => onSelectTopic(topic.id)}
                className="text-left text-[14.5px] leading-5 font-semibold text-ink transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {topic.title}
              </button>
            ) : session ? (
              <p className="text-[14.5px] leading-5 font-semibold text-ink">
                {session.title}
              </p>
            ) : (
              <p className="text-[13.5px] leading-5 font-medium text-text-secondary">
                No class scheduled for today — review upcoming sessions or pending quizzes below.
              </p>
            )}

            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-secondary">
              {session && (
                <span>
                  {session.trainerName}
                  {session.deliveryMode === "offline" && session.venue
                    ? ` · ${session.venue}`
                    : session.meetingPlatform
                      ? ` · ${session.meetingPlatform}`
                      : ""}
                </span>
              )}
              {primaryQuiz && (
                <span className="inline-flex items-center gap-1 font-medium text-warning">
                  <ClipboardList className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  <span>
                    Pending quiz: {primaryQuiz.title} (due{" "}
                    {formatShortDate(primaryQuiz.deadlineAt)})
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {session &&
              (session.deliveryMode === "online" ? (
                session.meetingUrl ? (
                  <ExternalLinkButton
                    href={session.meetingUrl}
                    label="Join class"
                    platformName={session.meetingPlatform ?? "Online class"}
                    size="sm"
                  />
                ) : (
                  <StatusBadge tone="warning" label="Link pending" />
                )
              ) : (
                <StatusBadge
                  tone="neutral"
                  icon={MapPin}
                  label={session.venue ?? "Offline venue"}
                />
              ))}

            {primaryQuiz?.attemptUrl && (
              <ExternalLinkButton
                href={primaryQuiz.attemptUrl}
                label={primaryQuiz.status === "open" ? "Attempt quiz" : "Preview quiz"}
                platformName={primaryQuiz.platformName}
                variant="outline"
                size="sm"
              />
            )}
          </div>
        </div>
      </div>

      {/* Month-End Target Card */}
      {hasTargets && (
        <div className="s04-card flex min-w-0 flex-col justify-between gap-2.5 px-4 py-3.5 sm:px-5 lg:col-span-4">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-surface-subtle text-icon"
            >
              <Target className="size-4" strokeWidth={1.8} />
            </span>
            <h2 className="text-[14px] leading-5 font-semibold text-ink">
              Month-end target
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-0.5">
            <div className="rounded-[10px] border border-border-subtle bg-surface-subtle px-3 py-2">
              <p className="text-[11px] font-medium text-text-supporting">
                Average score
              </p>
              <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[18px] leading-6 font-bold text-ink">
                  {monthEndTargets.currentAvgScorePercent !== null
                    ? `${monthEndTargets.currentAvgScorePercent}%`
                    : "—"}
                </span>
                {monthEndTargets.targetScorePercent !== null && (
                  <span className="text-[11.5px] font-medium text-text-supporting">
                    / {monthEndTargets.targetScorePercent}% goal
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-[10px] border border-border-subtle bg-surface-subtle px-3 py-2">
              <p className="text-[11px] font-medium text-text-supporting">
                Attendance
              </p>
              <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-[18px] leading-6 font-bold text-ink">
                  {monthEndTargets.currentAttendancePercent !== null
                    ? `${monthEndTargets.currentAttendancePercent}%`
                    : "—"}
                </span>
                {monthEndTargets.targetAttendancePercent !== null && (
                  <span className="text-[11.5px] font-medium text-text-supporting">
                    / {monthEndTargets.targetAttendancePercent}% req
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

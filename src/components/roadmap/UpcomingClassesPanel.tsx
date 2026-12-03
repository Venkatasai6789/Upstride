import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  formatDate,
  formatDateTileParts,
  formatDuration,
  formatTimeRange,
} from "@/lib/formatters";
import { getUpcomingCourseClasses } from "@/lib/roadmap";
import { paginateItems } from "@/lib/attendance";
import { RoadmapPagination } from "./RoadmapPagination";
import { cn } from "@/lib/utils";
import type { DashboardDataset, ProgrammePhaseId } from "@/types/dashboard";

export interface UpcomingClassesPanelProps {
  dataset: DashboardDataset;
  phaseId?: ProgrammePhaseId;
  onSelectTopic?: (topicId: string) => void;
  className?: string;
}

/**
 * Compact upcoming-class list. Course details stay visible while schedule,
 * venue, and join actions remain easy to scan.
 */
export function UpcomingClassesPanel({
  dataset,
  phaseId,
  onSelectTopic,
  className,
}: UpcomingClassesPanelProps) {
  const [requestedPage, setRequestedPage] = useState(1);
  const upcomingClasses = useMemo(
    () => getUpcomingCourseClasses(dataset, phaseId),
    [dataset, phaseId]
  );
  const pagination = useMemo(
    () => paginateItems(upcomingClasses, requestedPage, 3),
    [upcomingClasses, requestedPage]
  );

  return (
    <section
      id="upcoming-classes-panel"
      aria-labelledby="upcoming-classes-heading"
      className={cn("s04-card flex min-w-0 flex-col overflow-hidden", className)}
    >
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-surface-subtle text-icon"
          >
            <CalendarDays className="size-4" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h2
              id="upcoming-classes-heading"
              className="truncate text-[15px] leading-5 font-semibold tracking-[-0.01em] text-ink"
            >
              Upcoming sessions
            </h2>
            <p className="mt-0.5 truncate text-[11px] leading-4 text-text-supporting tabular-nums">
              {upcomingClasses.length > 0
                ? `${upcomingClasses.length} scheduled ${upcomingClasses.length === 1 ? "session" : "sessions"}`
                : "No upcoming sessions published yet"}
            </p>
          </div>
        </div>

        <Link
          to="/schedule"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Full schedule
          <ArrowUpRight className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
        </Link>
      </header>

      {upcomingClasses.length === 0 ? (
        <div className="p-3 sm:p-4">
          <EmptyStateCard
            variant="inset"
            icon={CalendarDays}
            title="No upcoming sessions published yet"
            description="Published class times, venues, online links, and topics will appear here once scheduled."
            className="min-h-[132px]"
          />
        </div>
      ) : (
        <ul
          aria-label="Upcoming training sessions and topics"
          className="m-0 flex list-none flex-col divide-y divide-border-subtle px-4 sm:px-5"
        >
          {pagination.pageItems.map(({ session, topic, isToday }) => {
            const { day, month } = formatDateTileParts(session.date);
            const isOnline = session.deliveryMode === "online";

            return (
              <li
                key={session.id}
                className="grid min-w-0 grid-cols-[44px_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 py-3 sm:grid-cols-[44px_minmax(0,1fr)_auto] sm:gap-x-4"
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    "row-span-2 flex size-11 shrink-0 flex-col items-center justify-center rounded-[8px] border tabular-nums sm:row-span-1",
                    isToday
                      ? "border-brand-200 bg-brand-050 text-brand-700"
                      : "border-border bg-surface-subtle text-ink"
                  )}
                >
                  <span className="text-[17px] leading-5 font-semibold">
                    {day}
                  </span>
                  <span className="text-[10px] leading-3 font-medium">
                    {month}
                  </span>
                </div>

                <div className="min-w-0 self-center">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="min-w-0 truncate text-[13px] leading-[18px] font-semibold text-ink">
                      {session.title}
                    </p>
                    {isToday && (
                      <StatusBadge
                        tone="info"
                        label="Today"
                        showDot
                        className="shrink-0"
                      />
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] leading-4 text-text-secondary tabular-nums">
                    {formatDate(session.date)}
                    {" · "}
                    {formatTimeRange(session.startTime, session.endTime)}
                    {" · "}
                    {formatDuration(session.durationMinutes)}
                    {" · "}
                    {session.trainerName}
                  </p>
                  {topic && (
                    <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] leading-4 text-text-supporting">
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand-300" />
                      <span className="shrink-0">Topic</span>
                      {onSelectTopic ? (
                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="min-h-8 min-w-0 truncate rounded-[5px] text-left font-medium text-text-secondary underline decoration-border-strong underline-offset-2 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600 sm:min-h-6"
                        >
                          {topic.title}
                        </button>
                      ) : (
                        <span className="min-w-0 truncate font-medium text-text-secondary">
                          {topic.title}
                        </span>
                      )}
                    </div>
                  )}
                  {session.rescheduledNote && (
                    <p className="mt-0.5 truncate text-[11px] leading-4 font-medium text-warning">
                      {session.rescheduledNote}
                    </p>
                  )}
                </div>

                <div className="col-start-2 flex min-w-0 flex-wrap items-center gap-2 sm:col-start-3 sm:justify-end">
                  {isOnline ? (
                    session.meetingUrl ? (
                      <ExternalLinkButton
                        href={session.meetingUrl}
                        label="Join session"
                        platformName={session.meetingPlatform ?? "Online class"}
                        size="sm"
                      />
                    ) : (
                      <StatusBadge
                        tone="warning"
                        label="Meeting link not yet available"
                      />
                    )
                  ) : (
                    <StatusBadge
                      tone="neutral"
                      icon={MapPin}
                      label={session.venue ?? "Offline venue"}
                    />
                  )}
                  {session.status === "rescheduled" && (
                    <StatusBadge tone="warning" label="Rescheduled" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {upcomingClasses.length > 3 && (
        <div className="flex shrink-0 justify-end border-t border-border-subtle px-3">
          <RoadmapPagination
            pagination={pagination}
            onPageChange={setRequestedPage}
            label="sessions"
          />
        </div>
      )}
    </section>
  );
}

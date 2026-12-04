import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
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

type SessionViewMode = "list" | "grid";

const VIEW_OPTIONS: readonly { value: SessionViewMode; label: string }[] = [
  { value: "list", label: "List" },
  { value: "grid", label: "Cards" },
];

function getTrainerInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => !/^(ms|mr|mrs|dr|prof)\.?$/i.test(part));
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Upcoming sessions panel for all course pages and the courses overview.
 * Supports switching between List and Cards views, today highlight,
 * clickable topic chips, venue/join actions, and pagination.
 */
export function UpcomingClassesPanel({
  dataset,
  phaseId,
  onSelectTopic,
  className,
}: UpcomingClassesPanelProps) {
  const [viewMode, setViewMode] = useState<SessionViewMode>("list");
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
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-050 text-brand-700"
          >
            <CalendarDays className="size-[18px]" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h2
              id="upcoming-classes-heading"
              className="truncate text-[17px] leading-6 font-semibold tracking-[-0.01em] text-ink"
            >
              Upcoming sessions
            </h2>
            <p className="mt-0.5 truncate text-[13px] leading-5 text-text-supporting tabular-nums">
              {upcomingClasses.length > 0
                ? `${upcomingClasses.length} scheduled ${upcomingClasses.length === 1 ? "session" : "sessions"}`
                : "No upcoming sessions published yet"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {upcomingClasses.length > 0 && (
            <SegmentedControl
              value={viewMode}
              onValueChange={setViewMode}
              options={VIEW_OPTIONS}
              ariaLabel="Upcoming sessions layout"
              size="sm"
            />
          )}

          <Link
            to="/schedule"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            Full schedule
            <ArrowUpRight className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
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
      ) : viewMode === "list" ? (
        <ul
          aria-label="Upcoming training sessions and topics"
          className="m-0 flex list-none flex-col divide-y divide-border-subtle"
        >
          {pagination.pageItems.map(({ session, topic, isToday }) => {
            const { day, month } = formatDateTileParts(session.date);
            const isOnline = session.deliveryMode === "online";
            const trainerInitials = getTrainerInitials(session.trainerName);

            return (
              <li
                key={session.id}
                className={cn(
                  "relative grid min-w-0 grid-cols-[54px_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 px-5 py-4 transition-colors sm:px-6 md:grid-cols-[56px_minmax(0,1fr)_184px_236px] md:gap-x-5",
                  isToday
                    ? "bg-brand-050 before:absolute before:top-2.5 before:bottom-2.5 before:left-0 before:w-[3px] before:rounded-r-[3px] before:bg-brand-600"
                    : "hover:bg-surface-subtle/70"
                )}
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    "flex size-[54px] shrink-0 flex-col items-center justify-center rounded-[12px] border bg-surface text-center tabular-nums",
                    isToday
                      ? "border-brand-200 text-brand-600"
                      : "border-border text-ink"
                  )}
                >
                  <span className="text-[20px] leading-5 font-bold">
                    {day}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 text-[10.5px] leading-3 font-semibold tracking-[0.05em]",
                      isToday ? "text-brand-600" : "text-text-supporting"
                    )}
                  >
                    {month}
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <p className="min-w-0 text-[14.5px] leading-5 font-semibold text-ink">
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
                    {session.status === "rescheduled" && (
                      <StatusBadge
                        tone="warning"
                        label="Rescheduled"
                        className="shrink-0"
                      />
                    )}
                  </div>

                  <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[12px] leading-4 text-text-secondary">
                    <span
                      aria-hidden="true"
                      className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-muted text-[9.5px] font-bold text-text-secondary"
                    >
                      {trainerInitials}
                    </span>
                    <span className="truncate">{session.trainerName}</span>
                  </div>

                  {topic && (
                    <div className="mt-1.5 inline-flex max-w-full items-center gap-1.5 rounded-[6px] bg-surface-muted px-2 py-0.5 text-[11.5px] leading-4 text-text-supporting">
                      <span className="shrink-0">Topic</span>
                      {onSelectTopic ? (
                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="min-w-0 truncate border-b border-border-strong font-medium text-ink transition-colors hover:border-brand-600 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                        >
                          {topic.title}
                        </button>
                      ) : (
                        <span className="min-w-0 truncate font-medium text-ink">
                          {topic.title}
                        </span>
                      )}
                    </div>
                  )}

                  {session.rescheduledNote && (
                    <p className="mt-1 truncate text-[11px] leading-4 font-medium text-warning">
                      {session.rescheduledNote}
                    </p>
                  )}
                </div>

                <div className="col-start-2 min-w-0 md:col-start-3">
                  <div className="flex items-center gap-1.5 text-[13px] leading-[18px] font-semibold text-ink tabular-nums">
                    <Clock
                      className="size-3.5 shrink-0 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {formatTimeRange(session.startTime, session.endTime)}
                    </span>
                  </div>
                  <p className="mt-0.5 ml-5 text-[11.5px] leading-4 text-text-supporting tabular-nums">
                    {formatDuration(session.durationMinutes)}
                  </p>
                </div>

                <div className="col-start-2 flex min-w-0 flex-wrap items-center gap-2 md:col-start-4 md:justify-end">
                  {isOnline ? (
                    session.meetingUrl ? (
                      <ExternalLinkButton
                        href={session.meetingUrl}
                        label="Join session"
                        platformName={session.meetingPlatform ?? "Online class"}
                        size="sm"
                        className="rounded-[8px]"
                      />
                    ) : (
                      <StatusBadge
                        tone="warning"
                        label="Meeting link not yet available"
                        className="h-7 px-3 text-[11.5px]"
                      />
                    )
                  ) : (
                    <StatusBadge
                      tone="neutral"
                      icon={MapPin}
                      label={session.venue ?? "Offline venue"}
                      className="h-7 px-3 text-[11.5px]"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul
          aria-label="Upcoming training sessions and topics"
          className="m-0 grid list-none grid-cols-1 gap-3.5 p-4 sm:p-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {pagination.pageItems.map(({ session, topic, isToday }) => {
            const { day, month } = formatDateTileParts(session.date);
            const isOnline = session.deliveryMode === "online";
            const trainerInitials = getTrainerInitials(session.trainerName);

            return (
              <li
                key={session.id}
                className={cn(
                  "flex min-w-0 flex-col gap-2.5 rounded-[12px] border p-4 transition-[border-color,background-color] duration-150",
                  isToday
                    ? "border-brand-200 bg-brand-050"
                    : "border-border bg-surface hover:border-border-strong"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    aria-hidden="true"
                    className={cn(
                      "flex size-11 shrink-0 flex-col items-center justify-center rounded-[10px] border bg-surface text-center tabular-nums",
                      isToday
                        ? "border-brand-200 text-brand-600"
                        : "border-border text-ink"
                    )}
                  >
                    <span className="text-[17px] leading-5 font-bold">
                      {day}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 text-[10px] leading-3 font-semibold tracking-[0.05em]",
                        isToday ? "text-brand-600" : "text-text-supporting"
                      )}
                    >
                      {month}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {isToday && (
                      <StatusBadge tone="info" label="Today" showDot />
                    )}
                    {session.status === "rescheduled" && (
                      <StatusBadge tone="warning" label="Rescheduled" />
                    )}
                  </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-[13.5px] leading-[18px] font-semibold text-ink">
                    {session.title}
                  </p>

                  <div className="mt-1.5 flex min-w-0 items-center gap-1.5 text-[12px] leading-4 text-text-secondary">
                    <span
                      aria-hidden="true"
                      className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-muted text-[9.5px] font-bold text-text-secondary"
                    >
                      {trainerInitials}
                    </span>
                    <span className="truncate">{session.trainerName}</span>
                  </div>

                  {topic && (
                    <div className="mt-2 inline-flex max-w-full items-center gap-1.5 self-start rounded-[6px] bg-surface-muted px-2 py-0.5 text-[11.5px] leading-4 text-text-supporting">
                      <span className="shrink-0">Topic</span>
                      {onSelectTopic ? (
                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="min-w-0 truncate border-b border-border-strong font-medium text-ink transition-colors hover:border-brand-600 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                        >
                          {topic.title}
                        </button>
                      ) : (
                        <span className="min-w-0 truncate font-medium text-ink">
                          {topic.title}
                        </span>
                      )}
                    </div>
                  )}

                  {session.rescheduledNote && (
                    <p className="mt-1.5 truncate text-[11px] leading-4 font-medium text-warning">
                      {session.rescheduledNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[12.5px] leading-[18px] font-semibold text-ink tabular-nums">
                  <Clock
                    className="size-3.5 shrink-0 text-icon"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {formatTimeRange(session.startTime, session.endTime)}
                    {" · "}
                    {formatDuration(session.durationMinutes)}
                  </span>
                </div>

                <div className="mt-auto pt-1">
                  {isOnline ? (
                    session.meetingUrl ? (
                      <ExternalLinkButton
                        href={session.meetingUrl}
                        label="Join session"
                        platformName={session.meetingPlatform ?? "Online class"}
                        size="sm"
                        className="w-full justify-center rounded-[8px]"
                      />
                    ) : (
                      <StatusBadge
                        tone="warning"
                        label="Meeting link not yet available"
                        className="h-8 w-full justify-center px-3 text-[11.5px]"
                      />
                    )
                  ) : (
                    <StatusBadge
                      tone="neutral"
                      icon={MapPin}
                      label={session.venue ?? "Offline venue"}
                      className="h-8 w-full justify-center px-3 text-[11.5px]"
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {upcomingClasses.length > 3 && (
        <RoadmapPagination
          pagination={pagination}
          onPageChange={setRequestedPage}
          label="sessions"
        />
      )}
    </section>
  );
}

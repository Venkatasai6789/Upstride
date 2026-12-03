import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Info,
  MapPin,
  UserRound,
  Video,
} from "lucide-react";
import { ScheduleStatusPill } from "@/components/schedule/ScheduleStatusPill";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  formatDate,
  formatDayDate,
  formatDuration,
  formatTime12h,
  formatTimeRange,
} from "@/lib/formatters";
import type { EnrichedScheduleSession } from "@/lib/schedule";

export interface ScheduleSessionSheetProps {
  item: EnrichedScheduleSession | null;
  allItems: readonly EnrichedScheduleSession[];
  onClose: () => void;
  onSelectSession: (item: EnrichedScheduleSession) => void;
}

function getAttendanceSummaryText(item: EnrichedScheduleSession): string {
  const { session } = item;
  switch (session.attendanceStatus) {
    case "present":
      return session.attendanceMarkedAt
        ? `Present (checked in at ${formatTime12h(session.attendanceMarkedAt)})`
        : "Present";
    case "late":
      return session.attendanceMarkedAt
        ? `Late (checked in at ${formatTime12h(session.attendanceMarkedAt)})`
        : "Late";
    case "absent":
      return "Absent";
    case "cancelled":
      return "Excluded (session cancelled)";
    case "not_recorded":
      return "Not recorded yet";
    case "future":
      return "Scheduled (upcoming)";
  }
}

/**
 * Right-side Radix Sheet inspector for any scheduled Section S04 class.
 * Mirrors SessionAttendanceSheet & AssessmentDetailSheet craft:
 * - Course coordinator, exact date, variable evening timing, and status
 * - Online Google Meet safe external link (strictly disabled/hidden unless published)
 *   OR Offline classroom venue details (never showing a Join button)
 * - Linked Roadmap topic + sub-concepts & Assessment continuity
 */
export function ScheduleSessionSheet({
  item,
  allItems,
  onClose,
  onSelectSession,
}: ScheduleSessionSheetProps) {
  const currentIndex = item
    ? allItems.findIndex((entry) => entry.session.id === item.session.id)
    : -1;
  const prevItem = currentIndex > 0 ? allItems[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < allItems.length - 1
      ? allItems[currentIndex + 1]
      : null;

  return (
    <Sheet
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overscroll-contain border-l border-border bg-surface p-0 sm:max-w-[440px]"
      >
        {item && (
          <>
            <SheetHeader className="border-b border-border-subtle px-5 pt-5 pb-4 text-left sm:px-6">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span className="inline-flex h-6 items-center rounded-full border border-border bg-surface-subtle px-2.5 text-[11.5px] font-medium text-text-secondary tabular-nums">
                  {item.weekLabel} · {item.phaseLabel}
                </span>
                <ScheduleStatusPill status={item.session.status} />
                {item.isToday && !item.isCancelled && (
                  <span className="inline-flex h-[22px] items-center rounded-full bg-brand-600 px-2.5 text-[11px] font-semibold text-white">
                    Today
                  </span>
                )}
              </div>

              <SheetTitle className="mt-2 text-[17px] leading-6 font-semibold tracking-[-0.015em] text-ink">
                {item.session.title}
              </SheetTitle>

              <SheetDescription className="text-xs leading-[18px] text-text-supporting tabular-nums">
                {formatDayDate(item.session.date)} ·{" "}
                {formatTimeRange(item.session.startTime, item.session.endTime)}{" "}
                ({formatDuration(item.session.durationMinutes)})
              </SheetDescription>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
              {/* 1. Timing & Coordinator Logistics */}
              <section
                aria-label="Session logistics and coordinator"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface-subtle p-4"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <CalendarDays
                    className="size-4 text-brand-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>Session details</span>
                </div>

                <dl className="grid grid-cols-1 gap-2.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Course coordinator</dt>
                    <dd className="flex items-center gap-2 font-medium text-ink">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-5 items-center justify-center rounded-full border border-border-strong bg-surface text-[9.5px] font-bold text-ink"
                      >
                        {item.coordinatorInitials}
                      </span>
                      <span>{item.session.trainerName}</span>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Date</dt>
                    <dd className="font-medium text-ink">
                      {formatDate(item.session.date)} ({item.weekDateRange})
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Evening window</dt>
                    <dd className="font-medium text-ink">
                      {formatTimeRange(
                        item.session.startTime,
                        item.session.endTime
                      )}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Duration</dt>
                    <dd className="font-medium text-ink">
                      {formatDuration(item.session.durationMinutes)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-text-supporting">Attendance</dt>
                    <dd className="font-medium text-ink">
                      {getAttendanceSummaryText(item)}
                    </dd>
                  </div>
                </dl>

                {item.session.rescheduledNote && (
                  <div className="flex items-start gap-2 rounded-[8px] border border-warning-border bg-warning-bg px-3 py-2 text-xs leading-[17px] text-warning">
                    <Clock
                      className="mt-0.5 size-3.5 shrink-0"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                    <span>{item.session.rescheduledNote}</span>
                  </div>
                )}
              </section>

              {/* 2. Delivery Mode & Location / Google Meet Access */}
              <section
                aria-label="Class mode and location"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                    {item.session.deliveryMode === "online" ? (
                      <Video
                        className="size-4 text-info"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    ) : (
                      <MapPin
                        className="size-4 text-warning"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {item.session.deliveryMode === "online"
                        ? "Online mode"
                        : "Offline classroom"}
                    </span>
                  </div>
                  <span
                    className={
                      item.session.deliveryMode === "online"
                        ? "inline-flex h-[22px] items-center rounded-full bg-info-bg px-2.5 text-[11.5px] font-medium text-info"
                        : "inline-flex h-[22px] items-center rounded-full bg-warning-bg px-2.5 text-[11.5px] font-medium text-warning"
                    }
                  >
                    {item.platformTag}
                  </span>
                </div>

                {item.session.deliveryMode === "online" ? (
                  <>
                    <p className="text-xs leading-[18px] text-text-secondary">
                      {item.statusMeta.description}
                    </p>

                    {!item.isCancelled &&
                      item.session.status !== "completed" && (
                        <div className="flex flex-col gap-2 pt-1">
                          <ExternalLinkButton
                            href={item.session.meetingUrl}
                            label={`Join session on ${item.session.meetingPlatform ?? "Google Meet"}`}
                            unavailableLabel="Meeting link not yet available"
                            platformName={
                              item.session.meetingPlatform ?? "Google Meet"
                            }
                            size="default"
                            className="w-full"
                          />
                          <div className="flex items-start gap-2 rounded-[8px] border border-border-subtle bg-surface-subtle px-3 py-2 text-[11.5px] leading-[17px] text-text-supporting">
                            <Info
                              className="mt-0.5 size-3.5 shrink-0 text-icon"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <span>
                              {item.session.meetingUrl
                                ? "Opens Google Meet safely in a new tab without leaving your portal page."
                                : "Your coordinator has not published the Google Meet link for this session yet."}
                            </span>
                          </div>
                        </div>
                      )}
                  </>
                ) : (
                  <div className="flex flex-col gap-2 rounded-[10px] border border-border-subtle bg-surface-subtle p-3">
                    <p className="text-[11px] font-medium text-text-supporting">
                      Published classroom venue
                    </p>
                    <p className="text-[13.5px] leading-5 font-semibold text-ink">
                      {item.session.venue ?? "Campus venue details pending"}
                    </p>
                    <p className="text-[11.5px] leading-[17px] text-text-secondary">
                      In-person Section S04 session with{" "}
                      <span className="inline-flex items-center gap-1 font-medium text-text-primary">
                        <UserRound className="size-3" strokeWidth={1.8} />
                        {item.session.trainerName}
                      </span>
                      .
                    </p>
                  </div>
                )}
              </section>

              {/* 3. Linked Syllabus Topic & Related Assessment */}
              <section
                aria-label="Linked syllabus topic"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                    <BookOpen
                      className="size-4 text-brand-600"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Related syllabus topic</span>
                  </div>
                  <span className="truncate text-[11px] font-medium text-text-supporting">
                    {item.moduleTitle}
                  </span>
                </div>

                <p className="text-[13.5px] leading-5 font-semibold text-ink">
                  {item.linkedTopic?.title ?? item.session.topicTitle}
                </p>

                {item.linkedTopic?.conceptsCovered &&
                  item.linkedTopic.conceptsCovered.length > 0 && (
                    <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-[18px] text-text-secondary">
                      {item.linkedTopic.conceptsCovered.map((concept) => (
                        <li key={concept}>{concept}</li>
                      ))}
                    </ul>
                  )}

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                  <Link
                    to={
                      item.linkedTopic
                        ? `/roadmap/${item.session.phaseId}?scale=weekly&topic=${item.linkedTopic.id}`
                        : `/roadmap/${item.session.phaseId}`
                    }
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <span>Open in Courses</span>
                    <ChevronRight
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>

                  <Link
                    to={`/attendance?session=${item.session.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-text-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <span>View in Attendance</span>
                    <ChevronRight
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                {item.linkedAssessment && (
                  <div className="mt-1 flex items-center justify-between gap-3 rounded-[9px] border border-border-subtle bg-surface-subtle px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <ClipboardList
                        className="size-3.5 shrink-0 text-brand-600"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span className="truncate text-xs font-medium text-ink">
                        {item.linkedAssessment.title}
                      </span>
                    </div>
                    <Link
                      to={`/assessments?assessment=${item.linkedAssessment.id}`}
                      className="shrink-0 text-xs font-medium text-brand-700 hover:underline"
                    >
                      Inspect
                    </Link>
                  </div>
                )}
              </section>
            </div>

            {/* Footer: Previous / Next Session Stepper */}
            <SheetFooter className="flex flex-row items-center justify-between gap-2 border-t border-border-subtle bg-surface px-5 py-3.5 sm:px-6">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!prevItem}
                onClick={() => prevItem && onSelectSession(prevItem)}
              >
                <ChevronLeft
                  data-icon="inline-start"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
                <span>Previous</span>
              </Button>

              <span className="text-xs font-medium text-text-supporting tabular-nums">
                {currentIndex >= 0
                  ? `${currentIndex + 1} of ${allItems.length}`
                  : ""}
              </span>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!nextItem}
                onClick={() => nextItem && onSelectSession(nextItem)}
              >
                <span>Next</span>
                <ChevronRight
                  data-icon="inline-end"
                  strokeWidth={1.9}
                  aria-hidden="true"
                />
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

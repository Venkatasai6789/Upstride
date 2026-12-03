import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  MapPin,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { StatusBadge, type StatusTone } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  AttendanceVisualState,
  EnrichedAttendanceSession,
} from "@/lib/attendance";
import {
  formatDate,
  formatDayDate,
  formatDuration,
  formatPercent,
  formatTime12h,
  formatTimeRange,
} from "@/lib/formatters";
import { normalizeScorePercent } from "@/lib/metrics";
import type { AttendancePolicy } from "@/types/dashboard";

export interface SessionAttendanceSheetProps {
  item: EnrichedAttendanceSession | null;
  allItems: readonly EnrichedAttendanceSession[];
  policy: AttendancePolicy;
  onClose: () => void;
  onSelectSession: (item: EnrichedAttendanceSession) => void;
}

const STATE_META: Record<
  AttendanceVisualState,
  { label: string; tone: StatusTone; denominatorText: string }
> = {
  present: {
    label: "Present",
    tone: "success",
    denominatorText: "Counts as attended in your attendance rate",
  },
  late: {
    label: "Late",
    tone: "warning",
    denominatorText: "Counts as attended under S04 late-arrival policy",
  },
  absent: {
    label: "Absent",
    tone: "danger",
    denominatorText: "Included in conducted sessions denominator as missed",
  },
  future: {
    label: "Scheduled",
    tone: "purple",
    denominatorText: "Upcoming class — excluded until conducted and recorded",
  },
  cancelled: {
    label: "Cancelled",
    tone: "neutral",
    denominatorText: "Excluded from your attendance denominator",
  },
  not_recorded: {
    label: "Unrecorded",
    tone: "neutral",
    denominatorText: "Awaiting trainer roll call — excluded until recorded",
  },
  no_session: {
    label: "No class",
    tone: "neutral",
    denominatorText: "No scheduled class",
  },
};

/**
 * Right-side Radix Sheet inspector for any single S04 class attendance record.
 * Surfaces exact scheduled window, recorded check-in time, denominator impact,
 * trainer/venue/meeting link, and direct Roadmap + Assessment links.
 */
export function SessionAttendanceSheet({
  item,
  allItems,
  policy,
  onClose,
  onSelectSession,
}: SessionAttendanceSheetProps) {
  const currentIndex = item
    ? allItems.findIndex((entry) => entry.session.id === item.session.id)
    : -1;
  const prevItem = currentIndex > 0 ? allItems[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < allItems.length - 1
      ? allItems[currentIndex + 1]
      : null;

  const meta = item ? STATE_META[item.visualState] : null;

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
        {item && meta && (
          <>
            <SheetHeader className="border-b border-border-subtle px-5 pt-5 pb-4 text-left sm:px-6">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <span className="inline-flex h-6 items-center rounded-full border border-border bg-surface-subtle px-2.5 text-[11.5px] font-medium text-text-secondary tabular-nums">
                  {item.weekLabel} · {item.phaseTitle}
                </span>
                <StatusBadge
                  tone={meta.tone}
                  label={meta.label}
                  showDot={item.visualState !== "cancelled"}
                />
              </div>
              <SheetTitle className="mt-2 text-[17px] leading-6 font-semibold tracking-[-0.01em] text-ink">
                {item.session.title}
              </SheetTitle>
              <SheetDescription className="text-xs leading-[18px] text-text-supporting tabular-nums">
                {formatDayDate(item.session.date)} ·{" "}
                {formatTimeRange(item.session.startTime, item.session.endTime)}{" "}
                ({formatDuration(item.session.durationMinutes)})
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
              {/* 1. Attendance Record & Check-in Audit */}
              <section
                aria-label="Attendance record details"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface-subtle p-4"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <ShieldCheck
                    className="size-4 text-brand-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>Attendance record</span>
                </div>

                <dl className="grid grid-cols-1 gap-2.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Scheduled time</dt>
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

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Recorded check-in</dt>
                    <dd className="font-medium text-ink">
                      {item.session.attendanceMarkedAt ? (
                        <>
                          {formatTime12h(item.session.attendanceMarkedAt)}
                          {item.lateOffsetMinutes !== null && (
                            <span className="ml-1.5 text-warning">
                              (+{item.lateOffsetMinutes}m late)
                            </span>
                          )}
                        </>
                      ) : item.visualState === "absent" ? (
                        <span className="text-danger">Not attended</span>
                      ) : item.visualState === "cancelled" ? (
                        <span className="text-text-supporting">
                          Session cancelled
                        </span>
                      ) : item.visualState === "future" ? (
                        <span className="text-text-supporting">
                          Pending class start
                        </span>
                      ) : (
                        <span className="text-text-supporting">
                          Not recorded yet
                        </span>
                      )}
                    </dd>
                  </div>

                  <div className="flex flex-col gap-1 pt-0.5">
                    <dt className="text-text-supporting">Calculation rule</dt>
                    <dd className="leading-[18px] text-text-secondary">
                      {meta.denominatorText}. {policy.summary}.
                    </dd>
                  </div>
                </dl>
              </section>

              {/* 2. Delivery, Trainer & Meeting Link / Venue */}
              <section
                aria-label="Session delivery and trainer"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink">
                    Session logistics
                  </span>
                  <StatusBadge
                    tone={item.session.deliveryMode === "online" ? "info" : "neutral"}
                    label={
                      item.session.deliveryMode === "online"
                        ? item.session.meetingPlatform ?? "Online"
                        : "Offline"
                    }
                    icon={item.session.deliveryMode === "online" ? Video : MapPin}
                  />
                </div>

                <div className="flex flex-col gap-2 text-xs text-text-secondary">
                  <div className="flex items-center gap-2">
                    <UserRound
                      className="size-3.5 shrink-0 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>{item.session.trainerName}</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <CalendarDays
                      className="size-3.5 shrink-0 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>
                      {formatDate(item.session.date)} ({item.weekDateRange})
                    </span>
                  </div>
                  {item.session.deliveryMode === "offline" &&
                    item.session.venue && (
                      <div className="flex items-center gap-2">
                        <MapPin
                          className="size-3.5 shrink-0 text-icon"
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        <span>{item.session.venue}</span>
                      </div>
                    )}
                  {item.session.rescheduledNote && (
                    <div className="mt-1 flex items-start gap-2 rounded-[8px] border border-warning-border bg-warning-bg px-3 py-2 text-warning">
                      <Clock
                        className="mt-0.5 size-3.5 shrink-0"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      <span>{item.session.rescheduledNote}</span>
                    </div>
                  )}
                </div>

                {item.visualState === "future" &&
                  item.session.deliveryMode === "online" && (
                    <div className="pt-1">
                      <ExternalLinkButton
                        href={item.session.meetingUrl}
                        label="Join session"
                        unavailableLabel="Meeting link not yet available"
                        platformName={
                          item.session.meetingPlatform ?? "Online class"
                        }
                        size="sm"
                        className="w-full"
                      />
                    </div>
                  )}
              </section>

              {/* 3. Linked Roadmap Topic (Application Continuity) */}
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
                    <span>Linked roadmap topic</span>
                  </div>
                  <span className="text-[11px] font-medium text-text-supporting">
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

                <Link
                  to={
                    item.linkedTopic
                      ? `/roadmap/${item.session.phaseId}?scale=weekly&topic=${item.linkedTopic.id}`
                      : `/roadmap/${item.session.phaseId}`
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <span>Open in My Roadmap</span>
                  <ChevronRight
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>
              </section>

              {/* 4. Linked Assessment / Published Score (when mapped) */}
              {item.linkedAssessment && (
                <section
                  aria-label="Linked assessment"
                  className="flex flex-col gap-2.5 rounded-[12px] border border-border bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <ClipboardCheck
                        className="size-4 text-brand-600"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>Linked assessment</span>
                    </div>
                    <StatusBadge
                      tone={item.linkedResult ? "success" : "purple"}
                      label={
                        item.linkedResult
                          ? "Result published"
                          : item.linkedAssessment.status === "open"
                            ? "Open"
                            : "Upcoming"
                      }
                    />
                  </div>

                  <p className="text-[13px] font-medium text-ink">
                    {item.linkedAssessment.title}
                  </p>

                  {item.linkedResult ? (
                    <div className="flex items-center justify-between rounded-[8px] border border-border-subtle bg-surface-subtle px-3 py-2 text-xs tabular-nums">
                      <span className="text-text-secondary">Your score</span>
                      <span className="font-semibold text-ink">
                        {item.linkedResult.scoreObtained}/
                        {item.linkedResult.maxScore} (
                        {formatPercent(
                          normalizeScorePercent(
                            item.linkedResult.scoreObtained,
                            item.linkedResult.maxScore
                          ),
                          1
                        )}
                        )
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs text-text-supporting">
                      Platform: {item.linkedAssessment.platformName} ·{" "}
                      {formatDuration(item.linkedAssessment.durationMinutes)}
                    </p>
                  )}

                  <Link
                    to={item.linkedResult ? "/performance" : "/assessments"}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <span>
                      {item.linkedResult
                        ? "View in Performance"
                        : "View in Assessments"}
                    </span>
                    <ChevronRight
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </section>
              )}
            </div>

            {/* Footer: Chronological Previous / Next Record Stepper */}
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

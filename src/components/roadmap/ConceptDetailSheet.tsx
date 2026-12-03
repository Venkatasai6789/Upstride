import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  MapPin,
  User,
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
import {
  formatDate,
  formatDateTime,
  formatDayDate,
  formatDuration,
  formatPercent,
  formatTimeRange,
} from "@/lib/formatters";
import { normalizeScorePercent } from "@/lib/metrics";
import { getTopicRelatedSessions } from "@/lib/roadmap";
import type {
  AttendanceRecordStatus,
  DashboardDataset,
  RoadmapTopic,
  TopicStatus,
} from "@/types/dashboard";

export interface ConceptDetailSheetProps {
  dataset: DashboardDataset;
  topicId: string | null;
  orderedTopics: readonly RoadmapTopic[];
  onClose: () => void;
  onSelectTopic: (topicId: string) => void;
}

function getTopicStatusBadge(status: TopicStatus): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case "completed":
      return { label: "Covered", tone: "success" };
    case "in_progress":
      return { label: "In progress", tone: "warning" };
    case "upcoming":
      return { label: "Upcoming", tone: "info" };
    case "not_started":
    default:
      return { label: "Scheduled", tone: "neutral" };
  }
}

function getAttendanceBadge(status: AttendanceRecordStatus): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case "present":
      return { label: "Present", tone: "success" };
    case "late":
      return { label: "Late (counted)", tone: "warning" };
    case "absent":
      return { label: "Absent", tone: "danger" };
    case "cancelled":
      return { label: "Cancelled · excluded", tone: "danger" };
    case "not_recorded":
      return { label: "Not recorded", tone: "neutral" };
    case "future":
    default:
      return { label: "Scheduled", tone: "info" };
  }
}

/**
 * Right-side Radix Sheet for inspecting any concept/topic from either the
 * Weekly Day-by-Day timeline or ConceptTimelineLedger. Joins ALL sessions
 * tied to the topic via linkedSessionId OR topicId (surfacing revision,
 * warm-up, and cancelled sessions honestly) plus linked assessments/scores.
 */
export function ConceptDetailSheet({
  dataset,
  topicId,
  orderedTopics,
  onClose,
  onSelectTopic,
}: ConceptDetailSheetProps) {
  const topicIndex = useMemo(
    () => (topicId ? orderedTopics.findIndex((t) => t.id === topicId) : -1),
    [orderedTopics, topicId]
  );

  const topic =
    topicIndex >= 0
      ? orderedTopics[topicIndex]
      : topicId
        ? (dataset.topics.find((t) => t.id === topicId) ?? null)
        : null;

  const phase = useMemo(
    () =>
      topic
        ? (dataset.phases.find((p) => p.id === topic.phaseId) ?? null)
        : null,
    [dataset.phases, topic]
  );

  const relatedSessions = useMemo(
    () => (topic ? getTopicRelatedSessions(topic, dataset.sessions) : []),
    [topic, dataset.sessions]
  );

  const linkedAssessment = useMemo(
    () =>
      topic?.linkedAssessmentId
        ? (dataset.assessments.find((a) => a.id === topic.linkedAssessmentId) ??
          null)
        : null,
    [topic, dataset.assessments]
  );

  const publishedResult = useMemo(
    () =>
      linkedAssessment
        ? (dataset.publishedResults.find(
            (r) => r.assessmentId === linkedAssessment.id
          ) ?? null)
        : null,
    [linkedAssessment, dataset.publishedResults]
  );

  const prevTopic = topicIndex > 0 ? orderedTopics[topicIndex - 1] : null;
  const nextTopic =
    topicIndex >= 0 && topicIndex < orderedTopics.length - 1
      ? orderedTopics[topicIndex + 1]
      : null;

  const statusMeta = topic ? getTopicStatusBadge(topic.status) : null;

  return (
    <Sheet
      open={Boolean(topic)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-[460px]"
      >
        {topic && statusMeta && (
          <>
            <SheetHeader className="border-b border-border-subtle px-6 pt-6 pb-4 pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  tone={statusMeta.tone}
                  label={statusMeta.label}
                  showDot={topic.status === "in_progress"}
                />
                <span className="truncate text-xs font-medium text-text-supporting">
                  {topic.moduleTitle}
                </span>
              </div>
              <SheetTitle className="mt-2 text-[17px] leading-6 font-semibold tracking-[-0.015em] text-ink">
                {topic.title}
              </SheetTitle>
              <SheetDescription className="mt-1 text-xs leading-[18px] text-text-supporting tabular-nums">
                {phase ? `Month ${phase.monthNumber} · ${phase.title}` : "Section S04"} ·{" "}
                {topic.completedDate
                  ? `Covered on ${formatDate(topic.completedDate)}`
                  : `Planned for ${formatDate(topic.plannedDate)}`}
              </SheetDescription>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
              {/* Concepts Covered / To Be Explained */}
              {topic.conceptsCovered && topic.conceptsCovered.length > 0 && (
                <div className="flex flex-col gap-2">
                  <h3 className="text-xs font-semibold text-text-secondary">
                    {topic.status === "completed"
                      ? "Concepts covered"
                      : "Concepts to be explained"}
                  </h3>
                  <ul className="m-0 flex list-none flex-col gap-2 rounded-[12px] border border-border-subtle bg-surface-subtle p-4">
                    {topic.conceptsCovered.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-2.5 text-[13px] leading-5 text-text-primary"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-600"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Planned & Completed Dates Grid */}
              <dl className="m-0 grid grid-cols-2 gap-3 rounded-[12px] border border-border-subtle bg-surface-subtle p-4 text-xs">
                <div>
                  <dt className="text-text-supporting">Planned date</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {formatDate(topic.plannedDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-supporting">Completed date</dt>
                  <dd className="mt-0.5 font-semibold text-ink tabular-nums">
                    {topic.completedDate
                      ? formatDate(topic.completedDate)
                      : "Not completed yet"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-supporting">Course phase</dt>
                  <dd className="mt-0.5 font-medium text-text-primary">
                    {phase ? phase.title : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-supporting">Module</dt>
                  <dd className="mt-0.5 font-medium text-text-primary">
                    {topic.moduleTitle}
                  </dd>
                </div>
              </dl>

              {/* Related Evening Classes (Primary + Revision / Warm-up / Cancelled) */}
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                    <CalendarDays
                      className="size-3.5 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>
                      Linked evening{" "}
                      {relatedSessions.length === 1 ? "class" : "classes"}
                    </span>
                  </h3>
                  {relatedSessions.length > 0 && (
                    <span className="text-[11px] font-medium text-text-supporting tabular-nums">
                      {relatedSessions.length}{" "}
                      {relatedSessions.length === 1 ? "session" : "sessions"}
                    </span>
                  )}
                </div>

                {relatedSessions.length === 0 ? (
                  <p className="rounded-[12px] border border-border-subtle bg-surface-subtle px-4 py-3 text-xs leading-5 text-text-supporting">
                    No evening session is linked to this workshop topic yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {relatedSessions.map(({ session, isPrimary }) => {
                      const isCancelled =
                        session.status === "cancelled" ||
                        session.attendanceStatus === "cancelled";
                      const isCompleted = session.status === "completed";
                      const isOnline = session.deliveryMode === "online";
                      const attBadge = getAttendanceBadge(
                        isCancelled ? "cancelled" : session.attendanceStatus
                      );

                      return (
                        <div
                          key={session.id}
                          className="flex flex-col gap-2.5 rounded-[12px] border border-border bg-surface p-4"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[13.5px] leading-5 font-semibold text-ink">
                                {session.title}
                              </p>
                              <p className="mt-0.5 text-xs text-text-secondary tabular-nums">
                                {formatDayDate(session.date)} ·{" "}
                                {formatTimeRange(
                                  session.startTime,
                                  session.endTime
                                )}{" "}
                                ({formatDuration(session.durationMinutes)})
                              </p>
                            </div>
                            {!isPrimary && !isCancelled && (
                              <StatusBadge
                                tone="neutral"
                                label="Additional"
                                className="shrink-0"
                              />
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-supporting">
                            <span className="inline-flex items-center gap-1">
                              <User
                                className="size-3.5 text-icon"
                                strokeWidth={1.8}
                                aria-hidden="true"
                              />
                              <span>{session.trainerName}</span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {isOnline ? (
                                <Video
                                  className="size-3.5 text-icon"
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              ) : (
                                <MapPin
                                  className="size-3.5 text-icon"
                                  strokeWidth={1.8}
                                  aria-hidden="true"
                                />
                              )}
                              <span>
                                {isOnline
                                  ? (session.meetingPlatform ?? "Online")
                                  : (session.venue ?? "Offline venue")}
                              </span>
                            </span>
                          </div>

                          {session.rescheduledNote && (
                            <p className="text-xs font-medium text-warning">
                              {session.rescheduledNote}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              {isCancelled ? (
                                <StatusBadge
                                  tone="danger"
                                  label="Cancelled · excluded from attendance"
                                />
                              ) : isCompleted ? (
                                <StatusBadge
                                  tone={attBadge.tone}
                                  label={attBadge.label}
                                />
                              ) : isOnline ? (
                                session.meetingUrl ? (
                                  <ExternalLinkButton
                                    href={session.meetingUrl}
                                    label="Join class"
                                    platformName={
                                      session.meetingPlatform ?? "Online class"
                                    }
                                    size="xs"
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
                                  label="Offline venue published"
                                />
                              )}
                            </div>

                            {(isCompleted || isCancelled) && (
                              <Link
                                to={`/attendance?session=${session.id}`}
                                className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-700 transition-colors hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                              >
                                <span>Attendance</span>
                                <ChevronRight
                                  className="size-3.5"
                                  strokeWidth={2}
                                  aria-hidden="true"
                                />
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Linked Assessment & Published Score */}
              {linkedAssessment && (
                <div className="flex flex-col gap-2.5">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                    <ClipboardList
                      className="size-3.5 text-icon"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>Linked assessment</span>
                  </h3>

                  <div className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] leading-5 font-semibold text-ink">
                          {linkedAssessment.title}
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary tabular-nums">
                          {linkedAssessment.platformName} ·{" "}
                          {formatDuration(linkedAssessment.durationMinutes)} ·
                          Max {linkedAssessment.maxScore} marks
                        </p>
                      </div>
                      <StatusBadge
                        tone={
                          publishedResult
                            ? "success"
                            : linkedAssessment.status === "open"
                              ? "info"
                              : "purple"
                        }
                        label={
                          publishedResult
                            ? "Published"
                            : linkedAssessment.status === "open"
                              ? "Open"
                              : "Upcoming"
                        }
                      />
                    </div>

                    {publishedResult ? (
                      <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-border-subtle bg-surface-subtle p-3 tabular-nums">
                        <div>
                          <p className="text-[11px] text-text-supporting">
                            Your published score
                          </p>
                          <p className="mt-0.5 text-[15px] font-bold text-ink">
                            {publishedResult.scoreObtained}/
                            {publishedResult.maxScore}{" "}
                            <span className="text-xs font-semibold text-success">
                              (
                              {formatPercent(
                                normalizeScorePercent(
                                  publishedResult.scoreObtained,
                                  publishedResult.maxScore
                                ),
                                1
                              )}
                              )
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-text-supporting">
                            Section S04 average
                          </p>
                          <p className="mt-0.5 text-[15px] font-semibold text-text-secondary">
                            {formatPercent(publishedResult.batchAveragePercent, 1)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-text-supporting tabular-nums">
                          {linkedAssessment.status === "open"
                            ? `Due ${formatDateTime(linkedAssessment.deadlineAt)}`
                            : `Opens ${formatDateTime(linkedAssessment.availableAt)}`}
                        </p>
                        {linkedAssessment.status === "open" && (
                          <div className="flex flex-col gap-2">
                            <div>
                              <ExternalLinkButton
                                href={linkedAssessment.attemptUrl}
                                label={`Attempt on ${linkedAssessment.platformName}`}
                                platformName={linkedAssessment.platformName}
                                variant="soft"
                                size="xs"
                              />
                            </div>
                            <p className="text-[11px] leading-4 text-text-supporting">
                              External links open in a new tab. Attempts count
                              only after official results are published.
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer: Previous / Next Concept Stepper */}
            <SheetFooter className="flex-row items-center justify-between gap-2 border-t border-border-subtle bg-surface px-6 py-3.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!prevTopic}
                onClick={() => prevTopic && onSelectTopic(prevTopic.id)}
              >
                <ChevronLeft data-icon="inline-start" strokeWidth={1.8} />
                <span>Previous</span>
              </Button>

              {topicIndex >= 0 && (
                <span className="text-xs font-medium text-text-supporting tabular-nums">
                  {topicIndex + 1} of {orderedTopics.length}
                </span>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!nextTopic}
                onClick={() => nextTopic && onSelectTopic(nextTopic.id)}
              >
                <span>Next</span>
                <ChevronRight data-icon="inline-end" strokeWidth={1.8} />
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

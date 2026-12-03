import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Info,
} from "lucide-react";
import { ASSESSMENT_ARTWORK } from "@/components/assessments/assessment-artwork";
import { AssessmentStatusPill } from "@/components/assessments/AssessmentStatusPill";
import { DeltaChip } from "@/components/shared/DeltaChip";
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
  getAssessmentStatusMeta,
  type EnrichedAssessment,
} from "@/lib/assessments";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatPercent,
  formatPercentagePoints,
} from "@/lib/formatters";

export interface AssessmentDetailSheetProps {
  item: EnrichedAssessment | null;
  allItems: readonly EnrichedAssessment[];
  onClose: () => void;
  onSelectAssessment: (item: EnrichedAssessment) => void;
}

/**
 * Right-side Radix Sheet inspector for any Section S04 assessment card.
 * Mirrors SessionAttendanceSheet & ConceptDetailSheet craft:
 * - Compact 3D artwork header strip for visual continuity
 * - Published score vs. Section S04 batch comparison (when published)
 * - Full schedule window, platform, duration, marks, and instructions
 * - Safe external Attempt Exam action (only when open + URL published)
 * - Direct link back to the corresponding topic in My Roadmap
 */
export function AssessmentDetailSheet({
  item,
  allItems,
  onClose,
  onSelectAssessment,
}: AssessmentDetailSheetProps) {
  const currentIndex = item
    ? allItems.findIndex((entry) => entry.assessment.id === item.assessment.id)
    : -1;
  const prevItem = currentIndex > 0 ? allItems[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < allItems.length - 1
      ? allItems[currentIndex + 1]
      : null;

  const statusMeta = item
    ? getAssessmentStatusMeta(item.assessment.status)
    : null;
  const artwork = item ? ASSESSMENT_ARTWORK[item.illustrationKey] : null;

  return (
    <Sheet
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overscroll-contain border-l border-border bg-surface p-0 sm:max-w-[460px]"
      >
        {item && statusMeta && artwork && (
          <>
            <SheetHeader className="border-b border-border-subtle px-5 pt-5 pb-4 text-left sm:px-6">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <AssessmentStatusPill status={item.assessment.status} />
                <span className="inline-flex h-[22px] items-center rounded-full bg-[#F3F4F7] px-2.5 text-[11.5px] leading-4 font-medium text-[#5D6677]">
                  {item.categoryLabel}
                </span>
                <span className="text-xs font-medium text-text-supporting">
                  {item.phaseLabel}
                </span>
              </div>

              <SheetTitle className="mt-2 text-[17px] leading-6 font-semibold tracking-[-0.015em] text-ink">
                {item.assessment.title}
              </SheetTitle>

              <SheetDescription className="text-xs leading-[18px] text-text-supporting tabular-nums">
                {item.assessment.platformName} ·{" "}
                {formatDuration(item.assessment.durationMinutes)} · Max{" "}
                {item.assessment.maxScore} marks
              </SheetDescription>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
              {/* Visual Continuity 3D Artwork Preview */}
              <div
                style={{ backgroundColor: artwork.backdropHex }}
                className="relative aspect-[16/8.4] w-full shrink-0 overflow-hidden rounded-[10px]"
              >
                <img
                  src={artwork.src}
                  alt={artwork.caption}
                  className="h-full w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-black/[0.04]"
                />
              </div>

              {/* 1. Published Result & S04 Batch Comparison (strictly when published) */}
              {item.result && item.studentPercent !== null && (
                <section
                  aria-label="Published score comparison"
                  className="flex flex-col gap-3.5 rounded-[12px] border border-border bg-surface p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <Award
                        className="size-4 text-brand-600"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <span>Published result</span>
                    </div>
                    <span className="text-[11px] text-text-supporting tabular-nums">
                      Published {formatDate(item.result.publishedAt)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-[10px] border border-border-subtle bg-surface-subtle p-3.5 tabular-nums">
                    <div>
                      <p className="text-[11px] text-text-supporting">
                        Your score
                      </p>
                      <p className="mt-1 text-[20px] leading-6 font-bold tracking-[-0.02em] text-ink">
                        {item.result.scoreObtained}
                        <span className="text-sm font-medium text-text-supporting">
                          /{item.result.maxScore}
                        </span>
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-brand-700">
                          {formatPercent(item.studentPercent, 1)}
                        </span>
                        {item.deltaVsBatchPp !== null && (
                          <DeltaChip
                            label={`${formatPercentagePoints(item.deltaVsBatchPp, 1)} vs avg`}
                            tone={
                              item.deltaVsBatchPp > 0
                                ? "positive"
                                : item.deltaVsBatchPp < 0
                                  ? "negative"
                                  : "neutral"
                            }
                            direction={
                              item.deltaVsBatchPp > 0
                                ? "up"
                                : item.deltaVsBatchPp < 0
                                  ? "down"
                                  : "flat"
                            }
                          />
                        )}
                      </div>
                    </div>

                    <div className="border-l border-border-subtle pl-3">
                      <p className="text-[11px] text-text-supporting">
                        Section S04 average
                      </p>
                      <p className="mt-1 text-[20px] leading-6 font-bold tracking-[-0.02em] text-text-primary">
                        {formatPercent(item.result.batchAveragePercent, 1)}
                      </p>
                      <p className="mt-1.5 text-xs text-text-supporting">
                        {item.result.batchAverageScore}/{item.result.maxScore} ·{" "}
                        {item.result.cohortSize} students
                      </p>
                    </div>
                  </div>

                  {/* Solid Comparison Tracks (Zero Gradients) */}
                  <div className="flex flex-col gap-2 text-xs tabular-nums">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-text-primary">
                          Your score
                        </span>
                        <span className="font-semibold text-ink">
                          {formatPercent(item.studentPercent, 1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-track">
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{
                            width: `${Math.min(100, Math.max(0, item.studentPercent))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="text-text-secondary">
                          S04 batch average
                        </span>
                        <span className="font-medium text-text-secondary">
                          {formatPercent(item.result.batchAveragePercent, 1)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-track">
                        <div
                          className="h-full rounded-full bg-warning-viz"
                          style={{
                            width: `${Math.min(100, Math.max(0, item.result.batchAveragePercent))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <Link
                    to="/performance"
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <span>View full performance trends</span>
                    <ChevronRight
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </section>
              )}

              {/* 2. Assessment Schedule & Specifications */}
              <section
                aria-label="Assessment schedule and specifications"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface-subtle p-4"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <CalendarDays
                    className="size-4 text-brand-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>Schedule & specifications</span>
                </div>

                <dl className="grid grid-cols-1 gap-2.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">External platform</dt>
                    <dd className="font-medium text-ink">
                      {item.assessment.platformName}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Available from</dt>
                    <dd className="font-medium text-ink">
                      {formatDateTime(item.assessment.availableAt)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Deadline</dt>
                    <dd className="font-medium text-ink">
                      {formatDateTime(item.assessment.deadlineAt)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Duration</dt>
                    <dd className="font-medium text-ink">
                      {formatDuration(item.assessment.durationMinutes)}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-b border-border-subtle pb-2">
                    <dt className="text-text-supporting">Maximum marks</dt>
                    <dd className="font-medium text-ink">
                      {item.assessment.maxScore} marks
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-text-supporting">Result status</dt>
                    <dd className="font-medium text-ink">
                      {item.assessment.resultStatus === "published"
                        ? "Published"
                        : "Not published yet"}
                    </dd>
                  </div>
                </dl>

                {item.assessment.isTopicRetest && (
                  <p className="rounded-[8px] border border-brand-200 bg-brand-050 px-3 py-2 text-[11.5px] leading-[17px] text-brand-700">
                    Cumulative revision check — scores on repeated topics
                    contribute to your Knowledge Retention indicator.
                  </p>
                )}
              </section>

              {/* 3. Attempt Instructions & External Action */}
              <section
                aria-label="Attempt instructions"
                className="flex flex-col gap-3 rounded-[12px] border border-border bg-surface p-4"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-ink">
                  <FileText
                    className="size-4 text-brand-600"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span>Attempt instructions</span>
                </div>

                <p className="text-[13px] leading-5 text-text-secondary">
                  {item.assessment.attemptInstructions}
                </p>

                {item.assessment.status === "open" ? (
                  <div className="flex flex-col gap-2.5 pt-1">
                    <ExternalLinkButton
                      href={item.assessment.attemptUrl}
                      label={`Attempt Exam on ${item.assessment.platformName}`}
                      unavailableLabel="Attempt link not yet available"
                      platformName={item.assessment.platformName}
                      variant="default"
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
                        Opens safely in a new tab. Visiting the external link
                        does not mark this assessment as attempted — official
                        status updates once results are verified and published.
                      </span>
                    </div>
                  </div>
                ) : item.assessment.status === "upcoming" ? (
                  <div className="flex items-start gap-2 rounded-[8px] border border-warning-border bg-warning-bg px-3 py-2.5 text-xs leading-[18px] text-warning tabular-nums">
                    <Clock
                      className="mt-0.5 size-3.5 shrink-0"
                      strokeWidth={1.9}
                      aria-hidden="true"
                    />
                    <span>
                      Scheduled to open on{" "}
                      {formatDateTime(item.assessment.availableAt)}. The
                      external Attempt Exam button activates once the window
                      opens.
                    </span>
                  </div>
                ) : (
                  <p className="text-xs leading-[18px] text-text-supporting">
                    {statusMeta.description}
                  </p>
                )}
              </section>

              {/* 4. Linked Syllabus Topic (Continuity with My Roadmap) */}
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
                  {item.topic?.title ?? item.assessment.topicTitle}
                </p>

                {item.topic?.conceptsCovered &&
                  item.topic.conceptsCovered.length > 0 && (
                    <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-[18px] text-text-secondary">
                      {item.topic.conceptsCovered.map((concept) => (
                        <li key={concept}>{concept}</li>
                      ))}
                    </ul>
                  )}

                <Link
                  to={
                    item.topic
                      ? `/roadmap/${item.assessment.phaseId}?scale=weekly&topic=${item.topic.id}`
                      : `/roadmap/${item.assessment.phaseId}`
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
            </div>

            {/* Footer: Previous / Next Assessment Stepper */}
            <SheetFooter className="flex flex-row items-center justify-between gap-2 border-t border-border-subtle bg-surface px-5 py-3.5 sm:px-6">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!prevItem}
                onClick={() => prevItem && onSelectAssessment(prevItem)}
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
                onClick={() => nextItem && onSelectAssessment(nextItem)}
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

import { CalendarDays } from "lucide-react";
import { ASSESSMENT_ARTWORK } from "@/components/assessments/assessment-artwork";
import { AssessmentStatusPill } from "@/components/assessments/AssessmentStatusPill";
import { ExternalLinkButton } from "@/components/shared/ExternalLinkButton";
import { Button } from "@/components/ui/button";
import type { EnrichedAssessment } from "@/lib/assessments";
import {
  formatDate,
  formatDuration,
  formatPercent,
  formatShortDate,
  formatTime12h,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface AssessmentCardProps {
  item: EnrichedAssessment;
  isSelected?: boolean;
  onInspect: (item: EnrichedAssessment) => void;
  className?: string;
}

function buildDateLine(item: EnrichedAssessment): string {
  const { assessment, result } = item;

  switch (assessment.status) {
    case "open": {
      const dueTime = formatTime12h(assessment.deadlineAt.slice(11, 16));
      return `Due ${formatDate(assessment.deadlineAt)}, ${dueTime}`;
    }
    case "upcoming":
      return `Opens ${formatDate(assessment.availableAt)} · Due ${formatShortDate(assessment.deadlineAt)}`;
    case "result_published":
      if (result) {
        return `Published ${formatDate(result.publishedAt)} · S04 avg ${formatPercent(result.batchAveragePercent, 0)}`;
      }
      return `Published · ${formatDate(assessment.deadlineAt)}`;
    case "submitted":
      return `Submitted · Window ends ${formatDate(assessment.deadlineAt)}`;
    case "closed":
      return `Closed on ${formatDate(assessment.deadlineAt)}`;
  }
}

/**
 * Pixel-calibrated S04 Assessment Card following the reference layout:
 * 1. Inset rounded 3D studio illustration frame (p-3.5 outer card, rounded-[10px] inner canvas)
 * 2. Title + crisp rounded-[6px] semantic status badge row
 * 3. Two-part inline metadata line separated by a hairline vertical divider
 * 4. Calendar icon + authoritative date/deadline line (tabular-nums)
 * 5. Full-width bottom action button replacing "View More" with "Attempt Exam" (when open)
 *    or contextual student action ("View Result", "View Instructions", "View Details").
 */
export function AssessmentCard({
  item,
  isSelected = false,
  onInspect,
  className,
}: AssessmentCardProps) {
  const { assessment, result, studentPercent } = item;
  const artwork = ASSESSMENT_ARTWORK[item.illustrationKey];
  const dateLine = buildDateLine(item);

  const isOpen = assessment.status === "open";
  const isPublished = assessment.status === "result_published";
  const isUpcoming = assessment.status === "upcoming";

  return (
    <article
      className={cn(
        "s04-card-interactive flex h-full min-w-0 flex-col p-3.5",
        isSelected && "border-brand-300 ring-1 ring-brand-200",
        className
      )}
    >
      {/* 1. Inset 3D Illustration Banner (clean unobstructed framing like reference) */}
      <button
        type="button"
        onClick={() => onInspect(item)}
        aria-label={`Inspect details for ${assessment.title}`}
        style={{ backgroundColor: artwork.backdropHex }}
        className="group/banner relative block aspect-[16/9.6] w-full shrink-0 overflow-hidden rounded-[10px] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <img
          src={artwork.src}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 ease-[var(--ease-out-snappy)] group-hover/banner:scale-[1.02]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-black/[0.04]"
        />
      </button>

      {/* 2–4. Card Body Metadata Stack */}
      <div className="flex min-w-0 flex-1 flex-col px-1 pt-3.5">
        {/* Title + Right-Aligned Status Pill */}
        <div className="flex min-w-0 items-start justify-between gap-2.5">
          <h3 className="min-w-0 flex-1 text-[15px] leading-[21px] font-semibold tracking-[-0.015em] text-ink">
            <button
              type="button"
              onClick={() => onInspect(item)}
              className="line-clamp-2 text-left transition-colors duration-150 hover:text-brand-700 focus-visible:rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {assessment.title}
            </button>
          </h3>

          <AssessmentStatusPill
            status={assessment.status}
            className="mt-0.5"
          />
        </div>

        {/* Two-Part Metadata Row with Vertical Hairline Divider (Reference Rhythm) */}
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] leading-[18px] text-text-secondary tabular-nums">
          <span className="truncate">
            {item.categoryLabel} · {assessment.platformName}
          </span>
          <span
            aria-hidden="true"
            className="h-3 w-px shrink-0 bg-border-strong"
          />
          {isPublished && result && studentPercent !== null ? (
            <span className="font-semibold text-ink">
              {result.scoreObtained}/{result.maxScore} (
              {formatPercent(studentPercent, 1)})
            </span>
          ) : (
            <span className="truncate">
              {formatDuration(assessment.durationMinutes)} ·{" "}
              {assessment.maxScore} marks
            </span>
          )}
        </div>

        {/* Calendar Icon + Authoritative Date / Deadline Row */}
        <div className="mt-2 flex min-w-0 items-center gap-1.5 text-[12px] leading-[18px] text-text-supporting tabular-nums">
          <CalendarDays
            className="size-3.5 shrink-0 text-icon"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <span
            className={cn(
              "truncate",
              isOpen && "font-medium text-text-secondary"
            )}
          >
            {dateLine}
          </span>
        </div>

        {/* 5. Full-Width Bottom Action Button (Baseline-Aligned Across All Cards) */}
        <div className="mt-auto pt-4">
          {isOpen ? (
            <ExternalLinkButton
              href={assessment.attemptUrl}
              label="Attempt Exam"
              unavailableLabel="Link not yet available"
              platformName={assessment.platformName}
              variant="default"
              size="sm"
              className="h-[38px] w-full rounded-[8px] text-[13px] font-medium"
            />
          ) : isPublished ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onInspect(item)}
              className="h-[38px] w-full rounded-[8px] border-border bg-surface text-[13px] font-medium text-ink hover:border-brand-300 hover:bg-brand-050/40 hover:text-brand-700"
            >
              View Result
            </Button>
          ) : isUpcoming ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onInspect(item)}
              className="h-[38px] w-full rounded-[8px] border-border bg-surface text-[13px] font-medium text-text-primary hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
            >
              View Instructions
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onInspect(item)}
              className="h-[38px] w-full rounded-[8px] border-border bg-surface text-[13px] font-medium text-text-secondary hover:border-border-strong hover:bg-surface-subtle hover:text-ink"
            >
              View Details
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

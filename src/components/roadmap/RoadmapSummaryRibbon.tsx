import { Calendar, CheckCircle2, Clock, Compass, Flag } from "lucide-react";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { ProgressRing } from "@/components/shared/ProgressRing";
import { formatDate, formatShortDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface RoadmapSummaryRibbonProps {
  /** Status label in Zone 1 (e.g., "In progress" or "Upcoming") */
  statusLabel: string;
  statusTone: "active" | "completed" | "pending";
  statusHeading: string;
  statusSubtext: string;
  /** Published syllabus completion percent (strictly null when unconfirmed/empty — never 0%) */
  completionPercent: number | null;
  completedTopics: number;
  totalPublishedTopics: number;
  completionTooltipDefinition: string;
  completionTooltipPeriod: string;
  /** Active / upcoming work summary in Zone 3 */
  activeCount: number | null;
  activeLabel: string;
  activeSubtext: string;
  /** Next milestone flag in Zone 4 */
  nextMilestoneTitle: string;
  nextMilestoneDateIso: string;
  /** Calendar time window in Zone 5 (distinct from syllabus progress) */
  startDateIso: string;
  endDateIso: string;
  windowDurationLabel: string;
  elapsedPercent: number;
  elapsedTooltipPeriod: string;
  className?: string;
}

/**
 * Five-zone summary strip in the Nova metric rhythm, styled with the portal's
 * soft ink, indigo, and whisper borders. Syllabus completion stays separate
 * from elapsed calendar time.
 */
export function RoadmapSummaryRibbon({
  statusLabel,
  statusTone,
  statusHeading,
  statusSubtext,
  completionPercent,
  completedTopics,
  totalPublishedTopics,
  completionTooltipDefinition,
  completionTooltipPeriod,
  activeCount,
  activeLabel,
  activeSubtext,
  nextMilestoneTitle,
  nextMilestoneDateIso,
  startDateIso,
  endDateIso,
  windowDurationLabel,
  elapsedPercent,
  elapsedTooltipPeriod,
  className,
}: RoadmapSummaryRibbonProps) {
  const StatusIcon =
    statusTone === "completed"
      ? CheckCircle2
      : statusTone === "active"
        ? Compass
        : Clock;

  const statusIconClasses =
    statusTone === "completed"
      ? "bg-success-bg text-success"
      : statusTone === "active"
        ? "bg-brand-100 text-brand-700"
        : "bg-surface-muted text-icon";

  const hasProgress = completionPercent !== null && totalPublishedTopics > 0;
  const clampedElapsed = Math.max(0, Math.min(100, elapsedPercent));

  return (
    <section
      aria-label="Roadmap summary metrics"
      className={cn("s04-card min-w-0 overflow-hidden", className)}
    >
      <div className="grid min-w-0 grid-cols-1 divide-y divide-border-subtle sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-[1.2fr_1.05fr_0.85fr_1.1fr_1.35fr] xl:divide-x xl:divide-y-0 xl:divide-border-subtle">
        <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:border-b sm:border-border-subtle xl:border-b-0 xl:px-4">
          <div
            aria-hidden="true"
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              statusIconClasses
            )}
          >
            <StatusIcon className="size-4" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] leading-4 font-medium text-text-supporting">
              {statusLabel}
            </p>
            <p className="mt-0.5 truncate text-[15px] leading-5 font-semibold tracking-[-0.02em] text-ink">
              {statusHeading}
            </p>
            <p className="mt-0.5 truncate text-[11px] leading-4 text-text-secondary tabular-nums">
              {statusSubtext}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-center gap-2.5 px-4 py-3 sm:border-b sm:border-l sm:border-border-subtle xl:border-b-0 xl:border-l-0">
          <div className="relative flex size-10 shrink-0 items-center justify-center">
            <ProgressRing
              percent={hasProgress ? completionPercent : 0}
              size={40}
              strokeWidth={4}
              color={
                hasProgress && completionPercent === 100
                  ? "var(--color-success-viz)"
                  : "var(--color-brand-600)"
              }
              trackColor="var(--color-surface-track)"
            />
            <span className="absolute text-[9px] font-bold text-ink tabular-nums">
              {hasProgress ? `${completionPercent}%` : "—"}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="truncate text-[11px] leading-4 font-medium text-text-supporting">
                Topics covered
              </p>
              <MetricInfoTooltip
                label="Published syllabus completion"
                definition={completionTooltipDefinition}
                periodLabel={completionTooltipPeriod}
              />
            </div>
            <p className="mt-0.5 truncate text-[14px] leading-5 font-semibold text-ink tabular-nums">
              {hasProgress
                ? `${completedTopics} of ${totalPublishedTopics} completed`
                : "Not available yet"}
            </p>
            <p className="truncate text-[11px] leading-4 text-text-secondary">
              {hasProgress ? "Published topics" : "Syllabus pending release"}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center px-4 py-3 sm:border-b sm:border-border-subtle xl:border-b-0">
          <p className="truncate text-[11px] leading-4 font-medium text-text-supporting">
            {activeLabel}
          </p>
          <p className="mt-0.5 text-[20px] leading-6 font-semibold tracking-[-0.03em] text-ink tabular-nums">
            {activeCount !== null ? activeCount : "—"}
          </p>
          <p className="truncate text-[11px] leading-4 text-text-secondary tabular-nums">
            {activeSubtext}
          </p>
        </div>

        <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:border-l sm:border-border-subtle xl:border-l-0">
          <div
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700"
          >
            <Flag className="size-4" strokeWidth={1.8} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] leading-4 font-medium text-text-supporting">
              Next milestone
            </p>
            <p className="mt-0.5 truncate text-[13px] leading-5 font-semibold tracking-[-0.015em] text-ink">
              {nextMilestoneTitle}
            </p>
            <p className="mt-0.5 truncate text-[11px] leading-4 text-text-secondary tabular-nums">
              {formatDate(nextMilestoneDateIso)}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center gap-2 px-4 py-3 sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-semibold text-ink tabular-nums">
              <Calendar
                className="size-3.5 shrink-0 text-icon"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              <span className="truncate">
                {formatShortDate(startDateIso)} – {formatDate(endDateIso)}
              </span>
            </div>
            <MetricInfoTooltip
              label="Calendar time elapsed"
              definition="Elapsed calendar days inside this scheduled window. Tracked independently from completed syllabus topics."
              periodLabel={elapsedTooltipPeriod}
            />
          </div>

          <div
            role="progressbar"
            aria-label="Calendar time elapsed"
            aria-valuenow={clampedElapsed}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-full overflow-hidden rounded-full bg-surface-track"
          >
            <div
              className="h-full rounded-full bg-ink transition-[width] duration-300 ease-[var(--ease-out-snappy)]"
              style={{ width: `${clampedElapsed}%` }}
            />
          </div>

          <p className="truncate text-[11px] leading-4 text-text-supporting tabular-nums">
            {windowDurationLabel} · {clampedElapsed}% elapsed
          </p>
        </div>
      </div>
    </section>
  );
}

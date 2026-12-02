import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Map } from "lucide-react";
import { usePortalData } from "@/app/portal-context";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { TickBar, type TickBarItem } from "@/components/shared/TickBar";
import { Button } from "@/components/ui/button";
import { formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { TopicStatus } from "@/types/dashboard";

export interface RoadmapProgressProps {
  className?: string;
}

interface StatusRowSpec {
  key: TopicStatus;
  label: string;
  color: string;
}

const STATUS_ROWS: readonly StatusRowSpec[] = [
  { key: "completed", label: "Completed", color: "var(--color-brand-600)" },
  { key: "in_progress", label: "In progress", color: "var(--color-chart-batch)" },
  { key: "upcoming", label: "Upcoming", color: "var(--color-chart-upcoming)" },
  { key: "not_started", label: "Not started", color: "#EEF0F4" },
] as const;

const STATUS_ORDER: Record<TopicStatus, number> = {
  completed: 0,
  in_progress: 1,
  upcoming: 2,
  not_started: 3,
};

const STATUS_COLOR_MAP: Record<TopicStatus, string> = {
  completed: "var(--color-brand-600)",
  in_progress: "var(--color-chart-batch)",
  upcoming: "var(--color-chart-upcoming)",
  not_started: "#EEF0F4",
};

/**
 * Reference 2 "Students Progress" tick-bar distribution (Row 5 Right · 5 cols).
 * - One crisp vertical tick per real published syllabus topic.
 * - Four clean legend rows with counts and right-aligned percentages.
 * - Unreleased Months 2–4 scope note moved cleanly into the info tooltip.
 */
export function RoadmapProgress({ className }: RoadmapProgressProps) {
  const { dataset, metrics } = usePortalData();
  const { roadmap, visibility } = metrics;

  const unreleasedPhases = dataset.phases.filter((p) => !p.syllabusConfirmed);

  const publishedTopics = useMemo(
    () =>
      dataset.topics
        .filter((t) => t.published)
        .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]),
    [dataset.topics]
  );

  const tickItems = useMemo<TickBarItem[]>(
    () =>
      publishedTopics.map((topic) => ({
        key: topic.id,
        label: `${topic.title} (${topic.status.replace("_", " ")})`,
        color: STATUS_COLOR_MAP[topic.status],
      })),
    [publishedTopics]
  );

  const distributionRows = STATUS_ROWS.map((row) => {
    switch (row.key) {
      case "completed":
        return {
          ...row,
          count: roadmap.completed,
          percent: roadmap.completedPercent ?? 0,
        };
      case "in_progress":
        return {
          ...row,
          count: roadmap.inProgress,
          percent: roadmap.inProgressPercent ?? 0,
        };
      case "upcoming":
        return {
          ...row,
          count: roadmap.upcoming,
          percent: roadmap.upcomingPercent ?? 0,
        };
      case "not_started":
        return {
          ...row,
          count: roadmap.notStarted,
          percent: roadmap.notStartedPercent ?? 0,
        };
    }
  });

  const tooltipScopeDefinition =
    unreleasedPhases.length > 0
      ? `Calculated strictly from published syllabus topics in scope (independent of calendar time). Months 2–4 (${unreleasedPhases.map((p) => p.title).join(", ")}) topics appear when released.`
      : "Calculated strictly from published syllabus topics currently in scope, independent of elapsed four-month calendar time.";

  return (
    <section
      id="roadmap-progress"
      aria-labelledby="roadmap-progress-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-1.5">
          <h2
            id="roadmap-progress-heading"
            className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
          >
            Course progress
          </h2>
          <MetricInfoTooltip
            label="Published syllabus progress"
            definition={tooltipScopeDefinition}
            periodLabel={
              roadmap.totalPublished > 0
                ? `${roadmap.totalPublished} published topics`
                : "Awaiting syllabus release"
            }
          />
        </div>
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col justify-between px-5 pt-1 pb-5 sm:px-6">
        {!visibility.hasPublishedTopics || roadmap.totalPublished === 0 ? (
          <EmptyStateCard
            variant="inset"
            icon={Map}
            title="Detailed roadmap not yet published"
            description="Detailed topics for Aptitude and Programming Phases 1–3 will appear here when released."
            className="my-auto min-h-[190px]"
          />
        ) : (
          <div className="flex flex-col gap-5">
            {/* Reference 2 Headline Count + Real-Topic TickBar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
                <span className="type-kpi">
                  {roadmap.completed}/{roadmap.totalPublished}
                </span>
                <span className="text-xs font-medium text-text-supporting">
                  topics
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <TickBar
                  items={tickItems}
                  ariaLabel={`Published syllabus distribution: ${distributionRows
                    .map(
                      (r) =>
                        `${r.label} ${r.count} topics (${formatPercent(r.percent, 0)})`
                    )
                    .join(", ")}.`}
                />
              </div>
            </div>

            {/* Clean 4-Row Status Strips (Calibrated to Reference Learning Content Breakdown) */}
            <ul
              aria-label="Course progress status breakdown"
              className="flex flex-col gap-1.5"
            >
              {distributionRows.map((row) => (
                <li
                  key={row.key}
                  className="flex h-9 items-center justify-between gap-3 rounded-[8px] bg-surface-subtle px-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span className="truncate text-[13px] font-medium text-text-primary">
                      {row.label}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 tabular-nums">
                    <span className="text-xs text-text-supporting">
                      {row.count} {row.count === 1 ? "topic" : "topics"}
                    </span>
                    <span className="w-10 text-right text-[13px] font-semibold text-ink">
                      {formatPercent(row.percent, 0)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Clean Pure-White Hairline Footer: Tactile Outline Button + Concise Scope Label */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border-subtle bg-surface px-5 py-3 sm:px-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/roadmap">View roadmap</Link>
        </Button>
        <span className="truncate text-xs text-text-supporting">
          {unreleasedPhases.length > 0
            ? "Month 1 topics in scope"
            : "All published topics"}
        </span>
      </div>
    </section>
  );
}

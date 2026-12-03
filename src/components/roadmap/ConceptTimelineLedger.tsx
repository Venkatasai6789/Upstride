import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Clock,
} from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { SegmentedControl } from "@/components/shared/SegmentedControl";
import { StatusBadge, type StatusTone } from "@/components/shared/StatusBadge";
import { formatDate, formatShortDate } from "@/lib/formatters";
import { normalizeScorePercent } from "@/lib/metrics";
import { paginateItems } from "@/lib/attendance";
import { RoadmapPagination } from "./RoadmapPagination";
import type { RoadmapLedgerFilter } from "@/lib/roadmap";
import { cn } from "@/lib/utils";
import type {
  DashboardDataset,
  ProgrammePhaseId,
  RoadmapTopic,
  TopicStatus,
} from "@/types/dashboard";

export interface ConceptTimelineLedgerProps {
  dataset: DashboardDataset;
  phaseId?: ProgrammePhaseId;
  statusFilter: RoadmapLedgerFilter;
  onStatusFilterChange: (next: RoadmapLedgerFilter) => void;
  selectedTopicId: string | null;
  onSelectTopic: (topicId: string) => void;
  className?: string;
}

const FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "in_progress", label: "Active" },
  { value: "upcoming", label: "Next" },
  { value: "completed", label: "Covered" },
] as const;

function getTopicStatusDisplay(status: TopicStatus): {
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

interface LedgerGroup {
  key: string;
  title: string;
  topics: RoadmapTopic[];
}

/**
 * Filterable Concept Timeline Ledger (Bottom Left · 7 cols).
 * Clearly separates Active Now, Next Days, and Previously Covered concepts
 * using S04 v4's calm subtle strip row grammar.
 */
export function ConceptTimelineLedger({
  dataset,
  phaseId,
  statusFilter,
  onStatusFilterChange,
  selectedTopicId,
  onSelectTopic,
  className,
}: ConceptTimelineLedgerProps) {
  const [requestedPage, setRequestedPage] = useState(1);
  const publishedTopics = useMemo(
    () =>
      dataset.topics
        .filter((t) => t.published && (!phaseId || t.phaseId === phaseId))
        .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate)),
    [dataset.topics, phaseId]
  );

  const resultByAssessmentId = useMemo(
    () => new Map(dataset.publishedResults.map((r) => [r.assessmentId, r])),
    [dataset.publishedResults]
  );

  const counts = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let upcoming = 0;
    for (const t of publishedTopics) {
      if (t.status === "completed") completed += 1;
      else if (t.status === "in_progress") inProgress += 1;
      else upcoming += 1;
    }
    return {
      total: publishedTopics.length,
      completed,
      inProgress,
      upcoming,
    };
  }, [publishedTopics]);

  const groups = useMemo<LedgerGroup[]>(() => {
    if (statusFilter === "completed") {
      return [
        {
          key: "completed",
          title: "Previously covered",
          topics: publishedTopics.filter((t) => t.status === "completed"),
        },
      ];
    }
    if (statusFilter === "in_progress") {
      return [
        {
          key: "in_progress",
          title: "Active now",
          topics: publishedTopics.filter((t) => t.status === "in_progress"),
        },
      ];
    }
    if (statusFilter === "upcoming") {
      return [
        {
          key: "upcoming",
          title: "Next days",
          topics: publishedTopics.filter(
            (t) => t.status === "upcoming" || t.status === "not_started"
          ),
        },
      ];
    }

    const active = publishedTopics.filter((t) => t.status === "in_progress");
    const next = publishedTopics.filter(
      (t) => t.status === "upcoming" || t.status === "not_started"
    );
    const covered = publishedTopics.filter((t) => t.status === "completed");

    return [
      { key: "active", title: "Active now", topics: active },
      { key: "next", title: "Next days", topics: next },
      { key: "covered", title: "Previously covered", topics: covered },
    ].filter((g) => g.topics.length > 0);
  }, [publishedTopics, statusFilter]);

  const totalVisible = groups.reduce((acc, g) => acc + g.topics.length, 0);
  const pagination = useMemo(
    () => paginateItems(groups.flatMap((group) => group.topics), requestedPage, 6),
    [groups, requestedPage]
  );
  const visibleTopicIds = new Set(pagination.pageItems.map((topic) => topic.id));
  const visibleGroups = groups.map((group) => ({
    ...group,
    topics: group.topics.filter((topic) => visibleTopicIds.has(topic.id)),
  })).filter((group) => group.topics.length > 0);

  return (
    <section
      id="concept-timeline-ledger"
      aria-labelledby="concept-ledger-heading"
      className={cn("s04-card flex h-full min-w-0 flex-col overflow-hidden", className)}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 pb-3 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <h2
            id="concept-ledger-heading"
            className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink text-balance"
          >
            Concept syllabus
          </h2>
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
            {counts.total > 0
              ? `${counts.total} published · ${counts.completed} covered · ${counts.inProgress} active · ${counts.upcoming} next`
              : "No published concepts in scope yet"}
          </p>
        </div>

        {counts.total > 0 && (
          <SegmentedControl
            value={statusFilter}
            onValueChange={onStatusFilterChange}
            options={FILTER_OPTIONS}
            ariaLabel="Filter concept syllabus by status"
            size="sm"
          />
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {totalVisible} concepts
      </p>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col px-5 pt-1 pb-3 sm:px-6">
        {counts.total === 0 ? (
          <EmptyStateCard
            variant="inset"
            icon={BookOpen}
            title="Concept syllabus not yet published"
            description="Detailed topics, planned dates, and completed milestones will appear here once released for this phase."
            className="my-auto min-h-[220px]"
          />
        ) : totalVisible === 0 ? (
          <EmptyStateCard
            variant="inset"
            icon={BookOpen}
            title="No concepts match this filter"
            description="Switch back to All to inspect every covered, active, and upcoming concept in this roadmap."
            className="my-auto min-h-[200px]"
          />
        ) : (
          <div className="flex flex-col gap-4">
            {visibleGroups.map((group) => (
              <div key={group.key} className="flex min-w-0 flex-col gap-2">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="text-xs font-semibold text-text-secondary">
                    {group.title}
                  </h3>
                  <span className="text-[11.5px] font-medium text-text-supporting tabular-nums">
                    {group.topics.length}{" "}
                    {group.topics.length === 1 ? "concept" : "concepts"}
                  </span>
                </div>

                <ul className="m-0 flex list-none flex-col p-0">
                  {group.topics.map((topic) => {
                    const statusMeta = getTopicStatusDisplay(topic.status);
                    const isSelected = selectedTopicId === topic.id;
                    const result = topic.linkedAssessmentId
                      ? resultByAssessmentId.get(topic.linkedAssessmentId)
                      : undefined;
                    const scorePct = result
                      ? Math.round(
                          normalizeScorePercent(
                            result.scoreObtained,
                            result.maxScore
                          )
                        )
                      : null;

                    return (
                      <li key={topic.id} className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          aria-pressed={isSelected}
                          aria-label={`${topic.title}, ${topic.moduleTitle}, ${statusMeta.label}, planned ${formatDate(topic.plannedDate)}. Inspect concept details.`}
                          className={cn(
                            "group flex w-full min-w-0 items-center justify-between gap-3 border-b border-border-subtle px-2 py-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                            isSelected
                              ? "bg-brand-050/50"
                              : "bg-surface hover:bg-surface-subtle"
                          )}
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span
                              aria-hidden="true"
                              className="mt-0.5 shrink-0"
                            >
                              {topic.status === "completed" ? (
                                <CheckCircle2
                                  className="size-4 text-success-viz"
                                  strokeWidth={2}
                                />
                              ) : topic.status === "in_progress" ? (
                                <CircleDot
                                  className="size-4 text-brand-600"
                                  strokeWidth={2}
                                />
                              ) : (
                                <Clock
                                  className="size-4 text-icon"
                                  strokeWidth={1.8}
                                />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13.5px] leading-5 font-semibold text-ink transition-colors duration-150 group-hover:text-brand-700">
                                {topic.title}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-text-supporting tabular-nums">
                                {topic.moduleTitle} ·{" "}
                                {topic.completedDate
                                  ? `Covered ${formatShortDate(topic.completedDate)}`
                                  : `Planned ${formatShortDate(topic.plannedDate)}`}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {scorePct !== null && (
                              <span className="hidden rounded-full border border-success-border bg-success-bg px-2 py-0.5 text-[11px] font-semibold text-success tabular-nums sm:inline-flex">
                                {scorePct}%
                              </span>
                            )}
                            <StatusBadge
                              tone={statusMeta.tone}
                              label={statusMeta.label}
                              showDot={topic.status === "in_progress"}
                              className="hidden sm:inline-flex"
                            />
                            <ChevronRight
                              className="size-4 shrink-0 text-text-muted transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <RoadmapPagination pagination={pagination} onPageChange={setRequestedPage} label="concepts" />
    </section>
  );
}

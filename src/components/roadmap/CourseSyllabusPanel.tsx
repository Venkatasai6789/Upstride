import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
} from "lucide-react";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { StatusBadge, type StatusTone } from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatDate, formatShortDate } from "@/lib/formatters";
import { buildCourseModules } from "@/lib/roadmap";
import type {
  DashboardDataset,
  ProgrammePhase,
  TopicStatus,
} from "@/types/dashboard";

export interface CourseSyllabusPanelProps {
  dataset: DashboardDataset;
  phase: ProgrammePhase;
  onSelectTopic?: (topicId: string) => void;
}

function getTopicStatusBadge(status: TopicStatus): {
  label: string;
  tone: StatusTone;
} {
  switch (status) {
    case "completed":
      return { label: "Covered", tone: "success" };
    case "in_progress":
      return { label: "In progress", tone: "info" };
    case "upcoming":
    case "not_started":
    default:
      return { label: "Upcoming", tone: "neutral" };
  }
}

/**
 * Module-wise Syllabus carousel for Course pages (`/roadmap/:courseId`).
 * Displays module cards in a controlled `<` / `>` carousel without a horizontal
 * scrollbar, plus a syllabus download action.
 */
export function CourseSyllabusPanel({
  dataset,
  phase,
  onSelectTopic,
}: CourseSyllabusPanelProps) {
  const [isTwoUp, setIsTwoUp] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(min-width: 768px)").matches
      : true
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => setIsTwoUp(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const modules = useMemo(
    () =>
      phase.syllabusConfirmed
        ? buildCourseModules(phase, dataset.topics)
        : [],
    [phase, dataset.topics]
  );

  const [carouselState, setCarouselState] = useState<{
    phaseId: string;
    startIndex: number;
  }>({ phaseId: phase.id, startIndex: 0 });

  const visibleCount = isTwoUp ? 2 : 1;
  const maxStartIndex = Math.max(0, modules.length - visibleCount);
  const rawStart =
    carouselState.phaseId === phase.id ? carouselState.startIndex : 0;
  const startIndex = Math.min(rawStart, maxStartIndex);

  const visibleModules = modules.slice(startIndex, startIndex + visibleCount);

  const totalTopics = modules.reduce((sum, m) => sum + m.topics.length, 0);
  const coveredTopics = modules.reduce((sum, m) => sum + m.completedCount, 0);
  const hasContent = phase.syllabusConfirmed && modules.length > 0;

  function handleStep(delta: -1 | 1) {
    setCarouselState({
      phaseId: phase.id,
      startIndex: Math.max(0, Math.min(maxStartIndex, startIndex + delta)),
    });
  }

  function handleDownloadSyllabus() {
    const lines: string[] = [
      `# ${phase.title} Syllabus`,
      `${formatDate(phase.startDate)} – ${formatDate(phase.endDate)}`,
      "",
    ];

    modules.forEach((mod, idx) => {
      lines.push(
        `## Module ${idx + 1}: ${mod.title} (${mod.completedCount}/${mod.topics.length} covered)`
      );
      for (const topic of mod.topics) {
        const statusLabel = getTopicStatusBadge(topic.status).label;
        lines.push(
          `- **${topic.title}** (${formatShortDate(topic.plannedDate)} · ${statusLabel})`
        );
        if (topic.conceptsCovered?.length) {
          for (const subtopic of topic.conceptsCovered) {
            lines.push(`  - ${subtopic}`);
          }
        }
      }
      lines.push("");
    });

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${phase.title.toLowerCase().replace(/\s+/g, "-")}-syllabus.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section
      id="course-syllabus-panel"
      aria-labelledby="course-syllabus-heading"
      className="s04-card flex min-w-0 flex-col overflow-hidden"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-5 py-4.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-brand-050 text-brand-700"
          >
            <BookOpen className="size-[18px]" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h2
              id="course-syllabus-heading"
              className="truncate text-[17px] leading-6 font-semibold tracking-[-0.01em] text-ink"
            >
              {`${phase.title} Syllabus`}
            </h2>
            <p className="mt-0.5 truncate text-[13px] leading-5 text-text-supporting tabular-nums">
              {hasContent
                ? `${modules.length} modules · ${coveredTopics} of ${totalTopics} covered`
                : "Syllabus pending release"}
            </p>
          </div>
        </div>

        {hasContent && (
          <div className="flex flex-wrap items-center gap-2.5">
            {modules.length > visibleCount && (
              <span className="text-xs text-text-supporting tabular-nums">
                {startIndex + 1}–
                {Math.min(startIndex + visibleCount, modules.length)} of{" "}
                {modules.length}
              </span>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadSyllabus}
              className="h-8 rounded-[8px] border-border bg-surface px-2.5 text-xs font-medium text-ink hover:bg-surface-subtle"
            >
              <Download className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              <span>Download syllabus</span>
            </Button>
          </div>
        )}
      </header>

      {!hasContent ? (
        <div className="p-4 sm:p-5">
          <EmptyStateCard
            variant="inset"
            icon={BookOpen}
            title={`Syllabus for ${phase.title} is not published yet`}
            description="Confirmed modules, topic breakdowns, and subtopics will appear here once released."
            className="min-h-[130px]"
          />
        </div>
      ) : (
        <div className="flex items-center gap-2.5 px-3 py-5 sm:gap-3 sm:px-4">
          {modules.length > visibleCount && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Previous module"
              disabled={startIndex <= 0}
              onClick={() => handleStep(-1)}
              className="size-9 shrink-0 rounded-full border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-ink disabled:opacity-35"
            >
              <ChevronLeft className="size-4" strokeWidth={1.9} />
            </Button>
          )}

          <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 md:grid-cols-2">
          {visibleModules.map((mod, offset) => {
            const moduleNumber = startIndex + offset + 1;
            return (
              <div
                key={mod.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-[12px] border border-border bg-surface-subtle/50"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface px-4.5 py-3.5">
                  <div className="min-w-0">
                    <p className="text-[11.5px] font-medium text-text-supporting tabular-nums">
                      Module {moduleNumber} of {modules.length}
                    </p>
                    <h3 className="truncate text-[15px] font-semibold text-ink">
                      {mod.title}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-[11.5px] font-medium text-text-secondary tabular-nums">
                    {mod.completedCount}/{mod.topics.length} covered
                  </span>
                </div>

                <ul className="m-0 flex flex-1 list-none flex-col divide-y divide-border-subtle p-0">
                  {mod.topics.map((topic) => {
                    const statusBadge = getTopicStatusBadge(topic.status);
                    return (
                      <li key={topic.id}>
                        <button
                          type="button"
                          onClick={() => onSelectTopic?.(topic.id)}
                          className="group flex w-full items-start justify-between gap-3 px-4.5 py-3.5 text-left transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-600"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[14px] leading-5 font-semibold text-ink group-hover:text-brand-700">
                                {topic.title}
                              </span>
                              <StatusBadge
                                tone={statusBadge.tone}
                                label={statusBadge.label}
                                className="h-5 px-2 text-[11px]"
                              />
                            </div>

                            {topic.conceptsCovered &&
                              topic.conceptsCovered.length > 0 && (
                                <ul className="mt-1.5 flex list-none flex-col gap-1 p-0">
                                  {topic.conceptsCovered.map((concept) => (
                                    <li
                                      key={concept}
                                      className="flex items-start gap-1.5 text-[12.5px] leading-[18px] text-text-secondary"
                                    >
                                      <span
                                        aria-hidden="true"
                                        className="mt-[6px] size-1 shrink-0 rounded-full bg-border-strong"
                                      />
                                      <span>{concept}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                            <span className="text-[11px] text-text-supporting tabular-nums">
                              {formatShortDate(topic.plannedDate)}
                            </span>
                            <ChevronRight
                              className="size-3.5 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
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
            );
          })}
          </div>

          {modules.length > visibleCount && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Next module"
              disabled={startIndex >= maxStartIndex}
              onClick={() => handleStep(1)}
              className="size-9 shrink-0 rounded-full border-border bg-surface text-text-secondary hover:bg-surface-subtle hover:text-ink disabled:opacity-35"
            >
              <ChevronRight className="size-4" strokeWidth={1.9} />
            </Button>
          )}
        </div>
      )}
    </section>
  );
}

import { BookOpen, TrendingDown, TrendingUp } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import type { CourseAnalyticsSummary } from "@/lib/roadmap";
import type { ProgrammePhase } from "@/types/dashboard";

export interface CourseAnalyticsGridProps {
  phase: ProgrammePhase;
  analytics: CourseAnalyticsSummary;
  onSelectTopic: (topicId: string) => void;
}

/**
 * Below-the-timeline course insights:
 * 1. Score trend (student vs section average)
 * 2. Strong & weak topics (top 3 and bottom 3)
 */
export function CourseAnalyticsGrid({
  phase,
  analytics,
  onSelectTopic,
}: CourseAnalyticsGridProps) {
  if (!phase.syllabusConfirmed) {
    return (
      <section aria-label="Course analytics" className="s04-card p-5">
        <EmptyStateCard
          variant="inset"
          icon={BookOpen}
          title={`Score insights for ${phase.title} are not available yet`}
          description="Quiz score trends and strong and weak topics will appear here once this phase begins."
          className="min-h-[140px]"
        />
      </section>
    );
  }

  const { scoreTrend, strongTopics, weakTopics } = analytics;

  return (
    <section
      aria-label="Course analytics"
      className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Score Trend Chart */}
      <div className="s04-card flex min-w-0 flex-col overflow-hidden lg:col-span-7">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-[15px] leading-5 font-semibold text-ink">
              Score trend
            </h2>
            <p className="mt-0.5 text-[12px] leading-4 text-text-supporting">
              Your quiz scores over the month against the S04 section average
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full bg-brand-600" />
              <span>You</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full bg-[#E8930C]" />
              <span>Section avg</span>
            </span>
          </div>
        </header>

        <div className="p-4 sm:p-5">
          {scoreTrend.length === 0 ? (
            <EmptyStateCard
              variant="inset"
              icon={TrendingUp}
              title="No published quiz scores yet"
              description="Your score trend against the section average will appear once results are published."
              className="min-h-[180px]"
            />
          ) : (
            <div className="h-[220px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={scoreTrend}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke="var(--color-chart-grid)"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--color-text-supporting)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tickFormatter={(v) => `${v}%`}
                    tick={{ fontSize: 11, fill: "var(--color-text-supporting)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as (typeof scoreTrend)[number];
                      return (
                        <div className="rounded-[10px] border border-border bg-surface px-3 py-2 text-xs shadow-[var(--shadow-popover)]">
                          <p className="font-semibold text-ink">{point.fullTitle}</p>
                          <p className="mt-1 text-text-secondary tabular-nums">
                            You:{" "}
                            <span className="font-semibold text-brand-700">
                              {point.studentPercent}%
                            </span>{" "}
                            ({point.scoreObtained}/{point.maxScore})
                          </p>
                          <p className="text-text-secondary tabular-nums">
                            Section avg:{" "}
                            <span className="font-semibold text-[#B45309]">
                              {point.batchAveragePercent}%
                            </span>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="studentPercent"
                    name="Your score"
                    stroke="#2563EB"
                    strokeWidth={2.2}
                    dot={{ r: 4, fill: "#2563EB", strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="batchAveragePercent"
                    name="Section average"
                    stroke="#E8930C"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    dot={{ r: 3, fill: "#E8930C", strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Strong & Weak Topics */}
      <div className="s04-card flex min-w-0 flex-col overflow-hidden lg:col-span-5">
        <header className="border-b border-border-subtle px-4 py-3 sm:px-5">
          <h2 className="text-[15px] leading-5 font-semibold text-ink">
            Strong &amp; weak topics
          </h2>
          <p className="mt-0.5 text-[12px] leading-4 text-text-supporting">
            Top 3 strongest and bottom 3 topics needing focus
          </p>
        </header>

        <div className="grid flex-1 grid-cols-1 divide-y divide-border-subtle sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          {/* Strongest */}
          <div className="flex min-w-0 flex-col gap-2 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
              <TrendingUp className="size-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Strongest (Top 3)</span>
            </div>
            {strongTopics.length === 0 ? (
              <p className="text-xs text-text-supporting">
                Not enough published scores yet.
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {strongTopics.map((item) => (
                  <li key={item.topic.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTopic(item.topic.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-border-subtle bg-surface-subtle px-2.5 py-2 text-left transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
                    >
                      <span className="min-w-0 truncate text-xs font-medium text-ink">
                        {item.topic.title}
                      </span>
                      <span className="shrink-0 rounded-full bg-success-bg px-2 py-0.5 text-[11px] font-semibold text-success tabular-nums">
                        {item.scorePercent !== null ? `${item.scorePercent}%` : "Attended"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Weakest */}
          <div className="flex min-w-0 flex-col gap-2 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-warning">
              <TrendingDown className="size-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Needs focus (Bottom 3)</span>
            </div>
            {weakTopics.length === 0 ? (
              <p className="text-xs text-text-supporting">
                No low-score or missed topics flagged.
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {weakTopics.map((item) => (
                  <li key={item.topic.id}>
                    <button
                      type="button"
                      onClick={() => onSelectTopic(item.topic.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-border-subtle bg-surface-subtle px-2.5 py-2 text-left transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600"
                    >
                      <span className="min-w-0 truncate text-xs font-medium text-ink">
                        {item.topic.title}
                      </span>
                      <span
                        className={
                          item.attendanceOutcome === "missed"
                            ? "shrink-0 rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-semibold text-danger tabular-nums"
                            : "shrink-0 rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-semibold text-warning tabular-nums"
                        }
                      >
                        {item.scorePercent !== null
                          ? `${item.scorePercent}%`
                          : "Missed"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

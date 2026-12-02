import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart3, ChevronRight } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePortalData } from "@/app/portal-context";
import { DeltaChip } from "@/components/shared/DeltaChip";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import {
  SegmentedControl,
  type SegmentedOption,
} from "@/components/shared/SegmentedControl";
import {
  formatDate,
  formatPercent,
  formatPercentagePoints,
  formatShortDate,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AssessmentTrendPoint } from "@/types/dashboard";

export interface AssessmentPerformanceChartProps {
  className?: string;
}

type TrackFilter = "all" | "aptitude" | "programming";

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface ChartTooltipPayloadItem {
  payload: AssessmentTrendPoint;
}

function AssessmentChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ChartTooltipPayloadItem[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  const deltaPp = round1(point.studentPercent - point.batchAveragePercent);

  return (
    <div className="min-w-[216px] max-w-[264px] rounded-[10px] border border-border bg-surface p-3.5 text-left text-text-primary s04-popover-elevation">
      <p className="text-xs leading-4 font-semibold text-ink">
        {point.assessmentTitle}
      </p>
      <p className="mt-0.5 text-[11px] leading-4 text-text-supporting tabular-nums">
        {formatDate(point.publishedAt)} · {point.cohortSize} students
      </p>

      <div className="mt-2.5 flex flex-col gap-1.5 border-t border-border-subtle pt-2.5 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-text-secondary">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px] bg-chart-student"
            />
            Your score
          </span>
          <span className="font-semibold text-ink">
            {formatPercent(point.studentPercent, 1)}{" "}
            <span className="font-normal text-text-supporting">
              ({point.scoreObtained}/{point.maxScore})
            </span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-2 text-text-secondary">
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px] bg-chart-batch"
            />
            S04 average
          </span>
          <span className="font-semibold text-ink">
            {formatPercent(point.batchAveragePercent, 1)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-1.5 text-[11px]">
          <span className="text-text-supporting">Difference</span>
          <span
            className={cn(
              "font-semibold",
              deltaPp >= 0 ? "text-success" : "text-danger"
            )}
          >
            {formatPercentagePoints(deltaPp, 1)}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Reference 2 "Revenue & Sales" split analytics panel:
 * - Left: smooth monotone lines (Student royal blue vs S04 warm amber),
 *   bidirectional dashed grid, ink dashed vertical cursor, and floating tooltip
 *   opened on the latest assessment by default.
 * - Right: attached 224px stat rail displaying Your average + delta and S04 average.
 * - Accessible sr-only table equivalent (no visible Table toggle).
 */
export function AssessmentPerformanceChart({
  className,
}: AssessmentPerformanceChartProps) {
  const { metrics } = usePortalData();
  const [filter, setFilter] = useState<TrackFilter>("all");
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  const allPoints = metrics.assessments.trendPoints;
  const hasProgramming = metrics.visibility.hasProgrammingAssessments;

  const filterOptions = useMemo<SegmentedOption<TrackFilter>[]>(() => {
    const base: SegmentedOption<TrackFilter>[] = [
      { value: "all", label: "All" },
      { value: "aptitude", label: "Aptitude" },
    ];
    if (hasProgramming) {
      base.push({ value: "programming", label: "Programming" });
    }
    return base;
  }, [hasProgramming]);

  const activeFilter: TrackFilter =
    filter === "programming" && !hasProgramming ? "all" : filter;

  const filteredPoints = useMemo(() => {
    if (activeFilter === "aptitude") {
      return allPoints.filter((p) => p.track === "aptitude");
    }
    if (activeFilter === "programming") {
      return allPoints.filter((p) => p.track === "programming");
    }
    return allPoints;
  }, [allPoints, activeFilter]);

  const summary = useMemo(() => {
    if (filteredPoints.length === 0) {
      return {
        studentAvg: null,
        batchAvg: null,
        deltaPp: null,
        cohortSize: 0,
        dateRange: "No published results",
      };
    }

    const studentAvg = round1(
      filteredPoints.reduce((acc, p) => acc + p.studentPercent, 0) /
        filteredPoints.length
    );
    const batchAvg = round1(
      filteredPoints.reduce((acc, p) => acc + p.batchAveragePercent, 0) /
        filteredPoints.length
    );
    const deltaPp = round1(studentAvg - batchAvg);
    const first = filteredPoints[0].publishedAt;
    const last = filteredPoints[filteredPoints.length - 1].publishedAt;
    const cohortSize = filteredPoints[filteredPoints.length - 1].cohortSize;
    const dateRange =
      filteredPoints.length === 1
        ? formatDate(first)
        : `${formatShortDate(first)} – ${formatDate(last)}`;

    return { studentAvg, batchAvg, deltaPp, cohortSize, dateRange };
  }, [filteredPoints]);

  const singlePoint = filteredPoints.length === 1;

  return (
    <section
      id="assessment-performance"
      aria-labelledby="assessment-performance-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col overflow-hidden",
        className
      )}
    >
      <div className="grid h-full min-w-0 grid-cols-1 md:grid-cols-[minmax(0,1fr)_224px]">
        {/* Left Pane: Title + Segmented Control + Smooth Line Chart */}
        <div className="flex min-w-0 flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2
                  id="assessment-performance-heading"
                  className="text-[16px] leading-6 font-semibold tracking-[-0.01em] text-ink"
                >
                  Assessment performance
                </h2>
                <MetricInfoTooltip
                  label="Normalized assessment comparison"
                  definition="Every published assessment is normalized to 0–100% before plotting so quizzes and tests with different maximum marks remain directly comparable against the Section S04 average."
                  periodLabel={summary.dateRange}
                />
              </div>
              <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
                {filteredPoints.length > 0
                  ? `${summary.dateRange} · ${filteredPoints.length} published`
                  : "Published Section S04 results"}
              </p>
            </div>

            {allPoints.length > 0 && (
              <SegmentedControl
                value={activeFilter}
                onValueChange={setFilter}
                options={filterOptions}
                ariaLabel="Filter assessment performance by track"
                size="sm"
              />
            )}
          </div>

          {filteredPoints.length === 0 ? (
            <EmptyStateCard
              variant="inset"
              icon={BarChart3}
              title="Your results will appear here after they are published."
              description="Once trainers publish official marks, your normalized score and the Section S04 batch average will be plotted here."
              className="mt-5 min-h-[248px]"
            />
          ) : (
            <div className="mt-5 flex min-w-0 flex-1 flex-col">
              <div className="min-h-[280px] w-full min-w-0 flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={filteredPoints}
                    margin={{ top: 18, right: 38, left: -2, bottom: 4 }}
                  >
                    <CartesianGrid
                      stroke="#F0F2F6"
                      strokeDasharray="3 4"
                      vertical={true}
                      horizontal={true}
                    />
                    <XAxis
                      dataKey="shortLabel"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#646D7E", fontSize: 12, fontWeight: 500 }}
                      padding={{ left: 20, right: 24 }}
                      interval="preserveStartEnd"
                      tickMargin={10}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#646D7E", fontSize: 12, fontWeight: 500 }}
                      tickFormatter={(v: number) => `${v}%`}
                      width={44}
                    />
                    <RechartsTooltip
                      defaultIndex={filteredPoints.length - 1}
                      content={<AssessmentChartTooltip />}
                      cursor={{
                        stroke: "#9BA3B2",
                        strokeWidth: 1.25,
                        strokeDasharray: "3 3",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="batchAveragePercent"
                      name="S04 average"
                      stroke="#F5B427"
                      strokeWidth={2.2}
                      dot={
                        singlePoint
                          ? {
                              r: 4.5,
                              fill: "#FFFFFF",
                              stroke: "#F5B427",
                              strokeWidth: 2.5,
                            }
                          : false
                      }
                      activeDot={{
                        r: 5,
                        fill: "#FFFFFF",
                        stroke: "#F5B427",
                        strokeWidth: 2.5,
                      }}
                      isAnimationActive={!reducedMotion}
                      animationDuration={600}
                    />
                    <Line
                      type="monotone"
                      dataKey="studentPercent"
                      name="Your score"
                      stroke="#5B50E5"
                      strokeWidth={2.5}
                      dot={
                        singlePoint
                          ? {
                              r: 5,
                              fill: "#FFFFFF",
                              stroke: "#5B50E5",
                              strokeWidth: 2.5,
                            }
                          : false
                      }
                      activeDot={{
                        r: 5.5,
                        fill: "#FFFFFF",
                        stroke: "#5B50E5",
                        strokeWidth: 2.5,
                      }}
                      isAnimationActive={!reducedMotion}
                      animationDuration={600}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Screen-reader table equivalent (replaces visible Table toggle) */}
              <div className="sr-only">
                <table>
                  <caption>
                    Assessment performance versus Section S04 average
                  </caption>
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Published date</th>
                      <th>Your score</th>
                      <th>S04 average</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPoints.map((p) => (
                      <tr key={`sr-${p.assessmentId}`}>
                        <td>{p.assessmentTitle}</td>
                        <td>{formatDate(p.publishedAt)}</td>
                        <td>
                          {formatPercent(p.studentPercent, 1)} ({p.scoreObtained}
                          /{p.maxScore})
                        </td>
                        <td>{formatPercent(p.batchAveragePercent, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right Attached Stat Rail (Reference 2 split panel; 2-up row below chart on < md) */}
        <div className="flex min-w-0 flex-col border-t border-border-subtle md:border-t-0 md:border-l">
          <div className="grid flex-1 grid-cols-2 divide-x divide-border-subtle md:grid-cols-1 md:divide-x-0 md:divide-y">
            {/* Stat 1: Your average */}
            <div className="flex flex-col justify-center p-5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-[3px] bg-chart-student"
                />
                <span className="text-xs font-medium text-text-secondary">
                  Your average
                </span>
              </div>

              <p className="mt-2.5 text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink tabular-nums sm:text-[32px] sm:leading-[38px]">
                {summary.studentAvg !== null
                  ? formatPercent(summary.studentAvg, 1)
                  : "—"}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {summary.deltaPp !== null ? (
                  <>
                    <DeltaChip
                      label={formatPercentagePoints(summary.deltaPp, 1)}
                      tone={summary.deltaPp >= 0 ? "positive" : "negative"}
                      direction={
                        summary.deltaPp > 0
                          ? "up"
                          : summary.deltaPp < 0
                            ? "down"
                            : "flat"
                      }
                    />
                    <span className="text-xs text-text-supporting">vs S04</span>
                  </>
                ) : (
                  <span className="text-xs text-text-supporting">
                    Not available yet
                  </span>
                )}
              </div>
            </div>

            {/* Stat 2: S04 average */}
            <div className="flex flex-col justify-center p-5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-[3px] bg-chart-batch"
                />
                <span className="text-xs font-medium text-text-secondary">
                  S04 average
                </span>
              </div>

              <p className="mt-2.5 text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-ink tabular-nums sm:text-[32px] sm:leading-[38px]">
                {summary.batchAvg !== null
                  ? formatPercent(summary.batchAvg, 1)
                  : "—"}
              </p>

              <p className="mt-2 text-xs leading-[18px] text-text-supporting tabular-nums">
                {filteredPoints.length > 0
                  ? `${summary.cohortSize} students · ${filteredPoints.length} ${filteredPoints.length === 1 ? "test" : "tests"}`
                  : "Awaiting results"}
              </p>
            </div>
          </div>

          <Link
            to="/performance"
            className="group flex h-[44px] shrink-0 items-center justify-between border-t border-border-subtle bg-surface px-5 text-[13px] font-medium text-text-primary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600"
          >
            <span>Full performance</span>
            <ChevronRight
              className="size-4 shrink-0 text-icon transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-brand-600"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}

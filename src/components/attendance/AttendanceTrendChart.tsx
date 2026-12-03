import { useId, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarRange, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ATTENDANCE_TARGET_PERCENT,
  type CumulativeTrendPoint,
  type WeeklyBarPoint,
} from "@/lib/attendance";
import { formatPercent, formatPercentagePoints } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export interface AttendanceTrendChartProps {
  cumulativeTrend: readonly CumulativeTrendPoint[];
  weeklyBars: readonly WeeklyBarPoint[];
  deltaVsTargetPp: number | null;
  className?: string;
}

type TrendSeriesMode = "cumulative" | "weekly";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface UnifiedTrendDatum {
  label: string;
  ratePercent: number;
  title: string;
  subtitle: string;
  detailLine: string;
  status?: "present" | "late" | "absent";
  deltaVsTargetPp: number;
}

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: UnifiedTrendDatum }[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="min-w-[214px] max-w-[260px] rounded-[11px] border border-border bg-surface p-3.5 text-left text-text-primary s04-popover-elevation">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs leading-4 font-semibold text-ink">{point.title}</p>
        {point.status && (
          <StatusBadge
            tone={
              point.status === "present"
                ? "success"
                : point.status === "late"
                  ? "warning"
                  : "danger"
            }
            label={
              point.status === "present"
                ? "Present"
                : point.status === "late"
                  ? "Late"
                  : "Absent"
            }
            className="h-5 shrink-0 px-2 text-[10.5px]"
          />
        )}
      </div>
      <p className="mt-0.5 text-[11px] leading-4 text-text-supporting tabular-nums">
        {point.subtitle}
      </p>

      <div className="mt-2.5 flex flex-col gap-1.5 border-t border-border-subtle pt-2.5 text-xs tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-text-secondary">
            <span
              aria-hidden="true"
              className="size-2 rounded-full bg-[#1DB57C]"
            />
            Attendance rate
          </span>
          <span className="font-semibold text-ink">
            {formatPercent(point.ratePercent, 1)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 text-[11px]">
          <span className="text-text-supporting">vs 75% target</span>
          <span
            className={cn(
              "font-semibold",
              point.deltaVsTargetPp >= 0 ? "text-success" : "text-danger"
            )}
          >
            {formatPercentagePoints(point.deltaVsTargetPp, 1)}
          </span>
        </div>
        <p className="border-t border-border-subtle pt-1.5 text-[11px] text-text-supporting">
          {point.detailLine}
        </p>
      </div>
    </div>
  );
}

/**
 * SkillHub Top-Right "Student Engagement Trend" translated to S04 Attendance:
 * Airy gallery-white canvas, silky botanical emerald curve with feathery glow wash,
 * crisp endpoint halo dot, and SkillHub's signature floating white insight callout.
 */
export function AttendanceTrendChart({
  cumulativeTrend,
  weeklyBars,
  deltaVsTargetPp,
  className,
}: AttendanceTrendChartProps) {
  const uid = useId().replace(/:/g, "");
  const [seriesMode, setSeriesMode] = useState<TrendSeriesMode>("cumulative");
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  const chartData = useMemo<UnifiedTrendDatum[]>(() => {
    if (seriesMode === "weekly") {
      return weeklyBars
        .filter((w) => w.hasConducted && w.ratePercent !== null)
        .map((w) => ({
          label: w.weekLabel,
          ratePercent: w.ratePercent as number,
          title: `${w.weekLabel} attendance`,
          subtitle: w.dateRangeLabel,
          detailLine: `${w.attendedCount} of ${w.conductedCount} conducted${w.lateCount > 0 ? ` · ${w.lateCount} late` : ""}`,
          deltaVsTargetPp:
            Math.round(
              ((w.ratePercent as number) - ATTENDANCE_TARGET_PERCENT) * 10
            ) / 10,
        }));
    }

    return cumulativeTrend.map((pt) => ({
      label: pt.shortDate,
      ratePercent: pt.cumulativeRatePercent,
      title: pt.title,
      subtitle: `${pt.fullDate} · ${pt.timeRange}`,
      detailLine: `Running total: ${pt.attendedSoFar} of ${pt.conductedSoFar} conducted`,
      status: pt.status,
      deltaVsTargetPp: pt.deltaVsTargetPp,
    }));
  }, [seriesMode, cumulativeTrend, weeklyBars]);

  const latestPoint =
    chartData.length > 0 ? chartData[chartData.length - 1] : null;
  const activeDeltaPp = latestPoint?.deltaVsTargetPp ?? deltaVsTargetPp;
  const isAboveTarget = activeDeltaPp !== null && activeDeltaPp >= 0;

  return (
    <section
      id="attendance-consistency-trend"
      aria-labelledby="attendance-consistency-trend-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col justify-between p-5 sm:p-6",
        className
      )}
    >
      {/* Clean SkillHub Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2
              id="attendance-consistency-trend-heading"
              className="text-[16px] leading-6 font-semibold tracking-[-0.015em] text-ink"
            >
              Attendance consistency trend
            </h2>
            <MetricInfoTooltip
              label="Attendance consistency curve"
              definition="Tracks your running attendance percentage across conducted classes against the 75% qualifying threshold. Toggle to compare week-by-week rates."
              periodLabel={
                cumulativeTrend.length > 0
                  ? `${cumulativeTrend[0].shortDate} – ${cumulativeTrend[cumulativeTrend.length - 1].shortDate}`
                  : "No conducted sessions"
              }
            />
          </div>
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
            {cumulativeTrend.length > 0
              ? seriesMode === "cumulative"
                ? `Cumulative rate across ${cumulativeTrend.length} classes · 75% target`
                : "Week-by-week attendance rate · 75% target"
              : "Published Section S04 attendance history"}
          </p>
        </div>

        {cumulativeTrend.length > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() =>
                  setSeriesMode((m) =>
                    m === "cumulative" ? "weekly" : "cumulative"
                  )
                }
                aria-label={
                  seriesMode === "cumulative"
                    ? "Switch trend to weekly rate"
                    : "Switch trend to cumulative rate"
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-border bg-surface px-2.5 text-xs font-medium text-text-secondary transition-[background-color,border-color,color,transform] duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                <CalendarRange
                  className="size-3.5 text-icon"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span>{seriesMode === "cumulative" ? "Cumulative" : "Weekly"}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {seriesMode === "cumulative"
                ? "Switch to weekly rates"
                : "Switch to cumulative trend"}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      {/* Sculpted Curve Canvas with SkillHub Floating Callout Pill */}
      {chartData.length === 0 ? (
        <EmptyStateCard
          variant="inset"
          icon={TrendingUp}
          title="Attendance records are not available yet."
          description="Your cumulative consistency curve will plot automatically after your first conducted session is recorded."
          className="mt-5 min-h-[228px]"
        />
      ) : (
        <div className="relative mt-6 flex min-w-0 flex-1 flex-col">
          {/* SkillHub Floating Pure-White Callout Pill suspended cleanly in the open canvas */}
          {activeDeltaPp !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-5 bottom-[58px] z-10 hidden items-center gap-1.5 rounded-[10px] border border-border bg-surface/98 px-3 py-1.5 text-xs s04-popover-elevation sm:inline-flex"
            >
              {isAboveTarget ? (
                <ArrowUpRight
                  className="size-3.5 shrink-0 text-[#16A373]"
                  strokeWidth={2.2}
                />
              ) : (
                <ArrowDownRight
                  className="size-3.5 shrink-0 text-danger"
                  strokeWidth={2.2}
                />
              )}
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  isAboveTarget ? "text-ink" : "text-danger"
                )}
              >
                {formatPercentagePoints(activeDeltaPp, 1)}
              </span>
              <span className="text-text-supporting">
                {isAboveTarget
                  ? "Consistent attendance"
                  : "Below 75% target"}
              </span>
            </div>
          )}

          <div className="h-[234px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 14, right: 16, left: 0, bottom: 2 }}
              >
                <defs>
                  <linearGradient
                    id={`${uid}-curve-glow`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.22" />
                    <stop offset="52%" stopColor="#A7F3D0" stopOpacity="0.09" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke="#F4F6F9" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#646D7E", fontSize: 12, fontWeight: 500 }}
                  padding={{ left: 10, right: 14 }}
                  interval="preserveStartEnd"
                  tickMargin={12}
                />
                <YAxis
                  domain={[0, 108]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#788293", fontSize: 11.5, fontWeight: 500 }}
                  tickFormatter={(v: number) => `${v}%`}
                  width={44}
                />
                <ReferenceLine
                  y={ATTENDANCE_TARGET_PERCENT}
                  stroke="#DCE2EB"
                  strokeDasharray="4 4"
                  strokeWidth={1.2}
                />
                <RechartsTooltip
                  content={<TrendTooltip />}
                  cursor={{
                    stroke: "#C7CFD9",
                    strokeWidth: 1.2,
                    strokeDasharray: "3 3",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="ratePercent"
                  stroke="#1DB57C"
                  strokeWidth={2.25}
                  fill={`url(#${uid}-curve-glow)`}
                  isAnimationActive={!reducedMotion}
                  animationDuration={540}
                  dot={(dotProps) => {
                    const { cx, cy, index } = dotProps;
                    if (
                      typeof cx !== "number" ||
                      typeof cy !== "number" ||
                      index !== chartData.length - 1
                    ) {
                      return <g key={`empty-dot-${index}`} />;
                    }
                    return (
                      <g key={`end-dot-${index}`}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={10}
                          fill="#22C58B"
                          fillOpacity={0.16}
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={4.5}
                          fill="#1DB57C"
                          stroke="#FFFFFF"
                          strokeWidth={2}
                        />
                      </g>
                    );
                  }}
                  activeDot={{
                    r: 5.5,
                    fill: "#FFFFFF",
                    stroke: "#1DB57C",
                    strokeWidth: 2.4,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Screen-reader data table equivalent */}
          <div className="sr-only">
            <table>
              <caption>Attendance consistency trend</caption>
              <thead>
                <tr>
                  <th>Point</th>
                  <th>Rate</th>
                  <th>Difference vs 75% target</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((row, idx) => (
                  <tr key={`sr-trend-${idx}-${row.label}`}>
                    <td>
                      {row.title} ({row.label})
                    </td>
                    <td>{formatPercent(row.ratePercent, 1)}</td>
                    <td>{formatPercentagePoints(row.deltaVsTargetPp, 1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

import { useId, useMemo, useState } from "react";
import { ArrowUpRight, BarChart3, Clock, FilterX, Percent } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyStateCard } from "@/components/shared/EmptyStateCard";
import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { WeeklyBarPoint } from "@/lib/attendance";
import { formatDuration, formatPercent } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { AttendancePolicy } from "@/types/dashboard";

export interface WeeklyAttendanceChartProps {
  weeklyBars: readonly WeeklyBarPoint[];
  policy: AttendancePolicy;
  selectedWeekKey: string;
  onSelectWeek: (weekKey: string) => void;
  onJumpToSheet?: () => void;
  className?: string;
}

type BarMetricMode = "rate" | "hours";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface BarTooltipPayload {
  payload: WeeklyBarPoint;
}

function WeeklyBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: BarTooltipPayload[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="min-w-[208px] max-w-[252px] rounded-[11px] border border-border bg-surface p-3.5 text-left text-text-primary s04-popover-elevation">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs leading-4 font-semibold text-ink">
          {point.weekLabel}
        </p>
        <span className="text-[11px] font-medium text-text-supporting tabular-nums">
          {point.dateRangeLabel}
        </span>
      </div>

      {!point.hasConducted ? (
        <p className="mt-2 border-t border-border-subtle pt-2 text-xs text-text-secondary">
          {point.upcomingCount > 0
            ? `${point.upcomingCount} upcoming ${point.upcomingCount === 1 ? "class" : "classes"} scheduled.`
            : "No conducted sessions in this week."}
        </p>
      ) : (
        <div className="mt-2.5 flex flex-col gap-1.5 border-t border-border-subtle pt-2.5 text-xs tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-text-secondary">Attendance rate</span>
            <span className="font-semibold text-ink">
              {formatPercent(point.ratePercent, 1)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-text-secondary">Classes</span>
            <span className="font-medium text-ink">
              {point.attendedCount}/{point.conductedCount} attended
              {point.lateCount > 0 ? ` (${point.lateCount} late)` : ""}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-text-secondary">Class time</span>
            <span className="font-medium text-ink">
              {formatDuration(point.attendedMinutes)} of{" "}
              {formatDuration(point.conductedMinutes)}
            </span>
          </div>
          {point.cancelledCount > 0 && (
            <p className="border-t border-border-subtle pt-1.5 text-[11px] text-text-supporting">
              {point.cancelledCount} cancelled excluded from rate
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface SkillHubPillarProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: WeeklyBarPoint;
  highlightedWeekKey: string;
  uid: string;
}

/**
 * SkillHub "Learning Progress Overview" luminous fading vertical pillar:
 * - Soft mist columns dissolving smoothly into pure white toward the baseline.
 * - Highlighted active week glows downward from a crisp botanical-emerald top cap.
 * - Upcoming unconducted week renders as an understated dashed mist outline.
 */
function SkillHubPillar({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  payload,
  highlightedWeekKey,
  uid,
}: SkillHubPillarProps) {
  if (!payload || width <= 0) return null;

  const isHighlighted = payload.weekKey === highlightedWeekKey;
  const r = Math.min(7, width / 4);

  if (!payload.hasConducted) {
    const stubH = 22;
    const stubY = y + height - stubH;
    return (
      <rect
        x={x}
        y={stubY}
        width={width}
        height={stubH}
        rx={6}
        fill="#FAFBFC"
        stroke="#E4E8EF"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
    );
  }

  const safeH = Math.max(12, height);
  const safeY = y + (height - safeH);

  const d = [
    `M ${x} ${safeY + safeH}`,
    `L ${x} ${safeY + r}`,
    `Q ${x} ${safeY} ${x + r} ${safeY}`,
    `L ${x + width - r} ${safeY}`,
    `Q ${x + width} ${safeY} ${x + width} ${safeY + r}`,
    `L ${x + width} ${safeY + safeH}`,
    "Z",
  ].join(" ");

  return (
    <g className="cursor-pointer">
      <path
        d={d}
        fill={
          isHighlighted
            ? `url(#${uid}-bar-active)`
            : `url(#${uid}-bar-muted)`
        }
      />
      {/* Crisp SkillHub top hairline / emerald accent cap */}
      <line
        x1={x + 4}
        x2={x + width - 4}
        y1={safeY + 1}
        y2={safeY + 1}
        stroke={isHighlighted ? "#20B87D" : "#D6DCE5"}
        strokeWidth={isHighlighted ? 2.5 : 1.4}
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * SkillHub Top-Left "Learning Progress Overview" translated to S04 Attendance:
 * Pure airy bar columns with zero bottom chip bloat — clicking any conducted week
 * filters the Attendance Sheet directly.
 */
export function WeeklyAttendanceChart({
  weeklyBars,
  policy,
  selectedWeekKey,
  onSelectWeek,
  onJumpToSheet,
  className,
}: WeeklyAttendanceChartProps) {
  const uid = useId().replace(/:/g, "");
  const [metricMode, setMetricMode] = useState<BarMetricMode>("rate");
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  const conductedWeeks = useMemo(
    () => weeklyBars.filter((w) => w.hasConducted),
    [weeklyBars]
  );

  const highlightedWeekKey = useMemo(() => {
    if (
      selectedWeekKey !== "all" &&
      weeklyBars.some((w) => w.weekKey === selectedWeekKey)
    ) {
      return selectedWeekKey;
    }
    const latestConducted = conductedWeeks[conductedWeeks.length - 1];
    return latestConducted?.weekKey ?? weeklyBars[0]?.weekKey ?? "";
  }, [selectedWeekKey, weeklyBars, conductedWeeks]);

  const maxHours = useMemo(() => {
    const maxVal = weeklyBars.reduce(
      (m, b) => Math.max(m, b.conductedHours, b.attendedHours),
      0
    );
    return Math.max(4, Math.ceil(maxVal + 1));
  }, [weeklyBars]);

  const isFilteredByWeek = selectedWeekKey !== "all";
  const activePoint =
    weeklyBars.find((w) => w.weekKey === highlightedWeekKey) ?? null;

  return (
    <section
      id="weekly-attendance-overview"
      aria-labelledby="weekly-attendance-overview-heading"
      className={cn(
        "s04-card flex h-full min-w-0 flex-col justify-between p-5 sm:p-6",
        className
      )}
    >
      {/* Clean SkillHub Header: Title left + quiet minimal 32px icon utilities right */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2
              id="weekly-attendance-overview-heading"
              className="text-[16px] leading-6 font-semibold tracking-[-0.015em] text-ink"
            >
              Weekly attendance overview
            </h2>
            <MetricInfoTooltip
              label="Weekly attendance overview"
              definition={`${policy.formulaDescription} Click any week column to filter the Class Attendance sheet below.`}
              periodLabel={
                activePoint && activePoint.hasConducted
                  ? `${activePoint.weekLabel} (${activePoint.dateRangeLabel}) · ${formatPercent(activePoint.ratePercent, 0)}`
                  : "Month 1 training weeks"
              }
            />
          </div>
          <p className="mt-0.5 text-xs leading-[18px] text-text-supporting tabular-nums">
            {isFilteredByWeek && activePoint
              ? `Filtered to ${activePoint.weekLabel} · ${activePoint.dateRangeLabel}`
              : metricMode === "rate"
                ? "Attendance rate by week · click a column to filter"
                : "Attended class hours by training week"}
          </p>
        </div>

        {conductedWeeks.length > 0 && (
          <div className="flex shrink-0 items-center gap-1.5">
            {isFilteredByWeek && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => onSelectWeek("all")}
                    aria-label="Clear selected week filter"
                    className="inline-flex size-8 items-center justify-center rounded-[8px] border border-brand-200 bg-brand-050 text-brand-700 transition-[background-color,border-color,color,transform] duration-150 hover:bg-brand-100 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <FilterX
                      className="size-3.5"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">Show all weeks</TooltipContent>
              </Tooltip>
            )}

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() =>
                    setMetricMode((m) => (m === "rate" ? "hours" : "rate"))
                  }
                  aria-label={
                    metricMode === "rate"
                      ? "Switch chart to attended hours"
                      : "Switch chart to attendance percentage"
                  }
                  className="inline-flex size-8 items-center justify-center rounded-[8px] border border-border bg-surface text-icon transition-[background-color,border-color,color,transform] duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  {metricMode === "rate" ? (
                    <Clock
                      className="size-[15px]"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  ) : (
                    <Percent
                      className="size-[15px]"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  )}
                </button>
              </TooltipTrigger>
              <TooltipContent side="top">
                {metricMode === "rate"
                  ? "View attended hours"
                  : "View attendance rate (%)"}
              </TooltipContent>
            </Tooltip>

            {onJumpToSheet && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={onJumpToSheet}
                    aria-label="Jump to class attendance sheet"
                    className="inline-flex size-8 items-center justify-center rounded-[8px] border border-border bg-surface text-icon transition-[background-color,border-color,color,transform] duration-150 hover:border-border-strong hover:bg-surface-subtle hover:text-ink active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    <ArrowUpRight
                      className="size-4"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top">Jump to sheet</TooltipContent>
              </Tooltip>
            )}
          </div>
        )}
      </div>

      {/* Luminous Bar Canvas or Empty State */}
      {conductedWeeks.length === 0 ? (
        <EmptyStateCard
          variant="inset"
          icon={BarChart3}
          title="Attendance records are not available yet."
          description="Weekly attendance columns will appear here once evening sessions are conducted and recorded."
          className="mt-5 min-h-[228px]"
        />
      ) : (
        <div className="mt-6 flex min-w-0 flex-1 flex-col">
          <div className="h-[234px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[...weeklyBars]}
                margin={{ top: 8, right: 10, left: 0, bottom: 2 }}
                barCategoryGap="28%"
              >
                <defs>
                  <linearGradient
                    id={`${uid}-bar-active`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#B8F0CE" stopOpacity="0.72" />
                    <stop offset="48%" stopColor="#E1F9EC" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient
                    id={`${uid}-bar-muted`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#E9EDF3" stopOpacity="0.82" />
                    <stop offset="56%" stopColor="#F3F5F8" stopOpacity="0.42" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#F4F6F9"
                  vertical={false}
                />
                <XAxis
                  dataKey="weekLabel"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#646D7E", fontSize: 12, fontWeight: 500 }}
                  tickMargin={12}
                />
                <YAxis
                  domain={metricMode === "rate" ? [0, 100] : [0, maxHours]}
                  ticks={
                    metricMode === "rate"
                      ? [0, 25, 50, 75, 100]
                      : undefined
                  }
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#788293", fontSize: 11.5, fontWeight: 500 }}
                  tickFormatter={(v: number) =>
                    metricMode === "rate" ? `${v}%` : `${v}h`
                  }
                  width={44}
                />
                <RechartsTooltip
                  cursor={{ fill: "rgba(244, 246, 250, 0.45)", radius: 8 }}
                  content={<WeeklyBarTooltip />}
                />
                <Bar
                  dataKey={
                    metricMode === "rate" ? "plotRatePercent" : "attendedHours"
                  }
                  maxBarSize={44}
                  isAnimationActive={!reducedMotion}
                  animationDuration={460}
                  onClick={(barData) => {
                    const wk = (barData as unknown as { weekKey?: string })
                      ?.weekKey;
                    if (!wk) return;
                    onSelectWeek(selectedWeekKey === wk ? "all" : wk);
                  }}
                  shape={(props: unknown) => {
                    const p = props as Omit<
                      SkillHubPillarProps,
                      "highlightedWeekKey" | "uid"
                    >;
                    return (
                      <SkillHubPillar
                        {...p}
                        highlightedWeekKey={highlightedWeekKey}
                        uid={uid}
                      />
                    );
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Screen-reader keyboard/table equivalent */}
          <div className="sr-only">
            <table>
              <caption>Weekly attendance overview</caption>
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Date range</th>
                  <th>Rate</th>
                  <th>Attended</th>
                  <th>Hours attended</th>
                </tr>
              </thead>
              <tbody>
                {weeklyBars.map((w) => (
                  <tr key={`sr-wk-${w.weekKey}`}>
                    <td>{w.weekLabel}</td>
                    <td>{w.dateRangeLabel}</td>
                    <td>
                      {w.ratePercent !== null
                        ? formatPercent(w.ratePercent, 1)
                        : "Not conducted yet"}
                    </td>
                    <td>
                      {w.attendedCount} of {w.conductedCount}
                    </td>
                    <td>{formatDuration(w.attendedMinutes)}</td>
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

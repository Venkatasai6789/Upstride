import { MetricInfoTooltip } from "@/components/shared/MetricInfoTooltip";
import { SparkBars, type SparkBarDatum } from "@/components/shared/MicroCharts";
import type { AttendanceKpiSummary } from "@/lib/attendance";
import {
  formatDuration,
  formatPercent,
  formatPercentagePoints,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type {
  AttendancePolicy,
  SessionAttendancePoint,
} from "@/types/dashboard";

export interface AttendanceKpiStripProps {
  kpi: AttendanceKpiSummary;
  sessionSeries: readonly SessionAttendancePoint[];
  policy: AttendancePolicy;
  className?: string;
}

function formatSmartPercent(value: number | null): string | null {
  if (value === null || Number.isNaN(value)) return null;
  const decimals = Number.isInteger(value) ? 0 : 1;
  return formatPercent(value, decimals);
}

/**
 * Quiet architectural 4-slot summary ribbon (single sculpted gallery-white surface
 * with hairline dividers and zero decorative corner icon boxes).
 * Keeps vertical cadence crisp so the SkillHub 2×2 analytics grid sits cleanly
 * in the primary viewport while staying 100% mathematically synced with Dashboard.
 */
export function AttendanceKpiStrip({
  kpi,
  sessionSeries,
  policy,
  className,
}: AttendanceKpiStripProps) {
  const hasData = kpi.conductedCount > 0;
  const rateDisplay = hasData ? formatSmartPercent(kpi.ratePercent) : null;

  const sparkItems: SparkBarDatum[] = sessionSeries.map((s) => ({
    key: s.id,
    value: s.status === "present" ? 94 : s.status === "late" ? 64 : 22,
    tone:
      s.status === "present"
        ? "primary"
        : s.status === "late"
          ? "secondary"
          : "muted",
  }));

  const presentPct =
    kpi.conductedCount > 0 ? (kpi.presentCount / kpi.conductedCount) * 100 : 0;
  const latePct =
    kpi.conductedCount > 0 ? (kpi.lateCount / kpi.conductedCount) * 100 : 0;
  const absentPct =
    kpi.conductedCount > 0 ? (kpi.absentCount / kpi.conductedCount) * 100 : 0;

  return (
    <section
      id="attendance-kpi-strip"
      aria-label="Attendance summary metrics"
      className={cn(
        "s04-card grid min-w-0 grid-cols-1 divide-y divide-border-subtle sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x",
        className
      )}
    >
      {/* 1. Attendance Rate */}
      <div className="flex min-w-0 items-center justify-between gap-3 px-5 py-4 sm:border-b sm:border-r sm:border-border-subtle lg:border-b-0 lg:border-r-0 xl:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <h2 className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
              Attendance rate
            </h2>
            <MetricInfoTooltip
              label="Attendance rate formula"
              definition={policy.formulaDescription}
              periodLabel={
                hasData
                  ? kpi.cancelledCount > 0
                    ? `${kpi.conductedCount} conducted (${kpi.cancelledCount} cancelled excluded)`
                    : `${kpi.conductedCount} conducted sessions`
                  : "No conducted sessions recorded"
              }
            />
          </div>

          <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
            {rateDisplay !== null ? (
              <>
                <p className="text-[26px] leading-8 font-semibold tracking-[-0.03em] text-ink">
                  {rateDisplay}
                </p>
                {kpi.weekOverWeekDeltaPp !== null && (
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      kpi.weekOverWeekDeltaPp > 0
                        ? "text-success"
                        : kpi.weekOverWeekDeltaPp < 0
                          ? "text-danger"
                          : "text-text-supporting"
                    )}
                  >
                    {formatPercentagePoints(kpi.weekOverWeekDeltaPp, 0)}
                  </span>
                )}
              </>
            ) : (
              <p className="text-[15px] leading-7 font-semibold text-text-secondary">
                Not available yet
              </p>
            )}
          </div>

          <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting tabular-nums">
            {hasData
              ? kpi.lateCount > 0
                ? `${kpi.effectiveAttendedCount} of ${kpi.conductedCount} · ${kpi.lateCount} late`
                : `${kpi.presentCount} of ${kpi.conductedCount} conducted`
              : "Attendance records are not available yet."}
          </p>
        </div>

        {hasData && sparkItems.length > 0 && (
          <SparkBars items={sparkItems} className="shrink-0 opacity-90" />
        )}
      </div>

      {/* 2. Classes Attended */}
      <div className="flex min-w-0 flex-col justify-center px-5 py-4 sm:border-b sm:border-border-subtle lg:border-b-0 xl:px-6">
        <div className="flex items-center gap-1">
          <h2 className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
            Classes attended
          </h2>
          <MetricInfoTooltip
            label="Session status breakdown"
            definition="Conducted Section S04 classes with recorded Present, Late, or Absent status. Upcoming and cancelled sessions stay outside the denominator."
            periodLabel={
              kpi.upcomingCount > 0
                ? `${kpi.upcomingCount} scheduled · ${kpi.cancelledCount} cancelled`
                : `${kpi.conductedCount} conducted`
            }
          />
        </div>

        {hasData ? (
          <>
            <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
              <p className="text-[26px] leading-8 font-semibold tracking-[-0.03em] text-ink">
                {kpi.effectiveAttendedCount}
                <span className="text-[16px] font-medium text-text-supporting">
                  /{kpi.conductedCount}
                </span>
              </p>
              {kpi.upcomingCount > 0 && (
                <span className="text-xs font-medium text-brand-600">
                  +{kpi.upcomingCount} upcoming
                </span>
              )}
            </div>

            <div className="mt-1.5 flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="flex h-[5px] w-20 shrink-0 overflow-hidden rounded-full bg-surface-track"
              >
                {presentPct > 0 && (
                  <div
                    className="h-full bg-[#22B58A]"
                    style={{ width: `${presentPct}%` }}
                  />
                )}
                {latePct > 0 && (
                  <div
                    className="h-full bg-[#F5B427]"
                    style={{ width: `${latePct}%` }}
                  />
                )}
                {absentPct > 0 && (
                  <div
                    className="h-full bg-[#E8594F]"
                    style={{ width: `${absentPct}%` }}
                  />
                )}
              </div>
              <p className="truncate text-[12px] leading-4 text-text-supporting tabular-nums">
                {kpi.presentCount} on time · {kpi.lateCount} late ·{" "}
                {kpi.absentCount} absent
              </p>
            </div>
          </>
        ) : (
          <>
            <p className="mt-1.5 text-[15px] leading-7 font-semibold text-text-secondary">
              Not available yet
            </p>
            <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
              Totals appear once classes begin.
            </p>
          </>
        )}
      </div>

      {/* 3. Class Time Attended */}
      <div className="flex min-w-0 flex-col justify-center px-5 py-4 sm:border-r sm:border-border-subtle lg:border-r-0 xl:px-6">
        <div className="flex items-center gap-1">
          <h2 className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
            Class time attended
          </h2>
          <MetricInfoTooltip
            label="Scheduled duration attended"
            definition="Sum of scheduled durations across conducted sessions marked Present or Late. Computed directly from published class timings."
            periodLabel={
              kpi.conductedMinutes !== null
                ? `${formatDuration(kpi.conductedMinutes)} total conducted`
                : "No conducted sessions"
            }
          />
        </div>

        {kpi.attendedMinutes !== null && kpi.conductedMinutes !== null ? (
          <>
            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <p className="text-[26px] leading-8 font-semibold tracking-[-0.03em] text-ink">
                {formatDuration(kpi.attendedMinutes)}
              </p>
              <span className="text-xs font-medium text-text-supporting">
                of {formatDuration(kpi.conductedMinutes)}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
              Variable evening sessions (1h–2h)
            </p>
          </>
        ) : (
          <>
            <p className="mt-1.5 text-[15px] leading-7 font-semibold text-text-secondary">
              Not available yet
            </p>
            <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
              Published class durations total here.
            </p>
          </>
        )}
      </div>

      {/* 4. Weekly Consistency */}
      <div className="flex min-w-0 flex-col justify-center px-5 py-4 xl:px-6">
        <div className="flex items-center gap-1">
          <h2 className="truncate text-[12.5px] leading-4 font-medium text-text-supporting">
            Weekly consistency
          </h2>
          <MetricInfoTooltip
            label="Qualifying weeks (>= 75%)"
            definition="Share of conducted training weeks meeting or exceeding the 75% attendance target. Synced with your Dashboard Learner Trends."
            periodLabel={
              kpi.conductedWeeksCount >= 2
                ? `${kpi.qualifyingWeeksCount} of ${kpi.conductedWeeksCount} conducted weeks`
                : "Requires at least 2 weeks"
            }
          />
        </div>

        {kpi.consistencyPercent !== null ? (
          <>
            <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
              <p className="text-[26px] leading-8 font-semibold tracking-[-0.03em] text-ink">
                {formatPercent(kpi.consistencyPercent, 0)}
              </p>
              {kpi.currentStreakSessions !== null &&
                kpi.currentStreakSessions > 0 && (
                  <span className="text-xs font-medium text-success">
                    {kpi.currentStreakSessions}-class streak
                  </span>
                )}
            </div>
            <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting tabular-nums">
              {kpi.qualifyingWeeksCount} of {kpi.conductedWeeksCount} weeks ≥
              75%
              {kpi.cancelledCount > 0
                ? ` · ${kpi.cancelledCount} cancelled excluded`
                : ""}
            </p>
          </>
        ) : (
          <>
            <p className="mt-1.5 text-[15px] leading-7 font-semibold text-text-secondary">
              Insufficient data
            </p>
            <p className="mt-0.5 truncate text-[12px] leading-4 text-text-supporting">
              Requires at least two training weeks.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
